"""RAG agent. Hybrid VS query against the docs index, applies metadata filters."""
import logging

import db

logger = logging.getLogger(__name__)


def _build_filters(f: dict | None) -> dict | None:
    """Translate router filters into VS filters_json shape."""
    if not f:
        return None
    out = {}
    for k in ("basin", "doc_type", "well_id"):
        v = f.get(k)
        if v:
            out[k] = v
    return out or None


def run(question: str, filters: dict | None = None,
        num_results: int = 6) -> dict:
    """Returns: {chunks: [...], citations: [...]}.
    Each chunk has doc_id, doc_type, doc_title, well_id, basin, page,
    chunk_text, source_path."""
    vs_filters = _build_filters(filters)
    chunks = db.vs_search(question, num_results=num_results, filters=vs_filters)

    citations = []
    seen = set()
    for c in chunks:
        key = (c.get("doc_id"), c.get("page"))
        if key in seen:
            continue
        seen.add(key)
        citations.append({
            "doc_id": c.get("doc_id"),
            "doc_type": c.get("doc_type"),
            "doc_title": c.get("doc_title"),
            "page": c.get("page"),
            "well_id": c.get("well_id"),
            "basin": c.get("basin"),
            "source_path": c.get("source_path"),
        })

    return {"chunks": chunks, "citations": citations,
            "filters_applied": vs_filters or {}}
