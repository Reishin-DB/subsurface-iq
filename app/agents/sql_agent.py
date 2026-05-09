"""Direct SQL agent. Used as a fallback when no Genie space is configured.
Composes a SQL query via Claude over the UC schema, runs it on the warehouse,
returns the same shape as the Genie agent."""
import json
import logging

import db
from config import UC_CATALOG, UC_SCHEMA
from llm_client import llm_text

logger = logging.getLogger(__name__)


_SCHEMA_CACHE: dict | None = None


def _load_schema() -> dict:
    """Pull table + column metadata from information_schema (cached)."""
    global _SCHEMA_CACHE
    if _SCHEMA_CACHE is not None:
        return _SCHEMA_CACHE

    tables = db.sql_query(
        f"""SELECT table_name, comment
            FROM system.information_schema.tables
            WHERE table_catalog = '{UC_CATALOG}'
              AND table_schema  = '{UC_SCHEMA}'
            ORDER BY table_name"""
    )
    cols = db.sql_query(
        f"""SELECT table_name, column_name, data_type, comment
            FROM system.information_schema.columns
            WHERE table_catalog = '{UC_CATALOG}'
              AND table_schema  = '{UC_SCHEMA}'
            ORDER BY table_name, ordinal_position"""
    )
    by_table: dict[str, list[dict]] = {}
    for c in cols:
        by_table.setdefault(c["table_name"], []).append(c)

    _SCHEMA_CACHE = {"tables": tables, "columns_by_table": by_table}
    return _SCHEMA_CACHE


SYSTEM = """\
You are an expert Databricks SQL writer for the Subsurface IQ upstream O&G
assistant. Write ONE Spark SQL query that answers the user's question, using
ONLY the tables and columns provided. Output strict JSON: {"sql": "..."}.

Rules:
- Use only the listed tables and columns. Never invent columns.
- All tables live in the schema you are already USE'd into. Use unqualified
  table names. Do not prefix with catalog/schema.
- Prefer joins on well_id where possible.
- Use LIMIT 50 unless the user explicitly asked for more.
- For "this quarter" or "last 30 days", use prod_date filters relative to
  current_date(). Production data covers only the last 90 days.
- Avoid window functions when GROUP BY suffices.
- Never write DDL or DML. SELECT only.
"""


def _schema_block() -> str:
    s = _load_schema()
    parts = [f"TABLES IN {UC_CATALOG}.{UC_SCHEMA}:"]
    for t in s["tables"]:
        name = t["table_name"]
        comment = (t.get("comment") or "").replace("\n", " ")
        parts.append(f"  {name}: {comment}")
        for c in s["columns_by_table"].get(name, []):
            cc = (c.get("comment") or "").replace("\n", " ")
            parts.append(f"    - {c['column_name']} {c['data_type']}"
                         + (f"   ({cc})" if cc else ""))
    return "\n".join(parts)


def run(question: str) -> dict:
    """Generate + execute a SQL query, return Genie-compatible result."""
    try:
        prompt = f"USER QUESTION:\n{question}\n\n{_schema_block()}"
        raw = llm_text(
            [
                {"role": "system", "content": SYSTEM},
                {"role": "user", "content": prompt},
            ],
            max_tokens=600,
            temperature=0.0,
            response_format={"type": "json_object"},
        )
        try:
            obj = json.loads(raw)
        except json.JSONDecodeError:
            return {"status": "error", "error": "non-JSON sql response",
                    "sql": "", "rows": [], "columns": [], "row_count": 0,
                    "narrative": ""}

        sql = (obj.get("sql") or "").strip().rstrip(";")
        if not sql.lower().startswith("select"):
            return {"status": "error", "error": "model did not return SELECT",
                    "sql": sql, "rows": [], "columns": [], "row_count": 0,
                    "narrative": ""}

        rows = db.sql_query(sql)
        cols = list(rows[0].keys()) if rows else []
        data = [[r.get(c) for c in cols] for r in rows]
        return {
            "status": "ok",
            "sql": sql,
            "columns": cols,
            "rows": data,
            "row_count": len(data),
            "narrative": "",
        }
    except Exception as e:
        logger.exception("sql_agent.run failed")
        return {"status": "error", "error": str(e)[:200],
                "sql": "", "rows": [], "columns": [], "row_count": 0,
                "narrative": ""}
