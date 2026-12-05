import { useState } from "react";
import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { adminService, type AdminOrgRow } from "../../services/admin";
import { emergencyService, type EmergencyContactInfo } from "../../services/emergency";
import { Button, EmptyState, Field, Input, Select, Spinner, StatusBadge } from "../../components/common/ui";
import { ConfirmDialog, Modal } from "../../components/common/overlay";
import { uploadService } from "../../services/uploads";
import { bytesLabel, formatDate } from "../../utils/format";

/* ─────────────────────────── layout ─────────────────────────── */

const ITEMS = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/verifications", label: "Verifications" },
  { to: "/admin/moderation", label: "Moderation" },
  { to: "/admin/emergency", label: "Emergency data" },
];

export function AdminLayout() {
  const { account, loading, logout } = useAuth();
  const navigate = useNavigate();

  if (loading) return <Spinner block />;
  if (!account || account.role !== "admin") return <Navigate to="/login" replace />;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header className="topnav admin-header">
        <div className="container topnav-inner">
          <span className="brand">SafePath Administration</span>
          <nav className="admin-nav" aria-label="Admin">
            {ITEMS.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
                {i.label}
              </NavLink>
            ))}
          </nav>
          <div className="nav-actions">
            <Button size="sm" variant="ghost" onClick={() => void logout().then(() => navigate("/"))}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="container" style={{ padding: "36px 24px 64px", flex: 1 }}>
        <Outlet />
      </main>
    </div>
  );
}

/* ─────────────────────────── overview ─────────────────────────── */

