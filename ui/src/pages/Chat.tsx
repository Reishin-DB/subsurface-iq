import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { streamChat, ChatEvent } from "../api";

type Trace = { kind: string; label: string; tone?: string };

type Msg = {
  role: "user" | "assistant";
  text: string;
  trace?: Trace[];
  citations?: any[];
  data?: any;
  streaming?: boolean;
};

type Suggest = { lbl: string; q: string };
const SUGGESTED: Suggest[] = [
  { lbl: "Production · structured", q: "Top 5 wells by oil production this quarter" },
  { lbl: "Operations · structured",  q: "Open HSE incidents grouped by severity" },
  { lbl: "Reservoir · documents",    q: "Summarise the latest reservoir study for the Permian" },
  { lbl: "Multi-agent fan-out",      q: "Compare WELL-014 production to its completion design" },
];

const TONE: Record<string,string> = {
  routing: "routing", info: "info", good: "good", warn: "warn", bad: "bad",
};

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  async function send(question: string) {
    if (!question.trim() || busy) return;
    const trace: Trace[] = [];
    const userMsg: Msg = { role: "user", text: question };
    const assistantMsg: Msg = { role: "assistant", text: "", trace, streaming: true };
    setMessages((m) => [...m, userMsg, assistantMsg]);
    setInput("");
    setBusy(true);

    const ctl = new AbortController();
    abortRef.current = ctl;

    let answer = "";
    let citations: any[] = [];
    let data: any = null;

    const handle = (e: ChatEvent) => {
      switch (e.event) {
        case "route":
          if (e.data?.agents) {
            trace.push({ kind: "route", label: `Routing: ${e.data.agents.join(" + ")}`, tone: "routing" });
          } else {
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
    } catch {
      // surfaced via error event
    } finally {
      setBusy(false);
      setMessages((m) => {
        const copy = [...m];
        if (copy.length) copy[copy.length - 1] = { ...copy[copy.length - 1], streaming: false };
        return copy;
      });
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Chat</h2>
          <p className="subtitle">
            Ask in plain English. Subsurface IQ routes the question to a documents
            agent, a SQL agent, or both, and synthesizes one cited answer.
          </p>
        </div>
        <div className="right">
          <span className="chip routing"><span className="streaming-dots"><span/><span/><span/></span> Multi-agent</span>
          <span className="chip brand">Genie + Vector Search</span>
        </div>
      </div>

      <div className="chat-wrap">
        <div className="chat-history">
          {messages.length === 0 && (
            <div className="hero">
              <h3>Ask the lakehouse anything.</h3>
              <p>
                Subsurface IQ orchestrates a Vector Search RAG agent and a NL-to-SQL
                agent over Unity Catalog. Try one of these to see all three agents in flight.
              </p>
              <div className="suggested">
                {SUGGESTED.map((s) => (
                  <button key={s.q} className="suggest-card" onClick={() => send(s.q)}>
                    <div className="lbl">{s.lbl}</div>
                    <div className="q">{s.q}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i}>
              {m.role === "assistant" && m.trace && m.trace.length > 0 && (
                <div className="agent-trace">
                  {m.trace.map((t, j) => (
                    <span key={j} className={`chip ${TONE[t.tone || ""] || ""}`}>
                      {t.label}
                    </span>
                  ))}
                  {m.streaming && (
                    <span className="streaming-dots"><span/><span/><span/></span>
                  )}
                </div>
              )}
              <div className={`msg ${m.role}`}>
                {m.role === "user" ? (
                  <span>{m.text}</span>
                ) : (
                  <>
                    {m.text ? (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                    ) : (
                      <span className="muted">Thinking...</span>
                    )}
                    {m.data?.sql && (
                      <details style={{ marginTop: 12 }}>
                        <summary style={{ cursor: "pointer", fontSize: 12, color: "var(--text-3)" }}>
                          Show generated SQL ({m.data.row_count ?? 0} rows)
                        </summary>
                        <pre>{m.data.sql}</pre>
                        {m.data.columns && m.data.rows?.length > 0 && (
                          <div style={{ overflowX: "auto", marginTop: 6 }}>
                            <table>
                              <thead>
                                <tr>{m.data.columns.map((c: string) => <th key={c}>{c}</th>)}</tr>
                              </thead>
                              <tbody>
                                {m.data.rows.slice(0, 12).map((r: any[], k: number) => (
                                  <tr key={k}>{r.map((v, vi) => <td key={vi}>{String(v)}</td>)}</tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </details>
                    )}
                    {m.citations && m.citations.length > 0 && (
                      <div className="citations">
                        {m.citations.map((c: any, k: number) => (
                          <a key={k} href={c.source_path} target="_blank" rel="noreferrer">
                            <span className="src-tag">{c.doc_type?.replace(/_/g, " ") || "doc"}</span>
                            {c.doc_title || c.doc_id} <span className="muted">· p.{c.page}</span>
                            {c.well_id ? <span className="muted">· {c.well_id}</span> : null}
                            {c.basin ? <span className="muted">· {c.basin}</span> : null}
                          </a>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <div className="chat-input">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about wells, production, equipment, HSE, or documents..."
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
          />
          <button onClick={() => send(input)} disabled={busy || !input.trim()}>
            {busy ? <span className="streaming-dots"><span/><span/><span/></span> : "Send"}
          </button>
        </div>
      </div>
    </>
  );
}
