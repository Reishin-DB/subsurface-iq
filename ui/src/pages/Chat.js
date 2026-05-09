import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { streamChat } from "../api";
const SUGGESTED = [
    { lbl: "Production · structured", q: "Top 5 wells by oil production this quarter" },
    { lbl: "Operations · structured", q: "Open HSE incidents grouped by severity" },
    { lbl: "Reservoir · documents", q: "Summarise the latest reservoir study for the Permian" },
    { lbl: "Multi-agent fan-out", q: "Compare WELL-014 production to its completion design" },
];
const TONE = {
    routing: "routing", info: "info", good: "good", warn: "warn", bad: "bad",
};
export default function Chat() {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [busy, setBusy] = useState(false);
    const abortRef = useRef(null);
    const endRef = useRef(null);
    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, [messages]);
    async function send(question) {
        if (!question.trim() || busy)
            return;
        const trace = [];
        const userMsg = { role: "user", text: question };
        const assistantMsg = { role: "assistant", text: "", trace, streaming: true };
        setMessages((m) => [...m, userMsg, assistantMsg]);
        setInput("");
        setBusy(true);
        const ctl = new AbortController();
        abortRef.current = ctl;
        let answer = "";
        let citations = [];
        let data = null;
        const handle = (e) => {
            switch (e.event) {
                case "route":
                    if (e.data?.agents) {
                        trace.push({ kind: "route", label: `Routing: ${e.data.agents.join(" + ")}`, tone: "routing" });
                    }
                    else {
                        trace.push({ kind: "route", label: "Classifying...", tone: "routing" });
                    }
                    break;
                case "rag.start":
                    trace.push({ kind: "rag", label: "Querying documents", tone: "info" });
                    break;
                case "rag.done":
                    trace.push({ kind: "rag", label: `Docs: ${e.data?.n_chunks ?? 0} chunks`, tone: "good" });
                    citations = e.data?.citations || citations;
                    break;
                case "genie.start":
                    trace.push({ kind: "genie", label: "Querying Genie", tone: "info" });
                    break;
                case "genie.done":
                    trace.push({
                        kind: "genie",
                        label: `Genie: ${e.data?.row_count ?? 0} rows`,
                        tone: e.data?.status === "ok" ? "good" : "warn",
                    });
                    data = e.data;
                    break;
                case "synth.start":
                    trace.push({ kind: "synth", label: "Synthesizing", tone: "info" });
                    break;
                case "synth.done":
                    answer = e.data?.answer || "";
                    break;
                case "final":
                    answer = e.data?.answer || answer;
                    citations = e.data?.citations || citations;
                    data = e.data?.data || data;
                    break;
                case "error":
                    answer = `**Error:** ${e.data?.error}`;
                    break;
            }
            setMessages((m) => {
                const copy = [...m];
                copy[copy.length - 1] = {
                    role: "assistant",
                    text: answer || "",
                    trace: [...trace],
                    citations,
                    data,
                    streaming: e.event !== "final" && e.event !== "error",
                };
                return copy;
            });
        };
        try {
            await streamChat(question, handle, ctl.signal);
        }
        catch {
            // surfaced via error event
        }
        finally {
            setBusy(false);
            setMessages((m) => {
                const copy = [...m];
                if (copy.length)
                    copy[copy.length - 1] = { ...copy[copy.length - 1], streaming: false };
                return copy;
            });
        }
    }
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "page-head", children: [_jsxs("div", { children: [_jsx("h2", { children: "Chat" }), _jsx("p", { className: "subtitle", children: "Ask in plain English. Subsurface IQ routes the question to a documents agent, a SQL agent, or both, and synthesizes one cited answer." })] }), _jsxs("div", { className: "right", children: [_jsxs("span", { className: "chip routing", children: [_jsxs("span", { className: "streaming-dots", children: [_jsx("span", {}), _jsx("span", {}), _jsx("span", {})] }), " Multi-agent"] }), _jsx("span", { className: "chip brand", children: "Genie + Vector Search" })] })] }), _jsxs("div", { className: "chat-wrap", children: [_jsxs("div", { className: "chat-history", children: [messages.length === 0 && (_jsxs("div", { className: "hero", children: [_jsx("h3", { children: "Ask the lakehouse anything." }), _jsx("p", { children: "Subsurface IQ orchestrates a Vector Search RAG agent and a NL-to-SQL agent over Unity Catalog. Try one of these to see all three agents in flight." }), _jsx("div", { className: "suggested", children: SUGGESTED.map((s) => (_jsxs("button", { className: "suggest-card", onClick: () => send(s.q), children: [_jsx("div", { className: "lbl", children: s.lbl }), _jsx("div", { className: "q", children: s.q })] }, s.q))) })] })), messages.map((m, i) => (_jsxs("div", { children: [m.role === "assistant" && m.trace && m.trace.length > 0 && (_jsxs("div", { className: "agent-trace", children: [m.trace.map((t, j) => (_jsx("span", { className: `chip ${TONE[t.tone || ""] || ""}`, children: t.label }, j))), m.streaming && (_jsxs("span", { className: "streaming-dots", children: [_jsx("span", {}), _jsx("span", {}), _jsx("span", {})] }))] })), _jsx("div", { className: `msg ${m.role}`, children: m.role === "user" ? (_jsx("span", { children: m.text })) : (_jsxs(_Fragment, { children: [m.text ? (_jsx(ReactMarkdown, { remarkPlugins: [remarkGfm], children: m.text })) : (_jsx("span", { className: "muted", children: "Thinking..." })), m.data?.sql && (_jsxs("details", { style: { marginTop: 12 }, children: [_jsxs("summary", { style: { cursor: "pointer", fontSize: 12, color: "var(--text-3)" }, children: ["Show generated SQL (", m.data.row_count ?? 0, " rows)"] }), _jsx("pre", { children: m.data.sql }), m.data.columns && m.data.rows?.length > 0 && (_jsx("div", { style: { overflowX: "auto", marginTop: 6 }, children: _jsxs("table", { children: [_jsx("thead", { children: _jsx("tr", { children: m.data.columns.map((c) => _jsx("th", { children: c }, c)) }) }), _jsx("tbody", { children: m.data.rows.slice(0, 12).map((r, k) => (_jsx("tr", { children: r.map((v, vi) => _jsx("td", { children: String(v) }, vi)) }, k))) })] }) }))] })), m.citations && m.citations.length > 0 && (_jsx("div", { className: "citations", children: m.citations.map((c, k) => (_jsxs("a", { href: c.source_path, target: "_blank", rel: "noreferrer", children: [_jsx("span", { className: "src-tag", children: c.doc_type?.replace(/_/g, " ") || "doc" }), c.doc_title || c.doc_id, " ", _jsxs("span", { className: "muted", children: ["\u00B7 p.", c.page] }), c.well_id ? _jsxs("span", { className: "muted", children: ["\u00B7 ", c.well_id] }) : null, c.basin ? _jsxs("span", { className: "muted", children: ["\u00B7 ", c.basin] }) : null] }, k))) }))] })) })] }, i))), _jsx("div", { ref: endRef })] }), _jsxs("div", { className: "chat-input", children: [_jsx("textarea", { value: input, onChange: (e) => setInput(e.target.value), placeholder: "Ask anything about wells, production, equipment, HSE, or documents...", onKeyDown: (e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        send(input);
                                    }
                                } }), _jsx("button", { onClick: () => send(input), disabled: busy || !input.trim(), children: busy ? _jsxs("span", { className: "streaming-dots", children: [_jsx("span", {}), _jsx("span", {}), _jsx("span", {})] }) : "Send" })] })] })] }));
}
