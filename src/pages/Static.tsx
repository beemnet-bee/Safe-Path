import { Link } from "react-router-dom";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { IconPrivacy, IconVerification, IconCompass } from "../components/icons";

export function About() {
  useDocumentTitle("About");
  return (
    <>
      <div className="container page-title-block">
        <span className="eyebrow">About</span>
        <h1>
          A simple way to <span className="serif-em">find help</span>
        </h1>
        <p className="lede">
          SafePath Ethiopia connects women and girls with organizations providing legal assistance, healthcare, counseling, protection,
          emergency support and awareness programs. It is built for the BRUH-ENAT hackathon.
        </p>
      </div>
      <section className="section">
        <div className="container grid-3">
          <div className="card" style={{ padding: 26 }}>
            <IconCompass size={22} />
            <h3 style={{ margin: "12px 0 8px", fontSize: 17 }}>For visitors</h3>
            <p className="muted small">Browse and search without an account, read awareness articles, check events, and submit moderated opinions about organizations.</p>
          </div>
          <div className="card" style={{ padding: 26 }}>
            <IconVerification size={22} />
            <h3 style={{ margin: "12px 0 8px", fontSize: 17 }}>For organizations</h3>
            <p className="muted small">Register, submit your license for review, and once verified manage your profile, posts, announcements, events and reviews from one dashboard.</p>
          </div>
          <div className="card" style={{ padding: 26 }}>
            <IconPrivacy size={22} />
            <h3 style={{ margin: "12px 0 8px", fontSize: 17 }}>Privacy first</h3>
            <p className="muted small">Anonymous browsing by default, local-only search history, anonymous display for reviews, and private handling of license documents.</p>
          </div>
        </div>
        <div className="container" style={{ marginTop: 36 }}>
          <Link to="/register" className="btn btn-primary">
            Register your organization
          </Link>
        </div>
      </section>
    </>
  );
}

export function Privacy() {
  useDocumentTitle("Privacy & Trust");
  return (
    <>
      <div className="container page-title-block">
        <span className="eyebrow">Trust</span>
        <h1>Privacy, anonymity & moderation</h1>
      </div>
      <section className="section">
        <div className="container" style={{ maxWidth: 780 }}>
          <div className="about-section">
            <h3>What we collect (and don't)</h3>
            <p>
              Browsing, searching and reading require no account and collect no personal information. We do not create persistent user
              search profiles. Search history is stored locally on your device and you can view, remove individual entries, or clear it at
              any time from the Search page.
            </p>
          </div>
          <div className="about-section">
            <h3>Anonymous reviews</h3>
            <p>
              You can submit an opinion about an organization and choose to display it publicly as "Anonymous". Anonymity in display does
              not mean absence of accountability: every submission passes moderation, and obvious abuse is rate-limited and removed.
              Anonymity is never promised as technically absolute — moderators act on content, not identities.
            </p>
          </div>
          <div className="about-section">
            <h3>Organization documents</h3>
            <p>
              License documents uploaded during registration are private. They are reviewed only by authorized administrators, never exposed
              with public URLs, and organizations can choose to publish a redacted certificate on their profile.
            </p>
          </div>
          <div className="about-section">
            <h3>What "Verified" means</h3>
            <p>
              The Verified badge is granted only after an administrator reviews the submitted license and confirms organization details —
              never automatically at registration. User opinions are moderated and are not official verification of a license or quality.
            </p>
          </div>
          <div className="about-section">
            <h3>Emergency information</h3>
            <p>
              Emergency numbers are published with their verification source and last-checked date. Nearby police stations come from
              OpenStreetMap community data and are explicitly marked as not an official listing. Location permission is optional and
              coordinates are not stored.
            </p>
          </div>
          <div className="about-section">
            <h3>Data retention</h3>
            <p>
              Content you publish (posts, announcements, events, articles) stays until you or an administrator removes it. Removed content
              is kept out of public view immediately. We do not collect sensitive personal stories; please avoid including unnecessary
              personal details in public reviews.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

export function NotFound() {
  return (
    <div className="container section" style={{ textAlign: "center" }}>
      <div style={{ fontSize: 64, fontFamily: "var(--font-serif)", fontStyle: "italic" }}>404</div>
      <h1 style={{ margin: "10px 0 14px" }}>This page took a different path</h1>
      <p className="muted" style={{ marginBottom: 24 }}>
        The page you are looking for does not exist. Let's get you back to finding help.
      </p>
      <Link to="/" className="btn btn-primary">
        Back to home
      </Link>
    </div>
  );
}
