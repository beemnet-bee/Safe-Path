import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useTheme } from "../../contexts/ThemeContext";
import { useLang } from "../../contexts/LanguageContext";
import { useAuth } from "../../contexts/AuthContext";
import { IconLogo, IconEmergency } from "../icons";
import { Button } from "../common/ui";

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button className="theme-toggle" onClick={toggle} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`} title="Theme">
      {theme === "light" ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        </svg>
      ) : (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8" />
        </svg>
      )}
    </button>
  );
}

export function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="lang-switch" role="group" aria-label="Language">
      <button className={lang === "en" ? "active" : ""} onClick={() => setLang("en")}>
        EN
      </button>
      <button className={lang === "am" ? "active" : ""} onClick={() => setLang("am")}>
        አማ
      </button>
    </div>
  );
}

const NAV_ITEMS = [
  { to: "/", key: "nav_home" as const },
  { to: "/find-help", key: "nav_find_help" as const },
  { to: "/organizations", key: "nav_organizations" as const },
  { to: "/updates", key: "nav_updates" as const },
  { to: "/emergency", key: "nav_emergency" as const },
];

export function TopNav() {
  const { t } = useLang();
  const { account, logout } = useAuth();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="topnav" style={scrolled ? { boxShadow: "var(--shadow-sm)" } : undefined}>
      <div className="container topnav-inner">
        {/* Mobile header — keeps sign in / dashboard / admin reachable on phones */}
        <div className="mobile-header">
          <Link to="/" className="brand" aria-label="SafePath Ethiopia home">
            <IconLogo size={28} />
            <span className="brand-text">SafePath</span>
          </Link>
          <div className="mobile-actions">
            {account ? (
              account.role === "admin" ? (
                <Link to="/admin" className="btn btn-soft btn-sm">
                  Admin
                </Link>
              ) : (
                <Link to="/dashboard" className="btn btn-soft btn-sm">
                  Dashboard
                </Link>
              )
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">
                Sign in
              </Link>
            )}
            <LangSwitch />
            <ThemeToggle />
          </div>
        </div>

        {/* Desktop */}
        <Link to="/" className="brand desktop-only" aria-label="SafePath Ethiopia home">
          <IconLogo size={30} />
          SafePath
        </Link>
        <nav className="nav-links desktop-only" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive || (item.to !== "/" && location.pathname.startsWith(item.to)) ? "nav-link active" : "nav-link")}
              end={item.to === "/"}
            >
              {t(item.key)}
            </NavLink>
          ))}
        </nav>
        <div className="nav-actions desktop-only">
          <LangSwitch />
          <ThemeToggle />
          {account ? (
            account.role === "admin" ? (
              <Link to="/admin">
                <Button size="sm" variant="soft">
                  Admin
                </Button>
              </Link>
            ) : (
              <Link to="/dashboard">
                <Button size="sm" variant="soft">
                  My dashboard
                </Button>
              </Link>
            )
          ) : (
            <Link to="/login">
              <Button size="sm" variant="ghost">
                {t("nav_org_login")}
              </Button>
            </Link>
          )}
          <Link to="/emergency" aria-label="Emergency" className="theme-toggle" style={{ background: "var(--danger)", color: "#fff", borderColor: "transparent" }}>
            <IconEmergency size={17} />
          </Link>
        </div>
      </div>
    </header>
  );
}

const BOTTOM_ITEMS = NAV_ITEMS;
const BOTTOM_SHORT: Record<string, string> = {
  "/": "Home",
  "/find-help": "Find Help",
  "/organizations": "Orgs",
  "/updates": "Updates",
  "/emergency": "Emergency",
};

export function BottomNav() {
  const location = useLocation();
  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      {BOTTOM_ITEMS.map((item) => {
        const active = item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to);
        return (
          <Link key={item.to} to={item.to} className={active ? "bottom-nav-item active" : "bottom-nav-item"}>
            {BOTTOM_ICONS[item.to]}
            {BOTTOM_SHORT[item.to]}
          </Link>
        );
      })}
    </nav>
  );
}

const BOTTOM_ICONS: Record<string, React.ReactNode> = {
  "/": (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <path d="M4 11 12 4l8 7v8.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5Z" />
    </svg>
  ),
  "/find-help": (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  ),
  "/organizations": (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <path d="M4 21V5.5L12 3l8 2.5V21" />
      <path d="M4 21h16M9.5 9h.01M14.5 9h.01M9.5 14h.01M14.5 14h.01" strokeWidth={2.4} />
    </svg>
  ),
  "/updates": (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <path d="M4 10.5v3a1.5 1.5 0 0 0 1.5 1.5H7l6.5 4V5L7 9H5.5A1.5 1.5 0 0 0 4 10.5Z" />
      <path d="M16.5 9.5a3.5 3.5 0 0 1 0 5" />
    </svg>
  ),
  "/emergency": (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <path d="M12 3v2M4.9 6.4l1.4 1.4M19.1 6.4l-1.4 1.4" />
      <path d="M6.5 15a5.5 5.5 0 0 1 11 0v1.5h-11Z" />
      <path d="M4 19.5h16" />
    </svg>
  ),
};
