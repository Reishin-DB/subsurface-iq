"""Deterministic intent classifier. Decides which agents to fan out to.
Keyword-based; no LLM call so no SP grant on Sonnet is required."""
import logging
import re

logger = logging.getLogger(__name__)

# Keywords that strongly imply structured data
DATA_KEYWORDS = (
    "top", "average", "avg", "count", "list", "show me", "how many",
    "sum", "total", "ranked", "by basin", "by manufacturer", "by severity",
    "this quarter", "last 90 days", "last 30 days", "last quarter",
    "year to date", "ytd", "since", "downtime", "water cut", "oil_bbl",
    "production", "produced", "barrels", "reliability score", "open hse",
    "incidents", "maintenance", "work order", "trend", "group by",
)

# Keywords that strongly imply unstructured documents
DOC_KEYWORDS = (
    "reservoir study", "well report", "geological survey", "hse policy",
    "hse compliance", "summarise", "summarize", "summary", "explain",
    "what does", "completion design", "completion report", "report says",
    "guideline", "policy", "procedure", "spec", "specification",
    "narrative", "abstract", "executive summary", "recommend",
)

BASINS = ("Permian", "Bakken", "Eagle Ford", "Marcellus", "DJ")
DOC_TYPES = {
    "reservoir study": "reservoir_study",
    "well report": "well_report",
    "geological survey": "geological_survey",
    "hse": "hse_compliance",
    "compliance": "hse_compliance",
}


def _detect_filters(q: str) -> dict:
    f: dict = {"basin": None, "doc_type": None, "well_id": None}
    ql = q.lower()
    for b in BASINS:
        if b.lower() in ql:
            f["basin"] = b
            break
    for k, v in DOC_TYPES.items():
        if k in ql:
            f["doc_type"] = v
            break
    m = re.search(r"well[-\s]?(\d{2,4})", ql)
    if m:
        f["well_id"] = f"WELL-{int(m.group(1)):03d}"
    return f


def _agents_for(q: str) -> list[str]:
    ql = q.lower()
    has_data = any(k in ql for k in DATA_KEYWORDS)
    has_doc = any(k in ql for k in DOC_KEYWORDS)
    # "compare X to Y" or "vs" almost always wants both
    if "compare" in ql or " vs " in ql or "versus" in ql:
        return ["doc", "data"]
    if has_data and has_doc:
        return ["doc", "data"]
    if has_data:
        return ["data"]
    if has_doc:
        return ["doc"]
    # Default to both for safety - Genie + RAG run in parallel
    return ["doc", "data"]


def route(question: str) -> dict:
    agents = _agents_for(question)
    filters = _detect_filters(question)
    rationale_parts = []
    if "data" in agents:
        rationale_parts.append("structured data signal")
    if "doc" in agents:
        rationale_parts.append("document signal")
    if filters.get("basin"):
        rationale_parts.append(f"basin={filters['basin']}")
    if filters.get("well_id"):
        rationale_parts.append(f"well={filters['well_id']}")
    return {
        "agents": agents,
        "rationale": "; ".join(rationale_parts) or "fan out",
        "doc_query": question,
        "data_query": question,
        "filters": filters,
    }
