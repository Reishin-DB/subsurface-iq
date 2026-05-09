"""Shared LLM client. Calls Databricks Foundation Model serving via SDK OAuth."""
import json
import logging
from typing import Any

import httpx
from databricks.sdk import WorkspaceClient

from config import CLAUDE_MODEL

logger = logging.getLogger(__name__)


def call_llm(messages: list[dict], tools: list | None = None,
             max_tokens: int = 2048, temperature: float = 0.2,
             response_format: dict | None = None) -> dict:
    """Single call to the Foundation Model serving endpoint."""
    body: dict[str, Any] = {
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
    }
    if tools:
        body["tools"] = tools
    if response_format:
        body["response_format"] = response_format

    ws = WorkspaceClient()
    try:
        return ws.api_client.do(
            "POST",
            f"/serving-endpoints/{CLAUDE_MODEL}/invocations",
            body=body,
        )
    except Exception as e:
        logger.warning(f"SDK do() failed ({e}), falling back to httpx")
        host = ws.config.host.rstrip("/")
        token = ws.config.token
        with httpx.Client(base_url=host, timeout=120,
                          headers={"Authorization": f"Bearer {token}"}) as c:
            r = c.post(f"/serving-endpoints/{CLAUDE_MODEL}/invocations", json=body)
            r.raise_for_status()
            return r.json()


def llm_text(messages: list[dict], **kw) -> str:
    """Convenience: extract assistant text from a single LLM call."""
    resp = call_llm(messages, **kw)
    return resp["choices"][0]["message"].get("content", "") or ""


def llm_json(messages: list[dict], **kw) -> dict:
    """LLM call constrained to JSON output. Robust to missing format support."""
    kw.setdefault("response_format", {"type": "json_object"})
    raw = llm_text(messages, **kw)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        # Strip ```json fences if the model wrapped output
        s = raw.strip()
        if s.startswith("```"):
            s = s.split("```", 2)[1]
            if s.startswith("json"):
                s = s[4:]
            s = s.strip().rstrip("`").strip()
        try:
            return json.loads(s)
        except json.JSONDecodeError:
            logger.warning(f"LLM returned non-JSON: {raw[:200]}")
            return {"_raw": raw}
