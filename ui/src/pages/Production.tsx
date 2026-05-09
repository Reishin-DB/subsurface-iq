import { useEffect, useMemo, useState } from "react";
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer,
} from "recharts";
import { getJSON } from "../api";

type ProdRow = {
  prod_date: string; oil_bbl: number; gas_mcf: number; water_bbl: number;
  downtime_hours: number; tubing_pressure: number; choke_size: number;
};
type Well = { well_id: string; basin: string };
type BasinSummary = { basin: string; oil_bbl: number; gas_mcf: number; water_bbl: number; wells: number; avg_downtime_hr: number };

export default function Production() {
  const [wells, setWells] = useState<Well[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [series, setSeries] = useState<ProdRow[]>([]);
  const [byBasin, setByBasin] = useState<BasinSummary[]>([]);

  useEffect(() => {
    getJSON<Well[]>("/api/wells").then(ws => {
      setWells(ws);
      if (ws[0]) setSelected(ws[0].well_id);
    });
    getJSON<BasinSummary[]>("/api/production/summary/by-basin").then(setByBasin);
  }, []);

  useEffect(() => {
    if (!selected) return;
    getJSON<ProdRow[]>(`/api/production/${selected}`).then(setSeries);
  }, [selected]);

  const stats = useMemo(() => {
    if (!series.length) return null;
    const oil = series.reduce((a, r) => a + (r.oil_bbl || 0), 0);
    const gas = series.reduce((a, r) => a + (r.gas_mcf || 0), 0);
    const water = series.reduce((a, r) => a + (r.water_bbl || 0), 0);
    const dt = series.reduce((a, r) => a + (r.downtime_hours || 0), 0);
    const wc = water / Math.max(oil + water, 1);
    return { oil, gas, water, dt, wc };
  }, [series]);

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Production</h2>
          <p className="subtitle">
            90 days of daily production with realistic Arps decline, correlated
            water cut, and downtime events.
          </p>
        </div>
        <div className="right">
          <span className="chip brand">{wells.length} wells</span>
          <span className="chip">90-day window</span>
        </div>
      </div>

      <div className="card">
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 14 }}>
          <span style={{ fontSize: 12, color: "var(--text-3)" }}>Well</span>
          <select value={selected} onChange={(e) => setSelected(e.target.value)} style={{ width: "auto" }}>
            {wells.map(w => (
              <option key={w.well_id} value={w.well_id}>{w.well_id} · {w.basin}</option>
            ))}
          </select>
        </div>

        {stats && (
          <div className="row" style={{ marginBottom: 16 }}>
            <div className="card kpi" style={{ margin: 0 }}>
              <div className="label">90d Oil</div>
              <div className="value brand">{Math.round(stats.oil).toLocaleString()}</div>
              <div className="delta">bbl</div>
            </div>
            <div className="card kpi" style={{ margin: 0 }}>
              <div className="label">90d Gas</div>
              <div className="value" style={{ color: "var(--gold)" }}>{Math.round(stats.gas).toLocaleString()}</div>
              <div className="delta">Mcf</div>
            </div>
            <div className="card kpi" style={{ margin: 0 }}>
              <div className="label">90d Water</div>
              <div className="value" style={{ color: "var(--blue)" }}>{Math.round(stats.water).toLocaleString()}</div>
              <div className="delta">bbl</div>
            </div>
            <div className="card kpi" style={{ margin: 0 }}>
              <div className="label">Avg water cut</div>
              <div className="value">{Math.round(stats.wc * 100)}%</div>
              <div className="delta">{stats.dt.toFixed(0)} hrs downtime</div>
            </div>
          </div>
        )}

        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={series} margin={{ top: 10, right: 24, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="oilG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"  stopColor="#ff7033" stopOpacity={0.7}/>
                <stop offset="100%" stopColor="#ff7033" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="gasG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"  stopColor="#fbbf24" stopOpacity={0.5}/>
                <stop offset="100%" stopColor="#fbbf24" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="wG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"  stopColor="#3b82f6" stopOpacity={0.5}/>
                <stop offset="100%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="prod_date" tick={{ fontSize: 10 }} minTickGap={24} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Area type="monotone" dataKey="oil_bbl"   stroke="#ff7033" fill="url(#oilG)" name="Oil (bbl)" />
            <Area type="monotone" dataKey="gas_mcf"   stroke="#fbbf24" fill="url(#gasG)" name="Gas (Mcf)" />
            <Area type="monotone" dataKey="water_bbl" stroke="#3b82f6" fill="url(#wG)"   name="Water (bbl)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="card">
        <h3 style={{ margin: "0 0 12px", fontSize: 14, color: "var(--text-2)" }}>Cumulative production by basin (90 days)</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={byBasin}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="basin" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="oil_bbl"   fill="#ff7033" name="Oil bbl" radius={[4,4,0,0]} />
            <Bar dataKey="gas_mcf"   fill="#fbbf24" name="Gas Mcf" radius={[4,4,0,0]} />
            <Bar dataKey="water_bbl" fill="#3b82f6" name="Water bbl" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
