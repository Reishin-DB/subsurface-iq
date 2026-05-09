export default function Architecture() {
  return (
    <>
      <div className="page-head">
        <div>
          <h2>Architecture</h2>
          <p className="subtitle">
            Subsurface IQ is a multi-agent assistant. The Orchestrator classifies
            the question, fans out to the RAG Agent and the SQL/Genie Agent in
            parallel, and the Synthesizer merges everything into a cited answer.
            All assets are governed by Unity Catalog.
          </p>
        </div>
        <div className="right">
          <span className="chip brand">Live</span>
          <span className="chip">Streaming SSE</span>
        </div>
      </div>

      <div className="arch-wrap">
        <svg className="arch-svg" viewBox="0 0 1100 520" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#ff7033" />
            </marker>
            <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#161e2e" />
              <stop offset="100%" stopColor="#0a0e1a" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="1100" height="520" fill="url(#grad)" rx="8" />

          {/* User */}
          <g>
            <rect x="40" y="220" width="160" height="72" rx="8" fill="#111827" stroke="#1f2937" />
            <text x="120" y="252" textAnchor="middle" fill="#e5e7eb" fontSize="14" fontWeight="600">User Query</text>
            <text x="120" y="272" textAnchor="middle" fill="#9ca3af" fontSize="11">Engineer / Geoscientist</text>
          </g>

          {/* Orchestrator */}
          <g>
            <rect x="270" y="220" width="180" height="72" rx="8" fill="#161e2e" stroke="#ff7033" strokeWidth="2" />
            <text x="360" y="252" textAnchor="middle" fill="#ff7033" fontSize="14" fontWeight="700">Orchestrator</text>
            <text x="360" y="272" textAnchor="middle" fill="#9ca3af" fontSize="11">Keyword router (deterministic)</text>
          </g>

          {/* RAG Agent */}
          <g>
            <rect x="540" y="80" width="200" height="72" rx="8" fill="#161e2e" stroke="#22c55e" />
            <text x="640" y="112" textAnchor="middle" fill="#22c55e" fontSize="13" fontWeight="700">RAG Agent</text>
            <text x="640" y="132" textAnchor="middle" fill="#9ca3af" fontSize="11">Hybrid VS + metadata filters</text>
          </g>

          {/* Genie Agent */}
          <g>
            <rect x="540" y="370" width="200" height="72" rx="8" fill="#161e2e" stroke="#fbb300" />
            <text x="640" y="402" textAnchor="middle" fill="#fbb300" fontSize="13" fontWeight="700">Genie Agent</text>
            <text x="640" y="422" textAnchor="middle" fill="#9ca3af" fontSize="11">NL to SQL on UC tables</text>
          </g>

          {/* Vector Search */}
          <g>
            <rect x="800" y="40" width="180" height="58" rx="6" fill="#0f1a14" stroke="#22c55e" strokeDasharray="4 4" />
            <text x="890" y="65" textAnchor="middle" fill="#22c55e" fontSize="12" fontWeight="600">Vector Search</text>
            <text x="890" y="82" textAnchor="middle" fill="#9ca3af" fontSize="10">subsurface_iq.chunks_index</text>
          </g>

          {/* UC Volume */}
          <g>
            <rect x="800" y="120" width="180" height="58" rx="6" fill="#0f1a14" stroke="#22c55e" strokeDasharray="4 4" />
            <text x="890" y="145" textAnchor="middle" fill="#22c55e" fontSize="12" fontWeight="600">UC Volume + PDFs</text>
            <text x="890" y="162" textAnchor="middle" fill="#9ca3af" fontSize="10">subsurface_iq/raw (volume)</text>
          </g>

          {/* Genie Space */}
          <g>
            <rect x="800" y="340" width="180" height="58" rx="6" fill="#1a1208" stroke="#fbb300" strokeDasharray="4 4" />
            <text x="890" y="365" textAnchor="middle" fill="#fbb300" fontSize="12" fontWeight="600">Genie Space</text>
            <text x="890" y="382" textAnchor="middle" fill="#9ca3af" fontSize="10">Wells &amp; Production</text>
          </g>

          {/* Delta tables */}
          <g>
            <rect x="800" y="420" width="180" height="58" rx="6" fill="#1a1208" stroke="#fbb300" strokeDasharray="4 4" />
            <text x="890" y="445" textAnchor="middle" fill="#fbb300" fontSize="12" fontWeight="600">Delta tables</text>
            <text x="890" y="462" textAnchor="middle" fill="#9ca3af" fontSize="10">subsurface_iq.* (Delta)</text>
          </g>

          {/* Synthesizer */}
          <g>
            <rect x="270" y="60" width="180" height="60" rx="8" fill="#161e2e" stroke="#3b82f6" />
            <text x="360" y="88" textAnchor="middle" fill="#3b82f6" fontSize="13" fontWeight="700">Synthesizer</text>
            <text x="360" y="106" textAnchor="middle" fill="#9ca3af" fontSize="11">Cited Markdown (deterministic merge)</text>
          </g>

          {/* UC banner */}
          <g>
            <rect x="40" y="20" width="200" height="32" rx="6" fill="#0a0e1a" stroke="#ff7033" strokeDasharray="4 4" />
            <text x="140" y="40" textAnchor="middle" fill="#ff7033" fontSize="12" fontWeight="700">Unity Catalog (governance)</text>
          </g>

          {/* Edges */}
          <g fill="none" stroke="#ff7033" strokeWidth="2" markerEnd="url(#arrow)">
            <path d="M 200 256 L 270 256" className="flow" />
            <path d="M 450 244 C 500 200, 510 130, 540 116" className="flow" />
            <path d="M 450 268 C 500 320, 510 396, 540 406" className="flow" />
            <path d="M 740 116 L 800 70"  className="flow" />
            <path d="M 740 116 L 800 148" className="flow" />
            <path d="M 740 406 L 800 370" className="flow" />
            <path d="M 740 406 L 800 449" className="flow" />
            <path d="M 640 80 C 540 60, 470 70, 450 90" className="flow" />
            <path d="M 640 442 C 540 470, 470 460, 450 110" className="flow" stroke="#3b82f6" />
            <path d="M 270 90 C 220 90, 200 180, 200 220" className="flow" stroke="#3b82f6" />
          </g>
        </svg>
      </div>

      <div className="row">
        <div className="card">
          <div style={{ fontSize: 11, color: "var(--text-dim)" }}>Step 1</div>
          <strong>Orchestrator</strong>
          <p style={{ fontSize: 12.5, color: "var(--text-dim)" }}>
            Deterministic keyword router decides whether to fan out to docs,
            data, or both. Extracts basin / well / doc-type filters from the
            question. No LLM round trip - sub-millisecond routing.
          </p>
        </div>
        <div className="card">
          <div style={{ fontSize: 11, color: "var(--text-dim)" }}>Step 2a</div>
          <strong>RAG Agent</strong>
          <p style={{ fontSize: 12.5, color: "var(--text-dim)" }}>
            Hybrid (semantic + keyword) Vector Search query against the index
            with the orchestrator's metadata filters. Returns chunks with page
            citations.
          </p>
        </div>
        <div className="card">
          <div style={{ fontSize: 11, color: "var(--text-dim)" }}>Step 2b</div>
          <strong>Genie Agent</strong>
          <p style={{ fontSize: 12.5, color: "var(--text-dim)" }}>
            Calls the Genie Conversation API. Returns the SQL Genie wrote, the
            result rows, and Genie's own grounded narrative summary.
          </p>
        </div>
        <div className="card">
          <div style={{ fontSize: 11, color: "var(--text-dim)" }}>Step 3</div>
          <strong>Synthesizer</strong>
          <p style={{ fontSize: 12.5, color: "var(--text-dim)" }}>
            Deterministic Markdown merge. Leads with Genie's grounded narrative,
            renders the result table + collapsible SQL, then a bulleted list of
            RAG citations with snippet excerpts. No hallucination surface.
          </p>
        </div>
      </div>
    </>
  );
}
