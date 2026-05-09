"""Subsurface IQ - FastAPI backend.
Multi-agent assistant for upstream engineers and geoscientists.
Real services only: UC SQL warehouse, Genie Conversation API, Vector Search,
Foundation Model API. No mocked data paths.
"""
import asyncio
import json
import logging
from typing import AsyncGenerator

from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from sse_starlette.sse import EventSourceResponse
from pydantic import BaseModel

import db
from config import (UC_CATALOG, UC_SCHEMA, WAREHOUSE_ID,
                    VS_INDEX, VS_ENDPOINT, GENIE_SPACE_ID)
from agents import orchestrator, rag_agent, genie_agent, synthesizer

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(title="Subsurface IQ", version="1.0.0")


class ChatRequest(BaseModel):
    question: str


@app.post("/api/chat/stream")
async def chat_stream(req: ChatRequest):
    """Streams the multi-agent run as SSE.
    Events: route, rag.start, rag.done, genie.start, genie.done,
    synth.start, synth.done, final, error."""
    question = req.question.strip()

    async def gen() -> AsyncGenerator[dict, None]:
        try:
            yield {"event": "route", "data": json.dumps({"status": "classifying"})}
            decision = await asyncio.to_thread(orchestrator.route, question)
            yield {"event": "route", "data": json.dumps(decision)}

            agents = decision.get("agents", ["doc", "data"])
            rag_result, genie_result = None, None

            async def do_rag():
                nonlocal rag_result
                rag_result = await asyncio.to_thread(
                    rag_agent.run,
                    decision.get("doc_query") or question,
                    decision.get("filters") or {},
                )

            async def do_genie():
                nonlocal genie_result
                genie_result = await asyncio.to_thread(
                    genie_agent.run,
                    decision.get("data_query") or question,
                )

            tasks = []
            if "doc" in agents:
                yield {"event": "rag.start", "data": json.dumps({})}
                tasks.append(do_rag())
            if "data" in agents:
                yield {"event": "genie.start", "data": json.dumps({})}
                tasks.append(do_genie())

            if tasks:
                await asyncio.gather(*tasks)

            if rag_result is not None:
                yield {"event": "rag.done", "data": json.dumps({
                    "citations": rag_result["citations"],
                    "n_chunks": len(rag_result["chunks"]),
                    "filters_applied": rag_result["filters_applied"],
                })}
            if genie_result is not None:
                preview_rows = (genie_result.get("rows") or [])[:25]
                yield {"event": "genie.done", "data": json.dumps({
                    "status": genie_result.get("status"),
                    "sql": genie_result.get("sql"),
                    "columns": genie_result.get("columns"),
                    "rows": preview_rows,
                    "row_count": genie_result.get("row_count", 0),
                    "narrative": genie_result.get("narrative"),
                })}

            yield {"event": "synth.start", "data": json.dumps({})}
            answer = await asyncio.to_thread(
                synthesizer.synthesize, question, rag_result, genie_result,
            )
            yield {"event": "synth.done", "data": json.dumps({"answer": answer})}

            yield {"event": "final", "data": json.dumps({
                "answer": answer,
                "agents_used": agents,
                "citations": (rag_result or {}).get("citations", []),
                "data": {
                    "sql": (genie_result or {}).get("sql"),
                    "columns": (genie_result or {}).get("columns"),
                    "rows": (genie_result or {}).get("rows"),
                    "row_count": (genie_result or {}).get("row_count", 0),
                } if genie_result else None,
            })}

        except Exception as e:
            logger.exception("chat_stream failed")
            yield {"event": "error", "data": json.dumps({"error": str(e)[:300]})}

    return EventSourceResponse(gen())


# ── Data endpoints powering the visual pages ─────────────────────────


@app.get("/api/wells")
async def list_wells():
    rows = await asyncio.to_thread(
        db.sql_query,
        "SELECT * FROM wells ORDER BY basin, well_id",
    )
    return JSONResponse(rows)


@app.get("/api/wells/{well_id}")
async def get_well(well_id: str):
    rows = await asyncio.to_thread(
        db.sql_query,
        f"SELECT * FROM wells WHERE well_id = '{well_id}'",
    )
    return JSONResponse(rows[0] if rows else {})


