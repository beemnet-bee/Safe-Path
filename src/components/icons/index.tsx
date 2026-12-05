/**
 * SafePath custom icon system — original 24px-grid line icons.
 * Lucide is used only for generic UI glyphs (arrows, close, etc.).
 */
interface IconProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

function base(size = 24, style?: React.CSSProperties) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
    style,
  };
}

function pick(p: IconProps) {
  return base(p.size ?? 24, p.style);
}

export function IconOrganizations(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M3 21h18" />
      <path d="M5 21V5.5L12 3l7 2.5V21" />
      <path d="M9.5 10h.01M14.5 10h.01M9.5 14h.01M14.5 14h.01" strokeWidth={2.6} />
      <path d="M10 21v-4h4v4" />
    </svg>
  );
}

export function IconHealthcare(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M12 20.5s-7.5-4.6-7.5-10A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.9c0 5.4-7.5 10-7.5 10Z" />
      <path d="M12 10.4v4M10 12.4h4" strokeWidth={1.9} />
    </svg>
  );
}

export function IconLegal(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M4 20h16" />
      <path d="M12 4v13" />
      <path d="M7 8h10" />
      <path d="M7 8l-2.6 5a2.8 2.8 0 0 0 5.2 0L7 8ZM17 8l-2.6 5a2.8 2.8 0 0 0 5.2 0L17 8Z" />
    </svg>
  );
}

export function IconCounseling(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M20 12.5c0 3.8-3.6 6.9-8 6.9a9.4 9.4 0 0 1-2.9-.5L5 20.5l1-3.4A6.4 6.4 0 0 1 4 12.5C4 8.7 7.6 5.6 12 5.6s8 3.1 8 6.9Z" />
      <path d="M12 9.5c.9-1.8 3.4-1.2 3.4.6 0 1.3-1.7 2.3-3.4 3.4-1.7-1.1-3.4-2.1-3.4-3.4 0-1.8 2.5-2.4 3.4-.6Z" />
    </svg>
  );
}

export function IconProtection(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M12 3.5 19.5 6v6c0 4.7-3.2 8-7.5 9.5C7.7 20 4.5 16.7 4.5 12V6Z" />
      <path d="M9.2 12.2l2 2 3.6-4" />
    </svg>
  );
}

export function IconEmergency(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M12 3v2M4.9 6.4l1.4 1.4M19.1 6.4l-1.4 1.4" />
      <path d="M6.5 15a5.5 5.5 0 0 1 11 0v1.5h-11Z" />
      <path d="M4 19.5h16" />
      <path d="M12 11.8v.01" strokeWidth={2.6} />
    </svg>
  );
}

export function IconEvents(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <rect x="4" y="5.5" width="16" height="15" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v3.5M15.5 3.5v3.5" />
      <path d="M12 13.4l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3Z" strokeWidth={1.4} />
    </svg>
  );
}

export function IconAnnouncements(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M4 10.5v3a1.5 1.5 0 0 0 1.5 1.5H7l6.5 4V5L7 9H5.5A1.5 1.5 0 0 0 4 10.5Z" />
      <path d="M16.5 9.5a3.5 3.5 0 0 1 0 5M18.5 7.5a6.3 6.3 0 0 1 0 9" />
    </svg>
  );
}

export function IconSearch(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  );
}

export function IconLocation(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0C5.5 15 12 21 12 21Z" />
      <circle cx="12" cy="9.8" r="2.3" />
    </svg>
  );
}

export function IconPrivacy(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M12 3.5 19.5 6v6c0 4.7-3.2 8-7.5 9.5C7.7 20 4.5 16.7 4.5 12V6Z" />
      <path d="M9.5 9.7l5 4.6M14.5 9.7l-5 4.6" />
    </svg>
  );
}

export function IconVerification(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M12 3.8 14 5.7l2.7-.3 1 2.6 2.5 1.1-.7 2.6.7 2.6-2.5 1.1-1 2.6-2.7-.3-2 1.9-2-1.9-2.7.3-1-2.6L3.5 15.6l.7-2.6-.7-2.6 2.5-1.1 1-2.6 2.7.3Z" strokeWidth={1.5} />
      <path d="M9.5 12l1.8 1.8 3.4-3.8" strokeWidth={1.9} />
    </svg>
  );
}

export function IconAwareness(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M12 6.5C10 4.8 7 4.5 4.5 5v13.5c2.5-.5 5.5-.2 7.5 1.5 2-1.7 5-2 7.5-1.5V5c-2.5-.5-5.5-.2-7.5 1.5Z" />
      <path d="M12 6.5V20" />
    </svg>
  );
}

export function IconEconomic(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7.5v9M14.8 9.6c-.5-1-1.6-1.4-2.8-1.4-1.5 0-2.7.8-2.7 2s1.2 1.7 2.7 1.9c1.6.2 2.9.7 2.9 2s-1.3 2-2.9 2c-1.3 0-2.5-.5-3-1.5" strokeWidth={1.5} />
    </svg>
  );
}

export function IconShelter(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M4 11.5 12 5l8 6.5" />
      <path d="M6 10v9.5h12V10" />
      <path d="M10 19.5v-5h4v5" />
    </svg>
  );
}

export function IconFamily(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <circle cx="8" cy="7.5" r="2.6" />
      <circle cx="16.5" cy="9" r="2.1" />
      <path d="M3.5 20a4.6 4.6 0 0 1 9 0" />
      <path d="M13.5 20a3.6 3.6 0 0 1 6-2.7" />
      <circle cx="11.5" cy="13.5" r="1.7" strokeWidth={1.5} />
    </svg>
  );
}

export function IconCompass(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15 9-2 4.2-4.2 2 2-4.2Z" strokeWidth={1.5} />
    </svg>
  );
}

export function IconAi(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M12 4v3M12 17v3M4 12h3M17 12h3" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.2" strokeWidth={2} />
    </svg>
  );
}

export function IconAdmin(p: IconProps) {
  return (
    <svg {...pick(p)} className={p.className}>
      <path d="M5 20.5V10l7-6 7 6v10.5" />
      <path d="M9.5 20.5v-6h5v6" />
      <path d="M12 8.5h.01" strokeWidth={2.4} />
    </svg>
  );
}

export function IconLogo(p: IconProps) {
  const s = p.size ?? 30;
  return (
    <svg width={s} height={s} viewBox="0 0 64 64" fill="none" aria-hidden className={p.className}>
      <path d="M32 4 L54 13 V30 C54 45 44.5 55.5 32 60 C19.5 55.5 10 45 10 30 V13 Z" fill="var(--accent)" />
      <path d="M32 9 L49 16 V30 C49 42 41.5 50.5 32 54.6 C22.5 50.5 15 42 15 30 V16 Z" fill="var(--text)" fillOpacity="0.92" />
      <path d="M20 34 C26 34 25 26 31 24 C37 22 36 28 44 26" stroke="var(--accent)" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <circle cx="20" cy="34" r="3.6" fill="var(--bg)" />
      <circle cx="44" cy="26" r="3.6" fill="var(--bg)" />
    </svg>
  );
}

export function IconStarFilled(p: IconProps) {
  return (
    <svg width={p.size ?? 16} height={p.size ?? 16} viewBox="0 0 24 24" fill="currentColor" aria-hidden className={p.className}>
      <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9Z" />
    </svg>
  );
}

export function IconStarOff(p: IconProps) {
  return (
    <svg width={p.size ?? 16} height={p.size ?? 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden className={p.className}>
      <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9Z" strokeLinejoin="round" />
    </svg>
  );
}
