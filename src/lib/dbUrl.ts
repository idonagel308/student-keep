/**
 * pg already treats sslmode prefer/require/verify-ca as verify-full (full
 * certificate check) and logs a security warning saying so; its next major
 * version will weaken them to libpq semantics. Asking for verify-full
 * explicitly keeps today's check and silences the warning.
 */
export function withVerifyFullSsl(connectionString: string | undefined) {
  if (!connectionString) return connectionString;
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    return connectionString;
  }
  const mode = url.searchParams.get("sslmode");
  if (mode !== "prefer" && mode !== "require" && mode !== "verify-ca") return connectionString;
  url.searchParams.set("sslmode", "verify-full");
  return url.toString();
}
