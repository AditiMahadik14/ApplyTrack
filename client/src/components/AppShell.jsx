import {
  ArrowUpRight,
  Briefcase,
  LayoutDashboard,
  Sparkles
} from "lucide-react";
import { NavLink } from "react-router-dom";

const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/applications", label: "Applications", icon: Briefcase }
];

export default function AppShell({ children, toast, onDismissToast }) {
  return (
    <div className="app-shell min-h-screen">
      <aside className="sidebar">
        <NavLink className="brand" to="/" aria-label="ApplyTrack home">
          <span className="brand-mark">
            <Sparkles size={20} strokeWidth={2.2} />
          </span>
          <span>
            <strong>applytrack</strong>
            <small>CAREER WORKSPACE</small>
          </span>
        </NavLink>

        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={label}
              to={to}
              end={end}
              className={({ isActive }) =>
                `side-link${isActive ? " side-link-active" : ""}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
              {label === "Applications" && (
                <ArrowUpRight className="side-link-trailing" size={15} />
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-tip-icon">
            <Sparkles size={16} />
          </div>
          <p>Small steps add up.</p>
          <span>Keep your momentum going.</span>
        </div>
        <div className="sidebar-profile">
          <div className="profile-avatar">Y</div>
          <div>
            <strong>Your workspace</strong>
            <span>Personal account</span>
          </div>
          <span className="online-dot" aria-label="Local workspace" />
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>ApplyTrack</strong>
          </div>
          <div className="topbar-right">
            <span className="private-pill">
              <span className="private-dot" />
              Private workspace
            </span>
            <div className="topbar-avatar" aria-hidden="true">Y</div>
          </div>
        </header>

        <main className="main-content w-full">{children}</main>
        <footer className="app-footer">
          <span>ApplyTrack</span>
          <span>Built for your next opportunity</span>
        </footer>
      </div>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span className="toast-check">✓</span>
          <span>{toast}</span>
          <button type="button" className="toast-close" onClick={onDismissToast} aria-label="Dismiss notification">
            ×
          </button>
        </div>
      )}
    </div>
  );
}
