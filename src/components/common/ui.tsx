import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn, initials as toInitials } from "../../utils/format";
import { STATUS_BADGE_CLASS, STATUS_LABELS } from "../../utils/constants";

/* ───────────── Button ───────────── */

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "soft" | "danger";
  size?: "sm" | "md" | "lg";
}

export function Button({ variant = "primary", size = "md", className, children, ...rest }: ButtonProps) {
  return (
    <button className={cn("btn", `btn-${variant}`, size !== "md" && `btn-${size}`, className)} {...rest}>
      {children}
    </button>
  );
}

/* ───────────── Form fields ───────────── */

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  htmlFor?: string;
}

export function Field({ label, hint, error, children, htmlFor }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="error">{error}</span>}
    </div>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("input", className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("textarea", className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn("select", className)} {...rest}>
      {children}
    </select>
  );
}

/* ───────────── Badges & chips ───────────── */

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("badge", className)}>{children}</span>;
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <span className={STATUS_BADGE_CLASS[status] ?? "badge badge-neutral"}>
      {label ?? STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function VerifiedBadge({ size = 15 }: { size?: number }) {
  return (
    <span className="badge badge-verified">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        <path d="M12 3.8 14 5.7l2.7-.3 1 2.6 2.5 1.1-.7 2.6.7 2.6-2.5 1.1-1 2.6-2.7-.3-2 1.9-2-1.9-2.7.3-1-2.6L3.5 15.6l.7-2.6-.7-2.6 2.5-1.1 1-2.6 2.7.3Z" />
        <path d="M9.5 12l1.8 1.8 3.4-3.8" />
      </svg>
      Verified
    </span>
  );
}

/* ───────────── Avatar ───────────── */

export function Avatar({ name, src, lg }: { name: string; src?: string | null; lg?: boolean }) {
  return (
    <div className={cn("avatar", lg && "lg")} aria-hidden>
      {src ? <img src={src} alt="" /> : toInitials(name)}
    </div>
  );
}

/* ───────────── Section heading ───────────── */

export function SectionHeading({
  eyebrow,
  title,
  lede,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  lede?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-head">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {lede && <p className="lede">{lede}</p>}
      </div>
      {action}
    </div>
  );
}

/* ───────────── States ───────────── */

export function EmptyState({ title, note, action, icon }: { title: string; note?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="empty-state">
      {icon}
      <h3>{title}</h3>
      {note && <p className="small">{note}</p>}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

export function Spinner({ block }: { block?: boolean }) {
  return (
    <div className="center-loader" style={block ? undefined : { padding: 12 }}>
      <div className="spinner" />
    </div>
  );
}

export function Skeleton({ h = 60, style }: { h?: number; style?: React.CSSProperties }) {
  return <div className="skeleton" style={{ height: h, ...style }} />;
}

/* ───────────── Pagination ───────────── */

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1
  );
  return (
    <nav className="pagination" aria-label="Pagination">
      <button onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
        ‹
      </button>
      {pages.map((p, idx) => (
        <span key={p} style={{ display: "contents" }}>
          {idx > 0 && p - pages[idx - 1] > 1 && <span className="muted small">…</span>}
          <button className={p === page ? "active" : ""} onClick={() => onChange(p)}>
            {p}
          </button>
        </span>
      ))}
      <button onClick={() => onChange(page + 1)} disabled={page >= totalPages} aria-label="Next page">
        ›
      </button>
    </nav>
  );
}

/* ───────────── Breadcrumbs ───────────── */

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {items.map((item, i) => (
        <span key={i} style={{ display: "contents" }}>
          {i > 0 && <span className="sep">/</span>}
          {item.to ? <a href={item.to}>{item.label}</a> : <span>{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}
