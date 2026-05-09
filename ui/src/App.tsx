import { NavLink, Route, Routes, Navigate } from "react-router-dom";
import Chat from "./pages/Chat";
import Wells from "./pages/Wells";
import Production from "./pages/Production";
import Documents from "./pages/Documents";
import Governance from "./pages/Governance";
import Architecture from "./pages/Architecture";
import Logo from "./components/Logo";
import { ChatIcon, WellIcon, ProdIcon, DocIcon, GovIcon, ArchIcon } from "./components/Icons";

export default function App() {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo"><Logo /></div>
          <div>
            <div className="name">Subsurface <span>IQ</span></div>
            <div className="tag">Upstream copilot</div>
          </div>
        </div>

        <div className="nav-section">Workspace</div>
        <NavLink to="/chat" className={({isActive}) => isActive ? "active" : ""}>
          <ChatIcon /> Chat
        </NavLink>

        <div className="nav-section">Data</div>
        <NavLink to="/wells" className={({isActive}) => isActive ? "active" : ""}>
          <WellIcon /> Wells
        </NavLink>
        <NavLink to="/production" className={({isActive}) => isActive ? "active" : ""}>
          <ProdIcon /> Production
        </NavLink>
        <NavLink to="/docs" className={({isActive}) => isActive ? "active" : ""}>
          <DocIcon /> Documents
        </NavLink>

        <div className="nav-section">Platform</div>
        <NavLink to="/governance" className={({isActive}) => isActive ? "active" : ""}>
          <GovIcon /> Governance
        </NavLink>
        <NavLink to="/architecture" className={({isActive}) => isActive ? "active" : ""}>
          <ArchIcon /> Architecture
        </NavLink>

        <div className="meta">
          <div><span className="pulse"></span><strong>Live</strong> on Databricks</div>
          <div>Schema: <span style={{color:"var(--brand)"}}>subsurface_iq</span></div>
          <div>Catalog: oil_pump_monitor_catalog</div>
        </div>
      </aside>
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/chat" replace />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/wells" element={<Wells />} />
          <Route path="/production" element={<Production />} />
          <Route path="/docs" element={<Documents />} />
          <Route path="/governance" element={<Governance />} />
          <Route path="/architecture" element={<Architecture />} />
        </Routes>
      </main>
    </div>
  );
}
