"""Genie Conversation API client. Handles space + conversation lifecycle."""
import logging
import time
from typing import Any

import httpx
from databricks.sdk import WorkspaceClient

from config import GENIE_SPACE_ID

logger = logging.getLogger(__name__)


def _http() -> tuple[httpx.Client, str]:
    ws = WorkspaceClient()
    host = ws.config.host.rstrip("/")
    token = ws.config.token
    return httpx.Client(base_url=host, timeout=120,
                        headers={"Authorization": f"Bearer {token}"}), host


def ask_genie(question: str, space_id: str | None = None,
              poll_seconds: int = 60) -> dict:
    """Ask Genie a single question; poll until SQL + result come back.
    Returns dict with: sql, columns, rows, narrative, status."""
    sid = space_id or GENIE_SPACE_ID
    if not sid:
        return {"status": "error", "error": "GENIE_SPACE_ID not configured"}

    client, _ = _http()
    try:
        # Start conversation
        r = client.post(
            f"/api/2.0/genie/spaces/{sid}/start-conversation",
            json={"content": question},
        )
        r.raise_for_status()
        start = r.json()
        conv_id = start["conversation_id"]
        msg_id = start["message_id"]

        # Poll the message
        for _ in range(poll_seconds):
            r = client.get(
                f"/api/2.0/genie/spaces/{sid}/conversations/{conv_id}/messages/{msg_id}",
            )
            r.raise_for_status()
            msg = r.json()
            status = msg.get("status")
            if status in ("COMPLETED", "FAILED", "CANCELLED", "QUERY_RESULT_EXPIRED"):
                break
            time.sleep(1)
        else:
            return {"status": "timeout", "error": "Genie took too long"}

        if msg.get("status") != "COMPLETED":
            return {"status": msg.get("status"), "error": msg.get("error")}

        # Pull SQL + result if there's an attachment
        sql = ""
        narrative = ""
        rows: list[list[Any]] = []
        cols: list[str] = []
        for att in msg.get("attachments", []) or []:
            if "query" in att:
                sql = att["query"].get("query") or ""
                # Fetch query result
                aid = att.get("attachment_id")
                if aid:
                    rr = client.get(
                        f"/api/2.0/genie/spaces/{sid}/conversations/{conv_id}/messages/{msg_id}/attachments/{aid}/query-result",
                    )
                    if rr.status_code == 200:
                        result = rr.json().get("statement_response", {}).get("result", {})
                        manifest = rr.json().get("statement_response", {}).get("manifest", {})
                        cols = [c.get("name", "") for c in manifest.get("schema", {}).get("columns", [])]
                        rows = result.get("data_array", []) or []
            if "text" in att:
                narrative = att["text"].get("content", "") or narrative

        return {
            "status": "ok",
            "sql": sql,
            "columns": cols,
            "rows": rows,
            "narrative": narrative,
            "row_count": len(rows),
        }

    except httpx.HTTPStatusError as e:
        logger.error(f"Genie HTTP {e.response.status_code}: {e.response.text[:200]}")
        return {"status": "error", "error": f"HTTP {e.response.status_code}"}
    except Exception as e:
        logger.error(f"ask_genie failed: {e}")
        return {"status": "error", "error": str(e)[:200]}
    finally:
        client.close()
