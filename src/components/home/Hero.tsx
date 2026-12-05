import { Link } from "react-router-dom";
import { useLang } from "../../contexts/LanguageContext";
import { HeroArt } from "../illustrations/HeroArt";
import { IconSearch, IconCompass, IconAi } from "../icons";

export function Hero({ searchValue, onSearch }: { searchValue: string; onSearch: (v: string) => void }) {
  const { t } = useLang();
  return (
    <section className="hero">
      <div className="container hero-grid">
        <div>
          <span className="eyebrow">{t("hero_eyebrow")}</span>
          <h1>
            {t("hero_title_1")}
            <br />
            <span className="serif-em">{t("hero_title_2")}</span>
          </h1>
          <p className="hero-lede">{t("hero_lede")}</p>
          <div className="hero-ctas">
            <Link to="/find-help" className="btn btn-primary btn-lg">
              {t("hero_cta_primary")}
            </Link>
            <Link to="/organizations" className="btn btn-ghost btn-lg">
              {t("hero_cta_secondary")}
            </Link>
          </div>

          <form
            className="hero-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (searchValue.trim().length >= 2) window.location.href = `/search?q=${encodeURIComponent(searchValue.trim())}`;
            }}
          >
            <IconSearch size={19} />
            <input
              className="input"
              type="search"
              placeholder={t("hero_search_placeholder")}
              value={searchValue}
              onChange={(e) => onSearch(e.target.value)}
              aria-label={t("common_search")}
            />
          </form>
          <p className="trust-line">
            <IconCompass size={15} />
            {t("trust_line")}
          </p>
        </div>
        <HeroArt />
      </div>
    </section>
  );
}

export function AiTeaser() {
  return (
    <Link
      to="/find-help?ask=1"
      className="card card-hover"
      style={{ padding: "18px 22px", display: "flex", gap: 14, alignItems: "center" }}
    >
      <span className="fc-icon" style={{ background: "var(--soft-green)", color: "var(--accent-ink)", width: 42, height: 42, borderRadius: 12, display: "grid", placeItems: "center" }}>
        <IconAi size={22} />
      </span>
      <span>
        <strong style={{ fontFamily: "var(--font-heading)" }}>Not sure where to start?</strong>
        <span className="muted small" style={{ display: "block" }}>
          Ask SafePath AI to recommend organizations from the verified directory.
        </span>
      </span>
    </Link>
  );
}
