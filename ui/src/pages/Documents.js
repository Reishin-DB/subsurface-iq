import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { getJSON } from "../api";
const TYPE_LABEL = {
    well_report: "Well Report",
    reservoir_study: "Reservoir Study",
    geological_survey: "Geological Survey",
    hse_compliance: "HSE Compliance",
};
const TYPE_TONE = {
    well_report: "brand",
    reservoir_study: "good",
    geological_survey: "warn",
    hse_compliance: "bad",
};
export default function Documents() {
    const [docs, setDocs] = useState([]);
    const [docType, setDocType] = useState("");
    const [basin, setBasin] = useState("");
    const [search, setSearch] = useState("");
    useEffect(() => {
        let q = "/api/docs?";
        if (docType)
            q += `doc_type=${docType}&`;
        if (basin)
            q += `basin=${basin}&`;
        getJSON(q).then(setDocs);
    }, [docType, basin]);
    const filtered = useMemo(() => {
        if (!search)
            return docs;
        const s = search.toLowerCase();
        return docs.filter(d => d.doc_title?.toLowerCase().includes(s) ||
            d.author?.toLowerCase().includes(s) ||
            d.doc_id?.toLowerCase().includes(s));
    }, [docs, search]);
    const counts = useMemo(() => {
        const out = {};
        docs.forEach(d => { out[d.doc_type] = (out[d.doc_type] || 0) + 1; });
        return out;
    }, [docs]);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "page-head", children: [_jsxs("div", { children: [_jsx("h2", { children: "Documents" }), _jsxs("p", { className: "subtitle", children: ["Synthetic upstream documents in the UC volume", " ", _jsx("code", { className: "mono", style: { color: "var(--text-3)" }, children: "/Volumes/oil_pump_monitor_catalog/subsurface_iq/raw" }), ". Indexed by Vector Search with metadata filters (basin, doc_type, well_id)."] })] }), _jsx("div", { className: "right", children: _jsxs("span", { className: "chip brand", children: [docs.length, " documents"] }) })] }), _jsx("div", { className: "row", children: Object.entries(TYPE_LABEL).map(([k, v]) => (_jsxs("div", { className: "card kpi", children: [_jsx("div", { className: "label", children: v }), _jsx("div", { className: "value", children: counts[k] || 0 }), _jsx("div", { className: "delta", children: "in catalog" })] }, k))) }), _jsxs("div", { className: "card", children: [_jsxs("div", { style: { display: "flex", gap: 10, marginBottom: 12, flexWrap: "wrap" }, children: [_jsxs("select", { value: docType, onChange: (e) => setDocType(e.target.value), style: { width: "auto" }, children: [_jsx("option", { value: "", children: "All doc types" }), Object.entries(TYPE_LABEL).map(([k, v]) => (_jsx("option", { value: k, children: v }, k)))] }), _jsxs("select", { value: basin, onChange: (e) => setBasin(e.target.value), style: { width: "auto" }, children: [_jsx("option", { value: "", children: "All basins" }), _jsx("option", { children: "Permian" }), _jsx("option", { children: "Bakken" }), _jsx("option", { children: "Eagle Ford" }), _jsx("option", { children: "Marcellus" }), _jsx("option", { children: "DJ" })] }), _jsx("input", { placeholder: "Search title, author, ID...", value: search, onChange: (e) => setSearch(e.target.value), style: { flex: 1, minWidth: 220 } })] }), _jsx("div", { style: { overflow: "auto", maxHeight: 520 }, children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Doc ID" }), _jsx("th", { children: "Type" }), _jsx("th", { children: "Title" }), _jsx("th", { children: "Basin" }), _jsx("th", { children: "Well" }), _jsx("th", { children: "Pages" }), _jsx("th", { children: "Authored" }), _jsx("th", {})] }) }), _jsx("tbody", { children: filtered.map(d => (_jsxs("tr", { children: [_jsx("td", { className: "mono muted", children: d.doc_id }), _jsx("td", { children: _jsx("span", { className: `chip ${TYPE_TONE[d.doc_type] || ""}`, children: TYPE_LABEL[d.doc_type] || d.doc_type }) }), _jsx("td", { children: d.doc_title }), _jsx("td", { children: d.basin || "-" }), _jsx("td", { className: "mono", children: d.well_id || "-" }), _jsx("td", { className: "mono", children: d.page_count }), _jsx("td", { className: "mono muted", children: d.date_authored }), _jsx("td", { children: _jsx("a", { href: d.source_path, target: "_blank", rel: "noreferrer", children: "open" }) })] }, d.doc_id))) })] }) })] })] }));
}
