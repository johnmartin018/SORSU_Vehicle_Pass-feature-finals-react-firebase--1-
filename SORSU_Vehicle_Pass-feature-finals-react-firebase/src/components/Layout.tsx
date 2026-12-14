import { NavLink, Outlet } from "react-router-dom";
import { useState } from "react";
import { LayoutDashboard, Car, ClipboardList, QrCode, Activity, BarChart3, Users, LogOut, Menu } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Layout() {
  const { profile, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const role = profile?.role;
  const items = role === "admin"
    ? [
        ["/admin/dashboard", "Dashboard", LayoutDashboard],
        ["/admin/users", "Users", Users],
        ["/admin/vehicles", "Vehicles", Car],
        ["/admin/applications", "Applications", ClipboardList],
        ["/admin/permits", "Permits", QrCode],
        ["/admin/access-logs", "Access Logs", Activity],
        ["/admin/reports", "Reports", BarChart3],
      ] as const
    : role === "security"
      ? [
          ["/security/dashboard", "Dashboard", LayoutDashboard],
          ["/security/scanner", "QR Scanner", QrCode],
          ["/security/access-logs", "Access Logs", Activity],
        ] as const
      : [
          ["/applicant/dashboard", "Dashboard", LayoutDashboard],
          ["/applicant/vehicles", "My Vehicles", Car],
          ["/applicant/applications", "Applications", ClipboardList],
          ["/applicant/permits", "My Permits", QrCode],
          ["/applicant/access-history", "Access History", Activity],
        ] as const;

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="side-brand">
          <div className="side-logo">SSU</div>
          <div><strong>SORSU GatePass</strong><small>Campus vehicle access</small></div>
        </div>
        <nav className="nav-list">
          {items.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`} onClick={() => setOpen(false)}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">Sorsogon State University</div>
      </aside>
      <section className="main-area">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setOpen((value) => !value)}><Menu size={20} /></button>
          <div className="top-right">
            <div className="user-chip">
              <span className="avatar">{profile?.fullName?.slice(0, 2).toUpperCase()}</span>
              <span><strong>{profile?.fullName}</strong><small>{role}</small></span>
            </div>
            <button className="btn quiet small" onClick={logout}><LogOut size={15} /> Sign out</button>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </section>
    </div>
  );
}
