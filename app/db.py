"""SQL warehouse + Vector Search clients. Read-only against UC."""
import logging
import time
from typing import Any

from databricks.sdk import WorkspaceClient
from databricks.sdk.service.sql import StatementState, Format, Disposition

from config import WAREHOUSE_ID, UC_CATALOG, UC_SCHEMA, VS_ENDPOINT, VS_INDEX

logger = logging.getLogger(__name__)


def _ws() -> WorkspaceClient:
    return WorkspaceClient()


def sql_query(query: str, schema: str = UC_SCHEMA) -> list[dict]:
    """Execute SQL against the warehouse. Returns rows as dicts."""
    try:
        ws = _ws()
        resp = ws.statement_execution.execute_statement(
            warehouse_id=WAREHOUSE_ID,
            statement=query,
            catalog=UC_CATALOG,
            schema=schema,
            wait_timeout="30s",
            disposition=Disposition.INLINE,
            format=Format.JSON_ARRAY,
        )
        attempts = 0
        while resp.status and resp.status.state in (StatementState.PENDING, StatementState.RUNNING):
            time.sleep(1)
            attempts += 1
            if attempts > 30:
                logger.error("SQL timeout")
                return []
            resp = ws.statement_execution.get_statement(resp.statement_id)

        if not resp.status or resp.status.state != StatementState.SUCCEEDED:
            err = resp.status.error if resp.status else None
            logger.error(f"SQL failed: {err}")
            return []
        if not resp.result or not resp.result.data_array:
            return []

        cols = [c.name for c in resp.manifest.schema.columns]
        return [dict(zip(cols, row)) for row in resp.result.data_array]
    except Exception as e:
        logger.error(f"sql_query error: {e}")
        return []


def vs_search(query_text: str, num_results: int = 6,
              filters: dict | None = None) -> list[dict]:
    """Hybrid Vector Search query with optional metadata filters."""
    try:
        ws = _ws()
        kwargs: dict[str, Any] = {
            "index_name": VS_INDEX,
            "columns": ["doc_id", "doc_type", "doc_title", "well_id", "basin",
                        "page", "chunk_text", "source_path"],
            "query_text": query_text,
            "num_results": num_results,
            "query_type": "HYBRID",
        }
        if filters:
            import json as _json
            kwargs["filters_json"] = _json.dumps(filters)
        idx = ws.vector_search_indexes.query_index(**kwargs)
        cols = [
            c.name for c in (idx.manifest.columns or [])
        ] if idx.manifest else kwargs["columns"]
        if not idx.result or not idx.result.data_array:
            return []
        out = []
        for row in idx.result.data_array:
            d = dict(zip(cols, row))
            out.append(d)
        return out
    except Exception as e:
        logger.error(f"vs_search error: {e}")
        return []
