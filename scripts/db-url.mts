/** Shared URL classification for database drivers. */
export function isNeonUrl(url: string): boolean {
  return /neon\.(tech|build|dev)|neon\.dbs|pooler\.[^/]*neon/i.test(url);
}

/** Only genuine PostgreSQL URLs are usable — anything else (empty, file:, sqlite:) triggers the embedded dev database. */
export function isPostgresUrl(url: string | undefined): url is string {
  return Boolean(url && /^postgres(ql)?:\/\//i.test(url.trim()));
}
