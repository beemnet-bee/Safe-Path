import { NavLink, Link, Outlet, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { TopNav, BottomNav } from "../components/navigation/TopNav";
import { Spinner } from "../components/common/ui";
import { StatusBadge } from "../components/common/ui";

const ITEMS = [
  { to: "/dashboard", label: "Overview", end: true, icon: <DashIcon d="M4 12h4l2-6 3 12 2-6h5" /> },
  { to: "/dashboard/profile", label: "My Profile", icon: <DashIcon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8a7.5 7.5 0 0 1 15 0" /> },
  { to: "/dashboard/posts", label: "Posts", icon: <DashIcon d="M5 5h14v14H5zM8 9h8M8 12.5h8M8 16h5" /> },
  { to: "/dashboard/announcements", label: "Announcements", icon: <DashIcon d="M4 10.5v3a1.5 1.5 0 0 0 1.5 1.5H7l6.5 4V5L7 9H5.5A1.5 1.5 0 0 0 4 10.5Z" /> },
  { to: "/dashboard/events", label: "Events", icon: <DashIcon d="M5 5.5h14v14H5zM5 10h14M8.5 3.5v3.5M15.5 3.5v3.5" /> },
  { to: "/dashboard/reviews", label: "Reviews", icon: <DashIcon d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.5l-5.2 2.7 1-5.9L3.5 9.2l5.9-.8Z" /> },
  { to: "/dashboard/settings", label: "Settings", icon: <DashIcon d="M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm8 3-2-.5-.7-1.7.9-1.9-1.5-1.5-1.9.9-1.7-.7L13.5 4h-3L10 6l-1.7.7-1.9-.9L4.9 7.3l.9 1.9L5.1 11l-2 .5v3l2 .5.7 1.7-.9 1.9 1.5 1.5 1.9-.9 1.7.7.5 2h3l.5-2 1.7-.7 1.9.9 1.5-1.5-.9-1.9.7-1.7 2-.5Z" /> },
];

function DashIcon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function DashFooterNav() {
  return (
    <>
      <BottomNav />
    </>
  );
}

/** Organization dashboard layout (requires an organization account). */
export function DashboardLayout() {
  const { account, loading, logout } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner block />;
  if (!account || account.role !== "org") {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const org = account.organization;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <TopNav />
      <div className="container dash-layout">
        <aside className="dash-side">
          <div className="dash-side-head">{org?.name}</div>
          <div style={{ padding: "0 16px 10px" }}>
            <StatusBadge status={org?.status ?? "pending"} />
          </div>
          {ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? "active" : "")}>
              {item.icon}
              {item.label}
            </NavLink>
          ))}
          <div className="dash-side-head">Public view</div>
          <Link to={`/organizations/${org?.slug}`}>View public profile ↗</Link>
          <button
            onClick={() => void logout()}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 11,
              padding: "11px 16px",
              borderRadius: "var(--radius-sm)",
              border: 0,
              background: "none",
              color: "var(--danger)",
              font: "inherit",
              fontWeight: 600,
              textAlign: "left",
            }}
          >
            Sign out
          </button>
        </aside>
        <main className="dash-main">
          <Outlet />
        </main>
      </div>
      <DashFooterNav />
    </div>
  );
}
