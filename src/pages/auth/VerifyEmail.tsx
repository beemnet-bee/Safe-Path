import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { authService } from "../../services/auth";
import { Spinner, Button } from "../../components/common/ui";

export default function VerifyEmail() {
  useDocumentTitle("Verify email");
  const [params, setParams] = useSearchParams();
  const token = params.get("token") ?? "";

  const verify = useQuery({
    queryKey: ["verify-email", token],
    queryFn: () => authService.verifyEmail(token),
    enabled: token.length > 0,
    retry: false,
  });

  return (
    <div className="auth-wrap">
      <div className="card auth-card" style={{ textAlign: "center" }}>
        <h1 style={{ fontSize: 22, marginBottom: 12 }}>Email verification</h1>
        {!token && (
          <>
            <p className="muted">No verification token found in this link.</p>
            <Button variant="ghost" onClick={() => setParams({})}>
              Close
            </Button>
          </>
        )}
        {token && verify.isLoading && <Spinner block />}
        {token && verify.isError && (
          <>
            <div className="form-banner error">{(verify.error as Error).message}</div>
            <p className="muted small">Links expire after 48 hours. Register again or contact the SafePath team.</p>
          </>
        )}
        {token && verify.data && (
          <>
            <div className="form-banner success">{verify.data.message}</div>
            <p className="muted small">Your organization registration is now complete and pending administrator verification.</p>
            <Button onClick={() => (window.location.href = "/login")}>Go to sign in</Button>
          </>
        )}
      </div>
    </div>
  );
}
