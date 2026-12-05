import { Link } from "react-router-dom";
import { useLang } from "../../contexts/LanguageContext";
import { IconLogo } from "../icons";

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand" style={{ marginBottom: 14 }}>
              <IconLogo size={30} />
              SafePath
            </Link>
            <p className="muted small" style={{ maxWidth: 300, marginTop: 10 }}>
              {t("footer_tagline")}
            </p>
          </div>
          <div>
            <h4>Explore</h4>
            <Link to="/find-help">{t("nav_find_help")}</Link>
            <Link to="/organizations">{t("nav_organizations")}</Link>
            <Link to="/updates">{t("nav_updates")}</Link>
            <Link to="/emergency">{t("nav_emergency")}</Link>
          </div>
          <div>
            <h4>Organizations</h4>
            <Link to="/register">Register your organization</Link>
            <Link to="/login">Sign in</Link>
            <Link to="/about">About SafePath</Link>
          </div>
          <div>
            <h4>Trust</h4>
            <Link to="/privacy">Privacy & anonymity</Link>
            <Link to="/emergency">{t("nav_emergency")}</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>{t("footer_note")}</span>
          <span>User opinions are moderated and are not official verification.</span>
        </div>
      </div>
    </footer>
  );
}
