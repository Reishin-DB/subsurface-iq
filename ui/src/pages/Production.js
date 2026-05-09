import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from "react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer, } from "recharts";
import { getJSON } from "../api";
export default function Production() {
    const [wells, setWells] = useState([]);
    const [selected, setSelected] = useState("");
    const [series, setSeries] = useState([]);
    const [byBasin, setByBasin] = useState([]);
    useEffect(() => {
        getJSON("/api/wells").then(ws => {
            setWells(ws);
            if (ws[0])
                setSelected(ws[0].well_id);
        });
        getJSON("/api/production/summary/by-basin").then(setByBasin);
    }, []);
    useEffect(() => {
        if (!selected)
            return;
        getJSON(`/api/production/${selected}`).then(setSeries);
    }, [selected]);
    const stats = useMemo(() => {
        if (!series.length)
            return null;
        const oil = series.reduce((a, r) => a + (r.oil_bbl || 0), 0);
        const gas = series.reduce((a, r) => a + (r.gas_mcf || 0), 0);
        const water = series.reduce((a, r) => a + (r.water_bbl || 0), 0);
        const dt = series.reduce((a, r) => a + (r.downtime_hours || 0), 0);
        const wc = water / Math.max(oil + water, 1);
        return { oil, gas, water, dt, wc };
    }, [series]);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "page-head", children: [_jsxs("div", { children: [_jsx("h2", { children: "Production" }), _jsx("p", { className: "subtitle", children: "90 days of daily production with realistic Arps decline, correlated water cut, and downtime events." })] }), _jsxs("div", { className: "right", children: [_jsxs("span", { className: "chip brand", children: [wells.length, " wells"] }), _jsx("span", { className: "chip", children: "90-day window" })] })] }), _jsxs("div", { className: "card", children: [_jsxs("div", { style: { display: "flex", gap: 10, alignItems: "center", marginBottom: 14 }, children: [_jsx("span", { style: { fontSize: 12, color: "var(--text-3)" }, children: "Well" }), _jsx("select", { value: selected, onChange: (e) => setSelected(e.target.value), style: { width: "auto" }, children: wells.map(w => (_jsxs("option", { value: w.well_id, children: [w.well_id, " \u00B7 ", w.basin] }, w.well_id))) })] }), stats && (_jsxs("div", { className: "row", style: { marginBottom: 16 }, children: [_jsxs("div", { className: "card kpi", style: { margin: 0 }, children: [_jsx("div", { className: "label", children: "90d Oil" }), _jsx("div", { className: "value brand", children: Math.round(stats.oil).toLocaleString() }), _jsx("div", { className: "delta", children: "bbl" })] }), _jsxs("div", { className: "card kpi", style: { margin: 0 }, children: [_jsx("div", { className: "label", children: "90d Gas" }), _jsx("div", { className: "value", style: { color: "var(--gold)" }, children: Math.round(stats.gas).toLocaleString() }), _jsx("div", { className: "delta", children: "Mcf" })] }), _jsxs("div", { className: "card kpi", style: { margin: 0 }, children: [_jsx("div", { className: "label", children: "90d Water" }), _jsx("div", { className: "value", style: { color: "var(--blue)" }, children: Math.round(stats.water).toLocaleString() }), _jsx("div", { className: "delta", children: "bbl" })] }), _jsxs("div", { className: "card kpi", style: { margin: 0 }, children: [_jsx("div", { className: "label", children: "Avg water cut" }), _jsxs("div", { className: "value", children: [Math.round(stats.wc * 100), "%"] }), _jsxs("div", { className: "delta", children: [stats.dt.toFixed(0), " hrs downtime"] })] })] })), _jsx(ResponsiveContainer, { width: "100%", height: 300, children: _jsxs(AreaChart, { data: series, margin: { top: 10, right: 24, left: 0, bottom: 0 }, children: [_jsxs("defs", { children: [_jsxs("linearGradient", { id: "oilG", x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "0%", stopColor: "#ff7033", stopOpacity: 0.7 }), _jsx("stop", { offset: "100%", stopColor: "#ff7033", stopOpacity: 0 })] }), _jsxs("linearGradient", { id: "gasG", x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "0%", stopColor: "#fbbf24", stopOpacity: 0.5 }), _jsx("stop", { offset: "100%", stopColor: "#fbbf24", stopOpacity: 0 })] }), _jsxs("linearGradient", { id: "wG", x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "0%", stopColor: "#3b82f6", stopOpacity: 0.5 }), _jsx("stop", { offset: "100%", stopColor: "#3b82f6", stopOpacity: 0 })] })] }), _jsx(CartesianGrid, { stroke: "var(--border)", strokeDasharray: "3 3" }), _jsx(XAxis, { dataKey: "prod_date", tick: { fontSize: 10 }, minTickGap: 24 }), _jsx(YAxis, { tick: { fontSize: 11 } }), _jsx(Tooltip, {}), _jsx(Legend, {}), _jsx(Area, { type: "monotone", dataKey: "oil_bbl", stroke: "#ff7033", fill: "url(#oilG)", name: "Oil (bbl)" }), _jsx(Area, { type: "monotone", dataKey: "gas_mcf", stroke: "#fbbf24", fill: "url(#gasG)", name: "Gas (Mcf)" }), _jsx(Area, { type: "monotone", dataKey: "water_bbl", stroke: "#3b82f6", fill: "url(#wG)", name: "Water (bbl)" })] }) })] }), _jsxs("div", { className: "card", children: [_jsx("h3", { style: { margin: "0 0 12px", fontSize: 14, color: "var(--text-2)" }, children: "Cumulative production by basin (90 days)" }), _jsx(ResponsiveContainer, { width: "100%", height: 260, children: _jsxs(BarChart, { data: byBasin, children: [_jsx(CartesianGrid, { stroke: "var(--border)", strokeDasharray: "3 3" }), _jsx(XAxis, { dataKey: "basin", tick: { fontSize: 12 } }), _jsx(YAxis, { tick: { fontSize: 11 } }), _jsx(Tooltip, {}), _jsx(Legend, {}), _jsx(Bar, { dataKey: "oil_bbl", fill: "#ff7033", name: "Oil bbl", radius: [4, 4, 0, 0] }), _jsx(Bar, { dataKey: "gas_mcf", fill: "#fbbf24", name: "Gas Mcf", radius: [4, 4, 0, 0] }), _jsx(Bar, { dataKey: "water_bbl", fill: "#3b82f6", name: "Water bbl", radius: [4, 4, 0, 0] })] }) })] })] }));
}
