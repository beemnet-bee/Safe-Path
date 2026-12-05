import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { Button, Field, Input, Spinner } from "../../components/common/ui";
import { IconLogo } from "../../components/icons";

export default function OrgLogin() {
  useDocumentTitle("Organization login");
  const { login, account, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;

  if (loading) return <Spinner block />;
  // Already signed in? Send the user straight to the right place.
  if (account) {
    return <Navigate to={account.role === "admin" ? "/admin" : from ?? "/dashboard"} replace />;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const account = await login(email, password);
      toast(`Welcome back, ${account.name}`);
      if (account.role === "admin") navigate("/admin", { replace: true });
      else navigate(from ?? "/dashboard", { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <div className="auth-brand">
          <IconLogo size={40} />
          <h1 style={{ fontSize: 22 }}>Sign in</h1>
          <p className="muted small">For organizations and administrators</p>
        </div>

        <form onSubmit={submit}>
          <Field label="Official email">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </Field>
          <Field label="Password">
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          </Field>
          {error && <div className="form-banner error">{error}</div>}
          <Button type="submit" style={{ width: "100%" }} disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <hr className="divider" />
        <p className="muted small" style={{ textAlign: "center" }}>
          New organization? <Link to="/register" className="link-quiet">Register here</Link>
        </p>
        <p className="muted small" style={{ textAlign: "center", marginTop: 10 }}>
          Visitors don't need accounts — <Link to="/" className="link-quiet">keep browsing</Link>.
        </p>
      </div>
    </div>
  );
}
