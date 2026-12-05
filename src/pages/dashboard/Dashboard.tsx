import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { orgService, type OrgProfile } from "../../services/orgs";
import { contentService, type PostItem, type AnnouncementItem, type EventItem, type ArticleItem } from "../../services/content";
import { reviewService, type ReviewItem } from "../../services/reviews";
import { uploadService } from "../../services/uploads";
import { Button, EmptyState, Field, Input, Select, Spinner, StatusBadge, Textarea } from "../../components/common/ui";
import { ConfirmDialog, Modal } from "../../components/common/overlay";
import { RatingStars } from "../../components/common/rating";
import { POST_CATEGORIES } from "../../utils/constants";
import { formatDate } from "../../utils/format";

/* ─────────────────────────── Overview ─────────────────────────── */

export function OrgHome() {
  useDocumentTitle("Dashboard");
  const { account } = useAuth();
  const org = account?.organization;
  const q = useQuery({ queryKey: ["org-mine"], queryFn: () => orgService.mine() });
  const o: OrgProfile | undefined = q.data?.organization;

  const fields: (keyof OrgProfile | null)[] = [
    "description", "history", "mission", "vision", "objectives", "activities", "targetCommunities", "areasOfOperation", "leadership",
  ];
  const filled = o ? fields.filter((f) => (o[f as keyof OrgProfile] as string | null)?.toString().trim()).length : 0;
  const completion = Math.round((filled / fields.length) * 100);

  return (
    <>
      <h1>Welcome, {account?.name}</h1>
      <p className="dash-sub">Manage {org?.name} — status: <StatusBadge status={org?.status ?? "pending"} /></p>

      {org?.status === "rejected" && org.rejectionReason && (
        <div className="form-banner error">Your application was rejected: {org.rejectionReason} You can update your details and contact the SafePath team for re-verification.</div>
      )}
      {org?.status === "pending" && (
        <div className="form-banner info">Your organization is pending verification. You can already prepare your profile — it becomes public once an administrator approves verification.</div>
      )}

      <div className="grid-2">
        <div className="card info-card">
          <h3>Profile completion</h3>
          <div className="progress-ring">
            <div className="progress-bar">
              <div style={{ width: `${completion}%` }} />
            </div>
            <b style={{ fontFamily: "var(--font-heading)" }}>{completion}%</b>
          </div>
          <p className="muted small" style={{ marginTop: 10 }}>
            A complete profile builds trust. Fill in About sections, services and contact details under <Link to="/dashboard/profile" className="link-quiet">My Profile</Link>.
          </p>
        </div>
        <div className="card info-card">
          <h3>Verification</h3>
          <p className="muted small">
            {o?.license ? (
              <>
                License reference <span className="code-visual">{o.license.referenceCode}</span>
                {o.license.verifiedAt && <> · verified {formatDate(o.license.verifiedAt)}</>}
              </>
            ) : (
              "No license record yet."
            )}
          </p>
        </div>
      </div>

      <div className="stat-grid-6" style={{ marginTop: 24 }}>
        <div className="stat-box"><b>{o?.stats.publishedPosts ?? 0}</b><span>Posts</span></div>
        <div className="stat-box"><b>{o?.stats.announcements ?? 0}</b><span>Announcements</span></div>
        <div className="stat-box"><b>{o?.stats.upcomingEvents ?? 0}</b><span>Upcoming events</span></div>
        <div className="stat-box"><b>{o?.stats.completedEvents ?? 0}</b><span>Completed</span></div>
        <div className="stat-box"><b>{o?.stats.articles ?? 0}</b><span>Articles</span></div>
        <div className="stat-box"><b>{o?.stats.reviewResponses ?? 0}</b><span>Review replies</span></div>
      </div>
    </>
  );
}

/* ─────────────────────────── My Profile ─────────────────────────── */

