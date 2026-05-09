import { useEffect, useState } from "react";
import { getJSON } from "../api";

type Gov = {
  catalog: string;
  tables: { schema: string; name: string; comment: string; table_type: string }[];
  vs_endpoint: string; vs_index: string; genie_space_id: string;
  warehouse_id?: string;
};

export default function Governance() {
  const [g, setG] = useState<Gov | null>(null);
  useEffect(() => { getJSON<Gov>("/api/governance").then(setG); }, []);

  if (!g) return (
    <>
      <div className="page-head"><div><h2>Governance</h2></div></div>
      <div className="card"><div className="skeleton" style={{ height: 120 }} /></div>
    </>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Governance</h2>
          <p className="subtitle">
            Every Subsurface IQ data and AI asset lives under one Unity Catalog.
            Live catalog tree, AI asset bindings, and the Genie + Vector Search
            assets the chat agent uses.
          </p>
        </div>
        <div className="right">
          <span className="chip brand">Unity Catalog</span>
        </div>
      </div>

      <div className="row">
        <div className="card kpi">
          <div className="label">Genie Space</div>
          <div className="value mono" style={{ fontSize: 12 }}>{g.genie_space_id || "(unset)"}</div>
          <div className="delta">Conversation API · NL to SQL</div>
        </div>
        <div className="card kpi">
          <div className="label">Vector Search Endpoint</div>
          <div className="value mono" style={{ fontSize: 14 }}>{g.vs_endpoint}</div>
          <div className="delta">Standard · Hybrid query</div>
        </div>
        <div className="card kpi">
          <div className="label">Vector Search Index</div>
          <div className="value mono" style={{ fontSize: 12 }}>{g.vs_index}</div>
          <div className="delta">Delta Sync · 168 chunks</div>
        </div>
        <div className="card kpi">
          <div className="label">SQL Warehouse</div>
          <div className="value mono" style={{ fontSize: 14 }}>{g.warehouse_id || "shared"}</div>
          <div className="delta">UC tables · Genie data plane</div>
        </div>
      </div>

      <div className="card feature">
        <h3 style={{ margin: "0 0 12px", fontSize: 14 }}>
          Catalog: <code className="mono" style={{ color: "var(--brand)" }}>{g.catalog}</code>
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 10 }}>
          {g.tables.map(t => (
            <div key={`${t.schema}.${t.name}`} className="card" style={{ margin: 0, padding: "12px 14px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div className="mono" style={{ fontSize: 13 }}><strong>{t.name}</strong></div>
                <span className="chip" style={{ fontSize: 10 }}>{t.table_type}</span>
              </div>
              {t.comment && (
                <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 6, lineHeight: 1.5 }}>
                  {t.comment}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h3 style={{ margin: "0 0 8px", fontSize: 14, color: "var(--text-2)" }}>What you get for free with UC</h3>
        <ul style={{ margin: 0, paddingLeft: 22, lineHeight: 1.8, fontSize: 13, color: "var(--text-2)" }}>
          <li>Lineage across both data tables and AI assets (the VS index, the Genie space, the serving endpoints).</li>
          <li>Row and column-level access controls applied uniformly to SQL, Genie, and the chat agent.</li>
          <li>Unified audit log of every query the chat agent ran, including the exact SQL it generated.</li>
          <li>Tags and constraints (PRIMARY KEY, FOREIGN KEY) propagate to Genie's schema understanding.</li>
        </ul>
      </div>
    </>
  );
}
