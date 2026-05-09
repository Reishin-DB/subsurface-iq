import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import { getJSON } from "../api";
const COLOR = {
    "Permian": "#ff7033", "Bakken": "#fbbf24", "Eagle Ford": "#22c55e",
    "Marcellus": "#3b82f6", "DJ": "#a78bfa",
};
export default function Wells() {
    const [wells, setWells] = useState([]);
    const [filter, setFilter] = useState("");
    const [basinFilter, setBasinFilter] = useState("");
    useEffect(() => { getJSON("/api/wells").then(setWells); }, []);
    const filtered = useMemo(() => wells.filter(w => (!filter || (w.well_id.toLowerCase().includes(filter.toLowerCase())
        || w.basin.toLowerCase().includes(filter.toLowerCase())
        || w.operator.toLowerCase().includes(filter.toLowerCase()))) &&
        (!basinFilter || w.basin === basinFilter)), [wells, filter, basinFilter]);
    const stats = useMemo(() => {
        const total = wells.length;
        const producing = wells.filter(w => w.status === "Producing").length;
        const byBasin = {};
        let ipSum = 0;
        let ipN = 0;
        wells.forEach(w => {
            byBasin[w.basin] = (byBasin[w.basin] || 0) + 1;
            if (w.initial_oil_bbl_d) {
                ipSum += w.initial_oil_bbl_d;
                ipN++;
            }
        });
        const avgIP = ipN ? Math.round(ipSum / ipN) : 0;
        return { total, producing, byBasin, avgIP };
    }, [wells]);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "page-head", children: [_jsxs("div", { children: [_jsx("h2", { children: "Wells" }), _jsx("p", { className: "subtitle", children: "Synthetic wells across 5 US basins. Click a marker for details. Governed via Unity Catalog." })] }), _jsxs("div", { className: "right", children: [_jsxs("span", { className: "chip", children: [stats.total, " wells"] }), _jsxs("span", { className: "chip good", children: [stats.producing, " producing"] })] })] }), _jsxs("div", { className: "row", children: [_jsxs("div", { className: "card kpi", children: [_jsx("div", { className: "label", children: "Total wells" }), _jsx("div", { className: "value brand", children: stats.total }), _jsxs("div", { className: "delta", children: [stats.producing, " producing"] })] }), Object.entries(stats.byBasin).map(([k, v]) => (_jsxs("div", { className: "card kpi", children: [_jsx("div", { className: "label", style: { color: COLOR[k] }, children: k }), _jsx("div", { className: "value", children: v }), _jsx("div", { className: "delta", children: "wells in basin" })] }, k))), _jsxs("div", { className: "card kpi", children: [_jsx("div", { className: "label", children: "Avg IP30" }), _jsx("div", { className: "value", children: stats.avgIP.toLocaleString() }), _jsx("div", { className: "delta", children: "bbl/day" })] })] }), _jsx("div", { className: "card", style: { padding: 0, overflow: "hidden" }, children: _jsxs(MapContainer, { center: [37.5, -98], zoom: 4, style: { height: 380 }, scrollWheelZoom: false, children: [_jsx(TileLayer, { attribution: '\u00A9 OSM \u00A9 CARTO', url: "https://cartodb-basemaps-a.global.ssl.fastly.net/dark_all/{z}/{x}/{y}.png" }), filtered.map(w => (_jsx(CircleMarker, { center: [w.lat, w.lon], radius: 6, pathOptions: {
                                color: COLOR[w.basin] || "#ff7033",
                                weight: 1.5,
                                fillOpacity: 0.85,
                                fillColor: COLOR[w.basin] || "#ff7033",
                            }, children: _jsxs(Tooltip, { direction: "top", children: [_jsx("strong", { children: w.well_id }), " \u00B7 ", w.basin, _jsx("br", {}), w.formation, " (", w.well_type, ")", _jsx("br", {}), "IP30 ", w.initial_oil_bbl_d, " bbl/d"] }) }, w.well_id)))] }) }), _jsxs("div", { className: "card", children: [_jsxs("div", { style: { display: "flex", gap: 10, marginBottom: 12, flexWrap: "wrap" }, children: [_jsxs("select", { value: basinFilter, onChange: (e) => setBasinFilter(e.target.value), style: { width: "auto" }, children: [_jsx("option", { value: "", children: "All basins" }), Object.keys(stats.byBasin).map(b => _jsx("option", { children: b }, b))] }), _jsx("input", { placeholder: "Filter by well, basin, operator...", value: filter, onChange: (e) => setFilter(e.target.value), style: { flex: 1, minWidth: 220 } })] }), _jsx("div", { style: { overflow: "auto", maxHeight: 420 }, children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Well" }), _jsx("th", { children: "Basin" }), _jsx("th", { children: "Operator" }), _jsx("th", { children: "Formation" }), _jsx("th", { children: "Status" }), _jsx("th", { children: "MD ft" }), _jsx("th", { children: "Lateral ft" }), _jsx("th", { children: "IP30 bbl/d" })] }) }), _jsx("tbody", { children: filtered.map(w => (_jsxs("tr", { children: [_jsx("td", { children: _jsx("strong", { children: w.well_id }) }), _jsx("td", { children: _jsx("span", { className: "chip", style: { borderColor: COLOR[w.basin], color: COLOR[w.basin] }, children: w.basin }) }), _jsx("td", { children: w.operator }), _jsx("td", { children: w.formation }), _jsx("td", { children: _jsx("span", { className: `chip ${w.status === "Producing" ? "good" : w.status === "Drilling" ? "warn" : "bad"}`, children: w.status }) }), _jsx("td", { className: "mono", children: Math.round(w.depth_md_ft).toLocaleString() }), _jsx("td", { className: "mono", children: Math.round(w.lateral_length_ft).toLocaleString() }), _jsx("td", { className: "mono", children: Math.round(w.initial_oil_bbl_d) })] }, w.well_id))) })] }) })] })] }));
}
