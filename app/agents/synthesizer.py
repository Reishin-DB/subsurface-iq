"""Deterministic synthesizer. Merges RAG + Genie outputs into one Markdown
answer without calling an LLM. Uses Genie's own text_response as narrative
and lists RAG citations with snippet excerpts."""
import logging

logger = logging.getLogger(__name__)


def _format_table(cols: list[str], rows: list[list], limit: int = 10) -> str:
    if not cols or not rows:
        return ""
    head = "| " + " | ".join(cols) + " |"
    sep = "| " + " | ".join(["---"] * len(cols)) + " |"
    body = []
    for r in rows[:limit]:
        body.append("| " + " | ".join(str(v) if v is not None else "" for v in r) + " |")
    return "\n".join([head, sep, *body])


def _doc_bullets(citations: list[dict], chunks: list[dict],
                 max_items: int = 4) -> str:
    if not citations:
        return ""
    out: list[str] = []
    snippet_by_doc = {}
    for c in chunks or []:
        key = (c.get("doc_id"), c.get("page"))
        if key not in snippet_by_doc:
            txt = (c.get("chunk_text") or "").strip().replace("\n", " ")
            snippet_by_doc[key] = txt[:240] + ("..." if len(txt) > 240 else "")
    for cit in citations[:max_items]:
        title = cit.get("doc_title") or cit.get("doc_id") or "Document"
        page = cit.get("page")
        basin = cit.get("basin") or ""
        well = cit.get("well_id") or ""
        tag = " ".join(filter(None, [basin, well]))
        snip = snippet_by_doc.get((cit.get("doc_id"), page), "")
        line = f"- **[{title} p.{page}]**"
        if tag:
            line += f" _{tag}_"
        if snip:
            line += f"\n  > {snip}"
        out.append(line)
    return "\n".join(out)


def synthesize(question: str, rag: dict | None, genie: dict | None) -> str:
    parts: list[str] = []

    has_genie = bool(genie and genie.get("status") == "ok"
                     and (genie.get("rows") or genie.get("narrative")))
    has_rag = bool(rag and rag.get("citations"))

    if not has_genie and not has_rag:
        return ("I could not find evidence in the document index or the "
                "production data for this question. Try rephrasing, or ask "
                "about a specific basin, well, or document type.")

    # Lead with Genie's own narrative when present (it's already grounded
    # in the SQL result), otherwise frame the doc-only answer.
    if has_genie and genie.get("narrative"):
        parts.append(genie["narrative"].strip())
    elif has_rag:
        top = rag["citations"][0]
        title = top.get("doc_title") or top.get("doc_id")
        parts.append(f"Drawing from **{title}** and {len(rag['citations'])} "
                     f"related document chunk(s) in the index.")

    if has_genie and genie.get("rows"):
        parts.append("\n**Data result** _[Genie]_")
        table = _format_table(genie.get("columns") or [], genie.get("rows") or [])
        if table:
            parts.append(table)
        rc = genie.get("row_count") or len(genie.get("rows") or [])
        if rc > 10:
            parts.append(f"_Showing 10 of {rc} rows._")
        if genie.get("sql"):
            parts.append("\n<details><summary>Show generated SQL</summary>\n\n"
                         "```sql\n" + genie["sql"].strip() + "\n```\n</details>")

    if has_rag:
        parts.append("\n**Document evidence**")
        parts.append(_doc_bullets(rag["citations"], rag.get("chunks") or []))

    return "\n\n".join(parts).strip()