export function AdminOverview() {
  useDocumentTitle("Admin overview");
  const q = useQuery({ queryKey: ["admin-overview"], queryFn: () => adminService.overview() });
  const d = q.data;
  return (
    <>
      <h1 style={{ fontSize: 26 }}>Platform overview</h1>
      <p className="dash-sub">Facts only — administrators never see private visitor activity beyond what moderation requires.</p>
      {q.isLoading && <Spinner block />}
      {d && (
        <>
          <div className="stat-grid-8">
            {Object.entries(d.totals).map(([k, v]) => (
              <div key={k} className="stat-box">
                <b>{v}</b>
                <span>{k.replace(/([A-Z])/g, " $1").toLowerCase()}</span>
              </div>
            ))}
          </div>
          <div className="card info-card" style={{ marginTop: 24, maxWidth: 480 }}>
            <h3>Organizations by status</h3>
            {d.organizationsByStatus.map((s) => (
              <div key={s.status} className="info-row" style={{ justifyContent: "space-between" }}>
                <StatusBadge status={s.status} />
                <span>{s.n}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

/* ─────────────────────────── verifications ─────────────────────────── */

export function AdminVerifications() {
  useDocumentTitle("Verifications");
  const { toast } = useToast();
  const qc = useQueryClient();
  const [status, setStatus] = useState("");
  const [inspect, setInspect] = useState<AdminOrgRow | null>(null);
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState<{ org: AdminOrgRow; action: "approved" | "rejected" | "under_review" | "reverification_requested" } | null>(null);

  const q = useQuery({ queryKey: ["admin-orgs", status], queryFn: () => adminService.organizations(status || undefined) });

  const decide = useMutation({
    mutationFn: () => adminService.decide(confirm!.org.id, confirm!.action, note),
    onSuccess: () => {
      toast(confirm!.action.replace(/_/g, " ") + " — done");
      setConfirm(null);
      setNote("");
      setInspect(null);
      qc.invalidateQueries({ queryKey: ["admin-orgs"] });
      qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const licenseUrl = inspect?.license?.uploadId ? uploadService.url(inspect.license.uploadId) : null;

  return (
    <>
      <h1 style={{ fontSize: 26 }}>Organization verifications</h1>
      <p className="dash-sub">Review submitted licenses and details. A Verified badge is granted only here — never automatically.</p>

      <div className="filter-bar">
        <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status" style={{ maxWidth: 220 }}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="under_review">Under review</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="needs_reverification">Needs re-verification</option>
        </Select>
      </div>

      {q.isLoading && <Spinner block />}
      {(q.data?.organizations.length ?? 0) === 0 && !q.isLoading && <EmptyState title="No applications in this view" />}
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr><th>Organization</th><th>Location</th><th>License</th><th>Status</th><th>Registered</th><th></th></tr>
          </thead>
          <tbody>
            {(q.data?.organizations ?? []).map((o) => (
              <tr key={o.id}>
                <td>
                  <b>{o.name}</b>
                  <div className="muted small">{o.email}</div>
                </td>
                <td className="muted">{o.city}, {o.region}</td>
                <td>
                  {o.license ? (
                    <>
                      <span className="code-visual">{o.license.referenceCode}</span>
                      <div className="muted small">{o.license.fileName}</div>
                    </>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td><StatusBadge status={o.status} /></td>
                <td className="muted">{formatDate(o.createdAt)}</td>
                <td style={{ textAlign: "right" }}>
                  <Button size="sm" variant="soft" onClick={() => setInspect(o)}>Review</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={inspect !== null}
        onClose={() => setInspect(null)}
        title={inspect?.name ?? ""}
        footer={
          <>
            <Button variant="ghost" onClick={() => setInspect(null)}>Close</Button>
            <Button variant="soft" onClick={() => setConfirm({ org: inspect!, action: "under_review" })}>Mark under review</Button>
            <Button variant="danger" onClick={() => setConfirm({ org: inspect!, action: "rejected" })}>Reject</Button>
            <Button onClick={() => setConfirm({ org: inspect!, action: "approved" })}>Approve & verify</Button>
          </>
        }
      >
        {inspect && (
          <>
            <div className="info-row"><span className="info-val">Type / category</span><span>{inspect.orgType} · {inspect.categorySlug}</span></div>
            <div className="info-row"><span className="info-val">Location</span><span>{inspect.city}, {inspect.region}</span></div>
            <div className="info-row"><span className="info-val">Phone</span><span>{inspect.phone ?? "—"}</span></div>
            <div className="info-row"><span className="info-val">Website</span><span>{inspect.website ?? "—"}</span></div>
            <p className="muted" style={{ margin: "12px 0", whiteSpace: "pre-line", fontSize: 14 }}>{inspect.description}</p>
            {inspect.license && (
              <div className="card" style={{ padding: 14, background: "var(--soft-green)", border: 0 }}>
                <b style={{ fontFamily: "var(--font-heading)" }}>License: {inspect.license.referenceCode}</b>
                <div className="muted small">
                  {inspect.license.fileName} {inspect.license.sizeBytes ? `· ${bytesLabel(inspect.license.sizeBytes)}` : ""} · status <StatusBadge status={inspect.license.status} />
                </div>
                {licenseUrl && (
                  <a href={licenseUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm" style={{ marginTop: 10 }}>
                    Inspect submitted license ↗
                  </a>
                )}
              </div>
            )}
            <Field label="Internal verification note (required for approval display:public to publish a redacted certificate)">
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Confirmed against registry. display:public" />
            </Field>
          </>
        )}
      </Modal>

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={
          confirm?.action === "approved"
            ? "Approve and verify?"
            : confirm?.action === "rejected"
              ? "Reject this application?"
              : "Update status?"
        }
        body={
          confirm
            ? `${confirm.org.name} → ${confirm.action.replace(/_/g, " ")}. ${
                confirm.action === "rejected" ? "The organization will see the rejection reason." : ""
              }`
            : ""
        }
        confirmLabel="Confirm"
        danger={confirm?.action === "rejected"}
        busy={decide.isPending}
        onConfirm={() => decide.mutate()}
      />
    </>
  );
}

/* ─────────────────────────── moderation ─────────────────────────── */

export function AdminModeration() {
  useDocumentTitle("Moderation");
  const { toast } = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-moderation"], queryFn: () => adminService.moderationQueue() });
  const [confirm, setConfirm] = useState<{ type: string; id: string; title: string; action: "hide" | "restore" | "remove" } | null>(null);

  const moderate = useMutation({
    mutationFn: () => adminService.moderate({ contentType: confirm!.type, contentId: confirm!.id, action: confirm!.action }),
    onSuccess: () => {
      toast("Content updated");
      setConfirm(null);
      qc.invalidateQueries({ queryKey: ["admin-moderation"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const resolveReport = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "resolved" | "dismissed" }) => adminService.resolveReport(id, status),
    onSuccess: () => {
      toast("Report updated");
      qc.invalidateQueries({ queryKey: ["admin-moderation"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const d = q.data;

  return (
    <>
      <h1 style={{ fontSize: 26 }}>Content moderation</h1>
      <p className="dash-sub">Hide, restore or remove content. Organizations cannot delete legitimate negative reviews themselves.</p>
      {q.isLoading && <Spinner block />}

      {d && (
        <>
          <h2 style={{ fontSize: 19, margin: "22px 0 12px" }}>Reports ({d.reports.filter((r) => r.status === "open").length} open)</h2>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Content</th><th>Reason</th><th>Details</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {d.reports.map((r) => (
                  <tr key={r.id}>
                    <td><span className="badge">{r.contentType}</span> <span className="muted small">{r.contentId.slice(0, 8)}…</span></td>
                    <td>{r.reason}</td>
                    <td className="muted small">{r.details ?? "—"}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td style={{ textAlign: "right" }}>
                      {r.status === "open" && (
                        <>
                          <Button size="sm" variant="soft" onClick={() => resolveReport.mutate({ id: r.id, status: "resolved" })}>Resolve</Button>{" "}
                          <Button size="sm" variant="ghost" onClick={() => resolveReport.mutate({ id: r.id, status: "dismissed" })}>Dismiss</Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {d.reports.length === 0 && <tr><td colSpan={5} className="muted">No reports.</td></tr>}
              </tbody>
            </table>
          </div>

          <h2 style={{ fontSize: 19, margin: "26px 0 12px" }}>Reviews</h2>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Organization</th><th>Opinion</th><th>Rating</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {d.reviews.map((r) => (
                  <tr key={r.id}>
                    <td className="muted">{r.orgName ?? "—"}</td>
                    <td style={{ maxWidth: 320 }}>{r.content.slice(0, 120)}…</td>
                    <td>{r.rating}/5</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <Button size="sm" variant="soft" onClick={() => setConfirm({ type: "review", id: r.id, title: r.content.slice(0, 40), action: r.status === "published" ? "hide" : "restore" })}>
                        {r.status === "published" ? "Unpublish" : "Publish"}
                      </Button>{" "}
                      <Button size="sm" variant="danger" onClick={() => setConfirm({ type: "review", id: r.id, title: r.content.slice(0, 40), action: "remove" })}>
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {[
            ["Posts", d.posts, "post"],
            ["Announcements", d.announcements, "announcement"],
            ["Events", d.events, "event"],
            ["Articles", d.articles, "article"],
          ].map(([label, rows, type]) => (
            <div key={String(label)}>
              <h2 style={{ fontSize: 19, margin: "26px 0 12px" }}>{String(label)}</h2>
              <div className="table-wrap">
                <table className="data">
                  <thead><tr><th>Title</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {(rows as { id: string; title: string; status: string }[]).map((row) => (
                      <tr key={row.id}>
                        <td>{row.title}</td>
                        <td><StatusBadge status={row.status} /></td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <Button size="sm" variant="soft" onClick={() => setConfirm({ type: String(type), id: row.id, title: row.title, action: row.status === "published" ? "hide" : "restore" })}>
                            {row.status === "published" ? "Hide" : "Restore"}
                          </Button>{" "}
                          <Button size="sm" variant="danger" onClick={() => setConfirm({ type: String(type), id: row.id, title: row.title, action: "remove" })}>
                            Remove
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          <h2 style={{ fontSize: 19, margin: "26px 0 12px" }}>Moderation log</h2>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Action</th><th>Content</th><th>Reason</th><th>Date</th></tr></thead>
              <tbody>
                {d.moderationLog.map((m) => (
                  <tr key={m.id}>
                    <td><StatusBadge status={m.action === "removed" ? "removed" : m.action === "hidden" ? "hidden" : "published"} label={m.action} /></td>
                    <td className="muted">{m.contentType}</td>
                    <td className="muted small">{m.reason ?? "—"}</td>
                    <td className="muted">{formatDate(m.createdAt)}</td>
                  </tr>
                ))}
                {d.moderationLog.length === 0 && <tr><td colSpan={4} className="muted">No actions yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={`${confirm?.action} this content?`}
        body={`"${confirm?.title}" will be ${confirm?.action === "hide" ? "hidden from public view" : confirm?.action === "restore" ? "restored" : "removed"}.`}
        confirmLabel="Confirm"
        danger={confirm?.action !== "restore"}
        busy={moderate.isPending}
        onConfirm={() => moderate.mutate()}
      />
    </>
  );
}

/* ─────────────────────────── emergency data ─────────────────────────── */

export function AdminEmergencyPage() {
  useDocumentTitle("Emergency data");
  const { toast } = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-emergency"], queryFn: () => adminService.emergencyContacts() });
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ serviceName: "", number: "", areaServed: "", availability: "", sourceUrl: "" });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const add = useMutation({
    mutationFn: () => adminService.addEmergencyContact({ ...form, isVerified: true }),
    onSuccess: () => {
      toast("Contact added — mark verified only with a real source");
      setAddOpen(false);
      setForm({ serviceName: "", number: "", areaServed: "", availability: "", sourceUrl: "" });
      qc.invalidateQueries({ queryKey: ["admin-emergency"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const recheck = useMutation({
    mutationFn: (c: EmergencyContactInfo) => adminService.updateEmergencyContact({ id: c.id, isVerified: c.isVerified, sourceUrl: c.sourceUrl }),
    onSuccess: () => {
      toast("Marked as re-checked (last checked date updated)");
      qc.invalidateQueries({ queryKey: ["admin-emergency"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  return (
    <>
      <h1 style={{ fontSize: 26 }}>Emergency information</h1>
      <p className="dash-sub">
        Every number must cite an authoritative source and a last-checked date. Never publish unverified numbers — visitors rely on them.
      </p>
      <Button onClick={() => setAddOpen(true)} style={{ marginBottom: 20 }}>Add contact</Button>

      {q.isLoading && <Spinner block />}
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Service</th><th>Number</th><th>Area</th><th>Verified</th><th>Last checked</th><th></th></tr></thead>
          <tbody>
            {(q.data?.contacts ?? []).map((c) => (
              <tr key={c.id}>
                <td><b>{c.serviceName}</b><div className="muted small"><a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="link-quiet">source ↗</a></div></td>
                <td><b style={{ color: "var(--danger)" }}>{c.number}</b></td>
                <td className="muted">{c.areaServed}</td>
                <td><StatusBadge status={c.isVerified ? "verified" : "pending"} label={c.isVerified ? "Verified" : "Unverified"} /></td>
                <td className="muted">{formatDate(c.lastCheckedAt)}</td>
                <td style={{ textAlign: "right" }}>
                  <Button size="sm" variant="soft" onClick={() => recheck.mutate(c)}>Re-check</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add emergency contact"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={() => add.mutate()} disabled={add.isPending}>Add</Button>
          </>
        }
      >
        <Field label="Service name"><Input value={form.serviceName} onChange={(e) => set("serviceName", e.target.value)} /></Field>
        <Field label="Number"><Input value={form.number} onChange={(e) => set("number", e.target.value)} /></Field>
        <Field label="Area served"><Input value={form.areaServed} onChange={(e) => set("areaServed", e.target.value)} /></Field>
        <Field label="Availability"><Input value={form.availability} onChange={(e) => set("availability", e.target.value)} placeholder="e.g. 24/7" /></Field>
        <Field label="Verification source URL" hint="Link to an authoritative source confirming this number.">
          <Input value={form.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} placeholder="https://…" />
        </Field>
      </Modal>
    </>
  );
}
