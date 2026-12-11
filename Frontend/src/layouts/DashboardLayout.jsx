import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity, Bell, CalendarDays, ChevronDown, Droplet, HeartHandshake,
  LayoutDashboard, LogOut, Menu, Search, Settings, ShieldCheck, X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/donors", label: "Find donors", icon: Search },
  { to: "/requests", label: "Blood requests", icon: HeartHandshake },
  { to: "/donations", label: "My donations", icon: Droplet },
  { to: "/camps", label: "Donation camps", icon: CalendarDays },
];

export default function DashboardLayout() {
  const { user, logout, socket, socketConnected } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api.get("/notifications")
      .then(({ data }) => setUnread(data.unreadCount))
      .catch((error) => console.error("Could not load notification count:", error));
    if (!socket) return undefined;
    const refreshUnread = () => {
      api.get("/notifications")
        .then(({ data }) => setUnread(data.unreadCount))
        .catch((error) => console.error("Could not refresh notification count:", error));
    };
    socket.on("receiveEmergencyNotification", refreshUnread);
    socket.on("requestAccepted", refreshUnread);
    return () => {
      socket.off("receiveEmergencyNotification", refreshUnread);
      socket.off("requestAccepted", refreshUnread);
    };
  }, [location.pathname, socket]);

  const currentLabel = links.find((link) => link.to === location.pathname)?.label
    || (location.pathname === "/profile" ? "My profile" : location.pathname === "/admin" ? "Administration" : "Notifications");

  const signOut = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark"><Droplet size={23} fill="currentColor" /></span>
          <span>life<span className="brand-light">link</span><small>CARE THAT CONNECTS</small></span>
          <button className="icon-button mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <div className="sidebar-caption">YOUR WORKSPACE</div>
        <nav className="side-nav">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
          <NavLink to="/notifications" onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            <Bell size={18} strokeWidth={1.8} /><span>Notifications</span>{unread > 0 && <span className="nav-count">{unread > 9 ? "9+" : unread}</span>}
          </NavLink>
        </nav>
        {user.role === "admin" && (
          <>
            <div className="sidebar-caption sidebar-caption-spaced">MANAGEMENT</div>
            <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              <ShieldCheck size={18} strokeWidth={1.8} /><span>Administration</span>
            </NavLink>
          </>
        )}
        <div className="sidebar-bottom">
          <div className="sidebar-heart"><span><HeartHandshake size={18} /></span><strong>Small act.<br />Life-changing impact.</strong></div>
          <NavLink to="/profile" className="nav-link profile-nav" onClick={() => setMobileOpen(false)}><Settings size={18} /><span>Account settings</span></NavLink>
          <button className="nav-link signout" onClick={signOut}><LogOut size={18} /><span>Sign out</span></button>
        </div>
      </aside>
      <main className="main-shell">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="crumb"><span>LifeLink</span><span className="crumb-divider">/</span><strong>{currentLabel}</strong></div>
          <div className="topbar-right">
            <span className={`connection-status ${socketConnected ? "is-connected" : "is-disconnected"}`}><i />{socketConnected ? "Connected" : "Disconnected"}</span>
            <NavLink to="/notifications" className="topbar-bell" aria-label="Notifications"><Bell size={19} />{unread > 0 && <i />}</NavLink>
            <NavLink to="/profile" className="user-chip">
              <span className="avatar">{user.name?.charAt(0)?.toUpperCase() || "U"}</span>
              <span className="user-chip-text"><strong>{user.name}</strong><small>{user.role}</small></span>
              <ChevronDown size={15} />
            </NavLink>
          </div>
        </header>
        <div className="page-content"><Outlet /></div>
        <footer className="app-footer"><span><Activity size={14} /> Together, we make every drop count.</span><span>LifeLink · Community blood donation</span></footer>
      </main>
    </div>
  );
}
