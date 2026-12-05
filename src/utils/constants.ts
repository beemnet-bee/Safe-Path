/** Category / status metadata used across the UI. */

export const CATEGORY_ICONS: Record<string, string> = {
  legal: "legal",
  healthcare: "healthcare",
  counseling: "counseling",
  protection: "protection",
  education: "awareness",
  economic: "economic",
  emergency: "emergency",
  family: "family",
};

export const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  under_review: "Under review",
  verified: "Verified",
  rejected: "Rejected",
  needs_reverification: "Needs re-verification",
  draft: "Draft",
  published: "Published",
  hidden: "Hidden",
  removed: "Removed",
  submitted: "Submitted",
  approved: "Approved",
  upcoming: "Upcoming",
  ongoing: "Ongoing",
  completed: "Completed",
  cancelled: "Cancelled",
  flagged: "Flagged",
  open: "Open",
  resolved: "Resolved",
  dismissed: "Dismissed",
};

export const STATUS_BADGE_CLASS: Record<string, string> = {
  verified: "badge badge-verified",
  approved: "badge badge-verified",
  published: "badge badge-verified",
  resolved: "badge badge-verified",
  completed: "badge badge-info",
  upcoming: "badge badge-info",
  ongoing: "badge badge-info",
  pending: "badge badge-pending",
  under_review: "badge badge-pending",
  submitted: "badge badge-pending",
  draft: "badge badge-neutral",
  flagged: "badge badge-pending",
  open: "badge badge-pending",
  needs_reverification: "badge badge-pending",
  rejected: "badge badge-rejected",
  hidden: "badge badge-rejected",
  removed: "badge badge-rejected",
  dismissed: "badge badge-neutral",
  cancelled: "badge badge-rejected",
  critical: "badge badge-critical",
  high: "badge badge-high",
  normal: "badge badge-neutral",
};

export const ORG_TYPES: { value: string; label: string }[] = [
  { value: "ngo", label: "Non-governmental organization (NGO)" },
  { value: "cbo", label: "Community-based organization (CBO)" },
  { value: "charity", label: "Charity" },
  { value: "private_company", label: "Private company / clinic" },
  { value: "government", label: "Government body" },
  { value: "international_org", label: "International organization" },
  { value: "other", label: "Other" },
];

export const ETHIOPIA_REGIONS = [
  "Addis Ababa",
  "Dire Dawa",
  "Tigray",
  "Afar",
  "Amhara",
  "Oromia",
  "Somali",
  "Benishangul-Gumuz",
  "South Ethiopia",
  "Central Ethiopia",
  "Sidama",
  "Gambela",
  "Harari",
  "South West Ethiopia Peoples",
];

export const POST_CATEGORIES = [
  "Organizational activity",
  "Achievement",
  "Community project",
  "Awareness campaign",
  "Service update",
  "Educational",
  "Work history",
];