export function MyProfile() {
  useDocumentTitle("My Profile");
  const { toast } = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["org-mine"], queryFn: () => orgService.mine() });
  const [form, setForm] = useState<Record<string, string>>({});
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => orgService.categories() });

  const o = q.data?.organization;
  const val = (k: string) => form[k] ?? (o as unknown as Record<string, string>)?.[k] ?? "";
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = useMutation({
    mutationFn: () =>
      orgService.updateMine({
        description: val("description"),
        address: val("address"),
        phone: val("phone"),
        website: val("website"),
        history: val("history"),
        mission: val("mission"),
        vision: val("vision"),
        objectives: val("objectives"),
        activities: val("activities"),
        targetCommunities: val("targetCommunities"),
        areasOfOperation: val("areasOfOperation"),
        leadership: val("leadership"),
        serviceIds: serviceIds.length ? serviceIds : undefined,
      }),
    onSuccess: () => {
      toast("Profile saved");
      qc.invalidateQueries({ queryKey: ["org-mine"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  if (q.isLoading) return <Spinner block />;
  if (!o) return <EmptyState title="Profile unavailable" />;

  const textFields: [string, string][] = [
    ["history", "Background & history"],
    ["mission", "Mission"],
    ["vision", "Vision"],
    ["objectives", "Objectives"],
    ["activities", "Activities"],
    ["targetCommunities", "Target communities"],
    ["areasOfOperation", "Areas of operation"],
    ["leadership", "Leadership (public)"],
  ];

  return (
    <>
      <h1>My Profile</h1>
      <p className="dash-sub">Everything here becomes public on your organization profile once verified.</p>

      <div className="card info-card" style={{ marginBottom: 24 }}>
        <h3>Contact details</h3>
        <div className="grid-2">
          <Field label="Phone"><Input value={val("phone")} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="Website"><Input value={val("website")} onChange={(e) => set("website", e.target.value)} /></Field>
        </div>
        <Field label="Address"><Input value={val("address")} onChange={(e) => set("address", e.target.value)} /></Field>
        <Field label="Short description"><Textarea value={val("description")} onChange={(e) => set("description", e.target.value)} /></Field>
      </div>

      <div className="card info-card" style={{ marginBottom: 24 }}>
        <h3>About sections</h3>
        {textFields.map(([k, label]) => (
          <Field key={k} label={label}>
            <Textarea value={val(k)} onChange={(e) => set(k, e.target.value)} />
          </Field>
        ))}
      </div>

      <div className="card info-card" style={{ marginBottom: 24 }}>
        <h3>Services</h3>
        <div className="chip-row">
          {(cats.data?.services ?? []).map((s) => {
            const active = serviceIds.length
              ? serviceIds.includes(s.id)
              : o.services.some((os) => os.slug === s.slug);
            return (
              <button
                key={s.id}
                type="button"
                className={active ? "chip active" : "chip"}
                onClick={() =>
                  setServiceIds((prev) => {
                    const base = prev.length ? [...prev] : (cats.data?.services ?? []).filter((x) => o.services.some((os) => os.slug === x.slug)).map((x) => x.id);
                    return base.includes(s.id) ? base.filter((i) => i !== s.id) : [...base, s.id];
                  })
                }
              >
                {s.name}
              </button>
            );
          })}
        </div>
      </div>

      <Button onClick={() => save.mutate()} disabled={save.isPending}>
        {save.isPending ? "Saving…" : "Save profile"}
      </Button>
    </>
  );
}

/* ─────────────────────────── Posts ─────────────────────────── */

export function ManagePosts() {
  useDocumentTitle("Posts");
  const { toast } = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["org-posts-manage"], queryFn: () => contentService.myPosts() });
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<PostItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<PostItem | null>(null);

  const [form, setForm] = useState({ title: "", summary: "", content: "", category: "", coverUrl: "", status: "published" });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openEditor = (post?: PostItem) => {
    setEditing(post ?? null);
    setForm(post ? { title: post.title, summary: post.summary ?? "", content: post.content, category: post.category ?? "", coverUrl: post.coverUrl ?? "", status: post.status === "published" ? "published" : "draft" } : { title: "", summary: "", content: "", category: "", coverUrl: "", status: "published" });
    setEditorOpen(true);
  };

  const save = useMutation({
    mutationFn: () => (editing ? contentService.updatePost(editing.id, form) : contentService.createPost(form)),
    onSuccess: () => {
      toast(editing ? "Post updated" : "Post published");
      setEditorOpen(false);
      qc.invalidateQueries({ queryKey: ["org-posts-manage"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => contentService.deletePost(id),
    onSuccess: () => {
      toast("Post deleted");
      setConfirmDelete(null);
      qc.invalidateQueries({ queryKey: ["org-posts-manage"] });
    },
  });

  const uploadCover = async (file: File) => {
    try {
      const res = await uploadService.upload(file, "cover");
      set("coverUrl", res.url);
      toast("Cover image uploaded");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  return (
    <>
      <h1>Posts</h1>
      <p className="dash-sub">Share activities, achievements, service updates and educational information.</p>
      <Button onClick={() => openEditor()} style={{ marginBottom: 22 }}>New post</Button>

      {q.isLoading && <Spinner block />}
      {(q.data?.posts.length ?? 0) === 0 && !q.isLoading && <EmptyState title="No posts yet" note="Your first post will appear on your public profile and the updates feed." />}
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr><th>Title</th><th>Category</th><th>Status</th><th>Date</th><th></th></tr>
          </thead>
          <tbody>
            {(q.data?.posts ?? []).map((p) => (
              <tr key={p.id}>
                <td><b>{p.title}</b></td>
                <td className="muted">{p.category ?? "—"}</td>
                <td><StatusBadge status={p.status} /></td>
                <td className="muted">{formatDate(p.publishedAt ?? p.createdAt)}</td>
                <td style={{ textAlign: "right" }}>
                  <Button size="sm" variant="ghost" onClick={() => openEditor(p)}>Edit</Button>{" "}
                  <Button size="sm" variant="danger" onClick={() => setConfirmDelete(p)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? "Edit post" : "New post"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditorOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
          </>
        }
      >
        <Field label="Title"><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="Category">
          <Select value={form.category} onChange={(e) => set("category", e.target.value)}>
            <option value="">Choose…</option>
            {POST_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </Field>
        <Field label="Summary (optional)"><Input value={form.summary} onChange={(e) => set("summary", e.target.value)} /></Field>
        <Field label="Content"><Textarea style={{ minHeight: 180 }} value={form.content} onChange={(e) => set("content", e.target.value)} /></Field>
        <Field label="Cover image (optional)">
          <Input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])} />
        </Field>
        {form.coverUrl && <img src={form.coverUrl} alt="" style={{ borderRadius: 10, maxHeight: 120, marginBottom: 10 }} />}
        <Field label="Status">
          <Select value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="published">Publish now</option>
            <option value="draft">Save as draft</option>
          </Select>
        </Field>
      </Modal>

      <ConfirmDialog
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="Delete this post?"
        body={`"${confirmDelete?.title}" will be removed from public view. This cannot be undone.`}
        confirmLabel="Delete"
        danger
        busy={remove.isPending}
        onConfirm={() => confirmDelete && remove.mutate(confirmDelete.id)}
      />
    </>
  );
}

/* ─────────────────────────── Announcements ─────────────────────────── */

export function ManageAnnouncements() {
  useDocumentTitle("Announcements");
  const { toast } = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["org-ann-manage"], queryFn: () => contentService.myAnnouncements() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AnnouncementItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AnnouncementItem | null>(null);
  const [form, setForm] = useState({ title: "", description: "", priority: "normal", imageUrl: "", expiresAt: "", status: "published" });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openEditor = (a?: AnnouncementItem) => {
    setEditing(a ?? null);
    setForm(a ? { title: a.title, description: a.description, priority: a.priority, imageUrl: a.imageUrl ?? "", expiresAt: a.expiresAt?.slice(0, 10) ?? "", status: a.status === "published" ? "published" : "draft" } : { title: "", description: "", priority: "normal", imageUrl: "", expiresAt: "", status: "published" });
    setOpen(true);
  };

  const save = useMutation({
    mutationFn: () => {
      const body = { ...form, expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null };
      return editing ? contentService.updateAnnouncement(editing.id, body) : contentService.createAnnouncement(body);
    },
    onSuccess: () => {
      toast(editing ? "Announcement updated" : "Announcement published");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["org-ann-manage"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => contentService.deleteAnnouncement(id),
    onSuccess: () => {
      toast("Announcement deleted");
      setConfirmDelete(null);
      qc.invalidateQueries({ queryKey: ["org-ann-manage"] });
    },
  });

  return (
    <>
      <h1>Announcements</h1>
      <p className="dash-sub">New services, changed hours, important public notices.</p>
      <Button onClick={() => openEditor()} style={{ marginBottom: 22 }}>New announcement</Button>

      {q.isLoading && <Spinner block />}
      {(q.data?.announcements.length ?? 0) === 0 && !q.isLoading && <EmptyState title="No announcements yet" />}
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Title</th><th>Priority</th><th>Status</th><th>Expires</th><th></th></tr></thead>
          <tbody>
            {(q.data?.announcements ?? []).map((a) => (
              <tr key={a.id}>
                <td><b>{a.title}</b></td>
                <td><StatusBadge status={a.priority} /></td>
                <td><StatusBadge status={a.status} /></td>
                <td className="muted">{a.expiresAt ? formatDate(a.expiresAt) : "—"}</td>
                <td style={{ textAlign: "right" }}>
                  <Button size="sm" variant="ghost" onClick={() => openEditor(a)}>Edit</Button>{" "}
                  <Button size="sm" variant="danger" onClick={() => setConfirmDelete(a)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit announcement" : "New announcement"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
          </>
        }
      >
        <Field label="Title"><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="Description"><Textarea style={{ minHeight: 140 }} value={form.description} onChange={(e) => set("description", e.target.value)} /></Field>
        <div className="grid-2">
          <Field label="Priority">
            <Select value={form.priority} onChange={(e) => set("priority", e.target.value)}>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </Select>
          </Field>
          <Field label="Expires on (optional)"><Input type="date" value={form.expiresAt} onChange={(e) => set("expiresAt", e.target.value)} /></Field>
        </div>
        <Field label="Status">
          <Select value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="published">Publish now</option>
            <option value="draft">Save as draft</option>
          </Select>
        </Field>
      </Modal>

      <ConfirmDialog
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="Delete this announcement?"
        body={`"${confirmDelete?.title}" will be removed from public view.`}
        confirmLabel="Delete"
        danger
        busy={remove.isPending}
        onConfirm={() => confirmDelete && remove.mutate(confirmDelete.id)}
      />
    </>
  );
}

/* ─────────────────────────── Events ─────────────────────────── */

export function ManageEvents() {
  useDocumentTitle("Events");
  const { toast } = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["org-events-manage"], queryFn: () => contentService.myEvents() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<EventItem | null>(null);
  const [mediaFor, setMediaFor] = useState<EventItem | null>(null);
  const [mediaLink, setMediaLink] = useState("");
  const [mediaTitle, setMediaTitle] = useState("");
  const [form, setForm] = useState<Record<string, string>>({ title: "", description: "", eventDate: "", startTime: "", endTime: "", venue: "", region: "", city: "", mode: "physical", registrationUrl: "", coverUrl: "", status: "published" });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const eventDetail = (id: string) => useQuery({ queryKey: ["event-detail", id], queryFn: () => contentService.event(id), enabled: mediaFor?.id === id });

  const openEditor = (e?: EventItem) => {
    setEditing(e ?? null);
    setForm(e ? {
      title: e.title, description: e.description, eventDate: e.eventDate, startTime: e.startTime ?? "", endTime: e.endTime ?? "",
      venue: e.venue ?? "", region: e.region ?? "", city: e.city ?? "", mode: e.mode, registrationUrl: e.registrationUrl ?? "",
      coverUrl: e.coverUrl ?? "", status: e.status === "draft" ? "draft" : "published",
    } : { title: "", description: "", eventDate: "", startTime: "", endTime: "", venue: "", region: "", city: "", mode: "physical", registrationUrl: "", coverUrl: "", status: "published" });
    setOpen(true);
  };

  const save = useMutation({
    mutationFn: () => (editing ? contentService.updateEvent(editing.id, form) : contentService.createEvent(form)),
    onSuccess: () => {
      toast(editing ? "Event updated" : "Event published");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["org-events-manage"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => contentService.deleteEvent(id),
    onSuccess: () => {
      toast("Event deleted");
      setConfirmDelete(null);
      qc.invalidateQueries({ queryKey: ["org-events-manage"] });
    },
  });

  const addMedia = useMutation({
    mutationFn: () => contentService.addEventMedia(mediaFor!.id, { kind: "link", url: mediaLink, title: mediaTitle }),
    onSuccess: () => {
      toast("Recording link added");
      setMediaLink("");
      setMediaTitle("");
      qc.invalidateQueries({ queryKey: ["org-events-manage"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const removeMedia = useMutation({
    mutationFn: ({ eventId, mediaId }: { eventId: string; mediaId: string }) => contentService.deleteEventMedia(eventId, mediaId),
    onSuccess: () => {
      toast("Recording removed");
      qc.invalidateQueries({ queryKey: ["org-events-manage"] });
    },
  });

  const MediaList = ({ event }: { event: EventItem }) => {
    const detail = eventDetail(event.id);
    return (
      <>
        {detail.data?.event.media?.map((m) => (
          <div key={m.id} className="info-row" style={{ justifyContent: "space-between" }}>
            <span className="muted small">{m.title || m.url}</span>
            <Button size="sm" variant="danger" onClick={() => removeMedia.mutate({ eventId: event.id, mediaId: m.id })}>
              Remove
            </Button>
          </div>
        ))}
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <Input placeholder="Recording link (e.g. YouTube, Vimeo)…" value={mediaLink} onChange={(e) => setMediaLink(e.target.value)} />
          <Input placeholder="Title (optional)" value={mediaTitle} onChange={(e) => setMediaTitle(e.target.value)} />
          <Button onClick={() => addMedia.mutate()} disabled={!mediaLink || addMedia.isPending}>Add</Button>
        </div>
        <p className="muted small" style={{ marginTop: 6 }}>
          Large video files belong in a video hosting provider (YouTube, Vimeo, cloud storage) — add their link here rather than uploading raw video.
        </p>
      </>
    );
  };

  return (
    <>
      <h1>Events</h1>
      <p className="dash-sub">Create events, manage registrations links and attach recordings.</p>
      <Button onClick={() => openEditor()} style={{ marginBottom: 22 }}>New event</Button>

      {q.isLoading && <Spinner block />}
      {(q.data?.events.length ?? 0) === 0 && !q.isLoading && <EmptyState title="No events yet" />}
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Title</th><th>Date</th><th>Mode</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {(q.data?.events ?? []).map((e) => (
              <tr key={e.id}>
                <td><b>{e.title}</b></td>
                <td className="muted">{formatDate(e.eventDate)} {e.startTime ?? ""}</td>
                <td className="muted">{e.mode}</td>
                <td><StatusBadge status={e.status} /></td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  <Button size="sm" variant="soft" onClick={() => setMediaFor(e)}>Recordings</Button>{" "}
                  <Button size="sm" variant="ghost" onClick={() => openEditor(e)}>Edit</Button>{" "}
                  <Button size="sm" variant="danger" onClick={() => setConfirmDelete(e)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit event" : "New event"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
          </>
        }
      >
        <Field label="Title"><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="Description"><Textarea style={{ minHeight: 130 }} value={form.description} onChange={(e) => set("description", e.target.value)} /></Field>
        <div className="grid-2">
          <Field label="Date"><Input type="date" value={form.eventDate} onChange={(e) => set("eventDate", e.target.value)} /></Field>
          <Field label="Mode">
            <Select value={form.mode} onChange={(e) => set("mode", e.target.value)}>
              <option value="physical">Physical (in person)</option>
              <option value="online">Online</option>
            </Select>
          </Field>
          <Field label="Start time"><Input type="time" value={form.startTime} onChange={(e) => set("startTime", e.target.value)} /></Field>
          <Field label="End time"><Input type="time" value={form.endTime} onChange={(e) => set("endTime", e.target.value)} /></Field>
        </div>
        <Field label="Venue"><Input value={form.venue} onChange={(e) => set("venue", e.target.value)} /></Field>
        <div className="grid-2">
          <Field label="Region"><Input value={form.region} onChange={(e) => set("region", e.target.value)} /></Field>
          <Field label="City"><Input value={form.city} onChange={(e) => set("city", e.target.value)} /></Field>
        </div>
        <Field label="Registration link (optional)"><Input value={form.registrationUrl} onChange={(e) => set("registrationUrl", e.target.value)} placeholder="https://…" /></Field>
        <Field label="Status">
          <Select value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="published">Publish</option>
            <option value="draft">Draft</option>
          </Select>
        </Field>
      </Modal>

      <Modal open={mediaFor !== null} onClose={() => setMediaFor(null)} title={`Recordings — ${mediaFor?.title ?? ""}`}>
        {mediaFor && <MediaList event={mediaFor} />}
      </Modal>

      <ConfirmDialog
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="Delete this event?"
        body={`"${confirmDelete?.title}" will be removed from public view.`}
        confirmLabel="Delete"
        danger
        busy={remove.isPending}
        onConfirm={() => confirmDelete && remove.mutate(confirmDelete.id)}
      />
    </>
  );
}

/* ─────────────────────────── Reviews ─────────────────────────── */

export function ManageReviews() {
  useDocumentTitle("Reviews");
  const { toast } = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["org-reviews-manage"], queryFn: () => reviewService.mine() });
  const [respondTo, setRespondTo] = useState<ReviewItem | null>(null);
  const [responseText, setResponseText] = useState("");

  const respond = useMutation({
    mutationFn: () => reviewService.respond(respondTo!.id, responseText),
    onSuccess: () => {
      toast("Response published");
      setRespondTo(null);
      setResponseText("");
      qc.invalidateQueries({ queryKey: ["org-reviews-manage"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const report = useMutation({
    mutationFn: (r: ReviewItem) => reviewService.report(r.id, "Requested moderation by organization"),
    onSuccess: () => {
      toast("Reported to moderators");
      qc.invalidateQueries({ queryKey: ["org-reviews-manage"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  return (
    <>
      <h1>Reviews</h1>
      <p className="dash-sub">
        Respond to opinions and report abuse. Organizations cannot delete legitimate negative reviews — moderators handle removals.
      </p>
      {q.isLoading && <Spinner block />}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {(q.data?.reviews ?? []).map((r) => (
          <article key={r.id} className="card review-card">
            <div className="review-head">
              <div>
                <span className="who">{r.isAnonymous ? "Anonymous" : r.displayName || "Guest"}</span>
                <span className="muted small" style={{ marginLeft: 10 }}>{formatDate(r.createdAt)}</span>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <StatusBadge status={r.status} />
                <RatingStars value={r.rating} size={14} />
              </div>
            </div>
            <p style={{ fontSize: 14.5 }}>{r.content}</p>
            {r.responses?.map((resp) => (
              <div key={resp.id} className="review-response">
                <div className="rr-head">Your response · {formatDate(resp.createdAt)}</div>
                {resp.responseText}
              </div>
            ))}
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <Button size="sm" variant="soft" onClick={() => { setRespondTo(r); setResponseText(""); }}>Respond</Button>
              <Button size="sm" variant="ghost" onClick={() => report.mutate(r)}>Report to moderators</Button>
            </div>
          </article>
        ))}
        {(q.data?.reviews.length ?? 0) === 0 && !q.isLoading && <EmptyState title="No reviews yet" note="Opinions submitted by visitors appear here after moderation." />}
      </div>

      <Modal
        open={respondTo !== null}
        onClose={() => setRespondTo(null)}
        title="Respond to this opinion"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRespondTo(null)}>Cancel</Button>
            <Button onClick={() => respond.mutate()} disabled={respond.isPending || !responseText.trim()}>Publish response</Button>
          </>
        }
      >
        <Field label="Your response">
          <Textarea value={responseText} onChange={(e) => setResponseText(e.target.value)} placeholder="Thank the reviewer, add context, or describe improvements…" />
        </Field>
      </Modal>
    </>
  );
}

/* ─────────────────────────── Settings ─────────────────────────── */

export function OrgSettings() {
  useDocumentTitle("Settings");
  const { account } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["org-mine"], queryFn: () => orgService.mine() });
  const [logoUploading, setLogoUploading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);

  const o = q.data?.organization;

  const upload = async (file: File, kind: "logo" | "cover") => {
    kind === "logo" ? setLogoUploading(true) : setCoverUploading(true);
    try {
      await uploadService.upload(file, kind);
      toast(kind === "logo" ? "Logo updated" : "Cover image updated");
      qc.invalidateQueries({ queryKey: ["org-mine"] });
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      kind === "logo" ? setLogoUploading(false) : setCoverUploading(false);
    }
  };

  return (
    <>
      <h1>Settings</h1>
      <p className="dash-sub">Account and branding.</p>

      <div className="card info-card" style={{ marginBottom: 22 }}>
        <h3>Account</h3>
        <div className="info-row"><span className="info-val">Signed in as</span><span>{account?.email}</span></div>
        <div className="info-row"><span className="info-val">Role</span><span>Organization owner</span></div>
        <div className="info-row"><span className="info-val">Email verified</span><span>{account?.emailVerified ? "Yes" : "No — check the verification link from registration"}</span></div>
      </div>

      <div className="card info-card" style={{ marginBottom: 22 }}>
        <h3>Branding</h3>
        <Field label="Organization logo (square image)">
          <Input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "logo")} />
        </Field>
        {logoUploading && <Spinner block />}
        <Field label="Profile cover image (wide image)">
          <Input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "cover")} />
        </Field>
        {coverUploading && <Spinner block />}
      </div>

      <div className="card info-card">
        <h3>Verification status</h3>
        <div className="info-row">
          <StatusBadge status={o?.status ?? account?.organization?.status ?? "pending"} />
          <span className="muted small">
            Only SafePath administrators can grant or revoke verification. Registration alone never grants a Verified badge.
          </span>
        </div>
      </div>
    </>
  );
}