@app.get("/api/production/{well_id}")
async def production_for(well_id: str, days: int = 90):
    rows = await asyncio.to_thread(
        db.sql_query,
        f"""SELECT prod_date, oil_bbl, gas_mcf, water_bbl, downtime_hours,
                   tubing_pressure, casing_pressure, choke_size
            FROM production_daily
            WHERE well_id = '{well_id}'
            ORDER BY prod_date DESC LIMIT {days}""",
    )
    return JSONResponse(list(reversed(rows)))


@app.get("/api/production/summary/by-basin")
async def production_summary_by_basin():
    rows = await asyncio.to_thread(
        db.sql_query,
        """SELECT w.basin,
                  ROUND(SUM(p.oil_bbl)) AS oil_bbl,
                  ROUND(SUM(p.gas_mcf)) AS gas_mcf,
                  ROUND(SUM(p.water_bbl)) AS water_bbl,
                  COUNT(DISTINCT w.well_id) AS wells,
                  ROUND(AVG(p.downtime_hours), 2) AS avg_downtime_hr
           FROM wells w JOIN production_daily p USING (well_id)
           GROUP BY w.basin ORDER BY oil_bbl DESC""",
    )
    return JSONResponse(rows)


@app.get("/api/equipment")
async def list_equipment():
    rows = await asyncio.to_thread(
        db.sql_query,
        "SELECT * FROM equipment ORDER BY reliability_score",
    )
    return JSONResponse(rows)


@app.get("/api/incidents")
async def list_incidents():
    rows = await asyncio.to_thread(
        db.sql_query,
        "SELECT * FROM hse_incidents ORDER BY incident_date DESC LIMIT 200",
    )
    return JSONResponse(rows)


@app.get("/api/maintenance")
async def list_maintenance():
    rows = await asyncio.to_thread(
        db.sql_query,
        "SELECT * FROM maintenance_logs ORDER BY work_order_date DESC LIMIT 200",
    )
    return JSONResponse(rows)


@app.get("/api/docs")
async def list_docs(doc_type: str | None = None, basin: str | None = None,
                    limit: int = 200):
    where = []
    if doc_type:
        where.append(f"doc_type = '{doc_type}'")
    if basin:
        where.append(f"basin = '{basin}'")
    clause = ("WHERE " + " AND ".join(where)) if where else ""
    rows = await asyncio.to_thread(
        db.sql_query,
        f"""SELECT doc_id, doc_type, doc_title, well_id, basin,
                   date_authored, author, source_path, page_count
            FROM documents {clause}
            ORDER BY date_authored DESC LIMIT {limit}""",
    )
    return JSONResponse(rows)


@app.get("/api/governance")
async def governance_view():
    """Return UC catalog/schema/table tree with table comments + tags
    and a couple lineage hints. Read-only via INFORMATION_SCHEMA."""
    rows = await asyncio.to_thread(
        db.sql_query,
        f"""SELECT table_schema AS schema, table_name AS name,
                   comment, table_type
            FROM system.information_schema.tables
            WHERE table_catalog = '{UC_CATALOG}'
              AND table_schema = '{UC_SCHEMA}'
            ORDER BY table_schema, table_name""",
    )
    return JSONResponse({
        "catalog": f"{UC_CATALOG}.{UC_SCHEMA}",
        "tables": rows,
        "vs_endpoint": VS_ENDPOINT,
        "vs_index": VS_INDEX,
        "genie_space_id": GENIE_SPACE_ID,
        "warehouse_id": WAREHOUSE_ID,
    })


@app.get("/api/health")
async def health():
    return JSONResponse({"status": "ok",
                         "catalog": UC_CATALOG, "vs_index": VS_INDEX,
                         "genie_space_id": GENIE_SPACE_ID,
                         "warehouse_id": WAREHOUSE_ID})


# ── Static SPA mount (built React assets) ──────────────────────────

try:
    app.mount("/assets", StaticFiles(directory="static/assets"), name="assets")
except RuntimeError:
    logger.info("static/assets not present yet; build the UI before deploy")


@app.get("/{full_path:path}")
async def spa(full_path: str):
    return FileResponse("static/index.html")
