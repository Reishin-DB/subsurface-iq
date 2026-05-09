import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import { getJSON } from "../api";

type Well = {
  well_id: string; basin: string; operator: string; lease: string;
  formation: string; status: string; lat: number; lon: number;
  depth_md_ft: number; lateral_length_ft: number;
  initial_oil_bbl_d: number; well_type: string;
};

const COLOR: Record<string,string> = {
  "Permian":"#ff7033","Bakken":"#fbbf24","Eagle Ford":"#22c55e",
  "Marcellus":"#3b82f6","DJ":"#a78bfa",
};

export default function Wells() {
  const [wells, setWells] = useState<Well[]>([]);
  const [filter, setFilter] = useState("");
  const [basinFilter, setBasinFilter] = useState("");

  useEffect(() => { getJSON<Well[]>("/api/wells").then(setWells); }, []);

  const filtered = useMemo(() => wells.filter(w =>
    (!filter || (
      w.well_id.toLowerCase().includes(filter.toLowerCase())
      || w.basin.toLowerCase().includes(filter.toLowerCase())
      || w.operator.toLowerCase().includes(filter.toLowerCase())
    )) &&
    (!basinFilter || w.basin === basinFilter),
  ), [wells, filter, basinFilter]);

  const stats = useMemo(() => {
    const total = wells.length;
    const producing = wells.filter(w => w.status === "Producing").length;
    const byBasin: Record<string, number> = {};
    let ipSum = 0; let ipN = 0;
    wells.forEach(w => {
      byBasin[w.basin] = (byBasin[w.basin] || 0) + 1;
      if (w.initial_oil_bbl_d) { ipSum += w.initial_oil_bbl_d; ipN++; }
    });
    const avgIP = ipN ? Math.round(ipSum / ipN) : 0;
    return { total, producing, byBasin, avgIP };
  }, [wells]);

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Wells</h2>
          <p className="subtitle">
            Synthetic wells across 5 US basins. Click a marker for details.
            Governed via Unity Catalog.
          </p>
        </div>
        <div className="right">
          <span className="chip">{stats.total} wells</span>
          <span className="chip good">{stats.producing} producing</span>
        </div>
      </div>

      <div className="row">
        <div className="card kpi">
          <div className="label">Total wells</div>
          <div className="value brand">{stats.total}</div>
          <div className="delta">{stats.producing} producing</div>
        </div>
        {Object.entries(stats.byBasin).map(([k, v]) => (
          <div key={k} className="card kpi">
            <div className="label" style={{ color: COLOR[k] }}>{k}</div>
            <div className="value">{v}</div>
            <div className="delta">wells in basin</div>
          </div>
        ))}
        <div className="card kpi">
          <div className="label">Avg IP30</div>
          <div className="value">{stats.avgIP.toLocaleString()}</div>
          <div className="delta">bbl/day</div>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <MapContainer
          center={[37.5, -98]}
          zoom={4}
          style={{ height: 380 }}
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; OSM &copy; CARTO'
            url="https://cartodb-basemaps-a.global.ssl.fastly.net/dark_all/{z}/{x}/{y}.png"
          />
          {filtered.map(w => (
            <CircleMarker
              key={w.well_id}
              center={[w.lat, w.lon]}
              radius={6}
              pathOptions={{
                color: COLOR[w.basin] || "#ff7033",
                weight: 1.5,
                fillOpacity: 0.85,
                fillColor: COLOR[w.basin] || "#ff7033",
              }}
            >
              <Tooltip direction="top">
                <strong>{w.well_id}</strong> · {w.basin}
                <br />{w.formation} ({w.well_type})
                <br />IP30 {w.initial_oil_bbl_d} bbl/d
              </Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>

      <div className="card">
        <div style={{ display: "flex", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
          <select value={basinFilter} onChange={(e) => setBasinFilter(e.target.value)} style={{ width: "auto" }}>
            <option value="">All basins</option>
            {Object.keys(stats.byBasin).map(b => <option key={b}>{b}</option>)}
          </select>
          <input
            placeholder="Filter by well, basin, operator..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{ flex: 1, minWidth: 220 }}
          />
        </div>
        <div style={{ overflow: "auto", maxHeight: 420 }}>
          <table>
            <thead>
              <tr>
                <th>Well</th><th>Basin</th><th>Operator</th><th>Formation</th>
                <th>Status</th><th>MD ft</th><th>Lateral ft</th><th>IP30 bbl/d</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(w => (
                <tr key={w.well_id}>
                  <td><strong>{w.well_id}</strong></td>
                  <td><span className="chip" style={{ borderColor: COLOR[w.basin], color: COLOR[w.basin] }}>{w.basin}</span></td>
                  <td>{w.operator}</td>
                  <td>{w.formation}</td>
                  <td><span className={`chip ${w.status === "Producing" ? "good" : w.status === "Drilling" ? "warn" : "bad"}`}>{w.status}</span></td>
                  <td className="mono">{Math.round(w.depth_md_ft).toLocaleString()}</td>
                  <td className="mono">{Math.round(w.lateral_length_ft).toLocaleString()}</td>
                  <td className="mono">{Math.round(w.initial_oil_bbl_d)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
