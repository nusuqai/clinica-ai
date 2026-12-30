import "#server-only";

/**
 * How `pg` connects to an address. Remote databases get TLS unless the URL says
 * otherwise (`sslmode=…`). The certificate isn't verified: Supabase signs with its own
 * CA. Use `sslmode=verify-full` where the server's CA is known to Node.
 */
export function connectionOptions(connectionString = "") {
  if (!URL.canParse(connectionString)) return { connectionString };
  const url = new URL(connectionString);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (local || url.searchParams.has("sslmode")) return { connectionString };
  return { connectionString, ssl: { rejectUnauthorized: false } };
}
