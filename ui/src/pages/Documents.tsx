import { useEffect, useMemo, useState } from "react";
import { getJSON } from "../api";

type Doc = {
  doc_id: string; doc_type: string; doc_title: string;
  well_id: string | null; basin: string | null;
  date_authored: string; author: string;
  page_count: number; source_path: string;
};

const TYPE_LABEL: Record<string,string> = {
  well_report: "Well Report",
  reservoir_study: "Reservoir Study",
  geological_survey: "Geological Survey",
  hse_compliance: "HSE Compliance",
};

const TYPE_TONE: Record<string,string> = {
  well_report: "brand",
  reservoir_study: "good",
  geological_survey: "warn",
  hse_compliance: "bad",
};

export default function Documents() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [docType, setDocType] = useState("");
  const [basin, setBasin] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let q = "/api/docs?";
    if (docType) q += `doc_type=${docType}&`;
    if (basin) q += `basin=${basin}&`;
    getJSON<Doc[]>(q).then(setDocs);
  }, [docType, basin]);

  const filtered = useMemo(() => {
    if (!search) return docs;
    const s = search.toLowerCase();
    return docs.filter(d =>
      d.doc_title?.toLowerCase().includes(s) ||
      d.author?.toLowerCase().includes(s) ||
      d.doc_id?.toLowerCase().includes(s));
  }, [docs, search]);

  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    docs.forEach(d => { out[d.doc_type] = (out[d.doc_type] || 0) + 1; });
    return out;
  }, [docs]);

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Documents</h2>
          <p className="subtitle">
            Synthetic upstream documents in the UC volume{" "}
            <code className="mono" style={{ color: "var(--text-3)" }}>
              /Volumes/oil_pump_monitor_catalog/subsurface_iq/raw
            </code>
            . Indexed by Vector Search with metadata filters (basin, doc_type, well_id).
          </p>
        </div>
        <div className="right">
          <span className="chip brand">{docs.length} documents</span>
        </div>
      </div>

      <div className="row">
        {Object.entries(TYPE_LABEL).map(([k, v]) => (
          <div key={k} className="card kpi">
            <div className="label">{v}</div>
            <div className="value">{counts[k] || 0}</div>
            <div className="delta">in catalog</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{ display: "flex", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
          <select value={docType} onChange={(e) => setDocType(e.target.value)} style={{ width: "auto" }}>
            <option value="">All doc types</option>
            {Object.entries(TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select value={basin} onChange={(e) => setBasin(e.target.value)} style={{ width: "auto" }}>
            <option value="">All basins</option>
            <option>Permian</option><option>Bakken</option><option>Eagle Ford</option>
            <option>Marcellus</option><option>DJ</option>
          </select>
          <input
            placeholder="Search title, author, ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 220 }}
          />
        </div>
        <div style={{ overflow: "auto", maxHeight: 520 }}>
          <table>
            <thead>
              <tr>
                <th>Doc ID</th><th>Type</th><th>Title</th><th>Basin</th>
                <th>Well</th><th>Pages</th><th>Authored</th><th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(d => (
                <tr key={d.doc_id}>
                  <td className="mono muted">{d.doc_id}</td>
                  <td><span className={`chip ${TYPE_TONE[d.doc_type] || ""}`}>{TYPE_LABEL[d.doc_type] || d.doc_type}</span></td>
                  <td>{d.doc_title}</td>
                  <td>{d.basin || "-"}</td>
                  <td className="mono">{d.well_id || "-"}</td>
                  <td className="mono">{d.page_count}</td>
                  <td className="mono muted">{d.date_authored}</td>
                  <td><a href={d.source_path} target="_blank" rel="noreferrer">open</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
