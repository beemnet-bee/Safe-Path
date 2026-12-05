/**
 * Search history — stored ONLY on the device (localStorage).
 * Users can view, remove individual entries, or clear everything.
 * No persistent server-side search profiles are ever created.
 */
export interface SearchHistoryEntry {
  q: string;
  ts: number;
}

const KEY = "safepath-search-history";
const MAX = 12;

export function getSearchHistory(): SearchHistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SearchHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function addSearchHistory(q: string): void {
  const term = q.trim();
  if (term.length < 2) return;
  const list = getSearchHistory().filter((e) => e.q.toLowerCase() !== term.toLowerCase());
  list.unshift({ q: term, ts: Date.now() });
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* ignore */
  }
}

export function removeSearchHistory(q: string): void {
  const list = getSearchHistory().filter((e) => e.q !== q);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function clearSearchHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
