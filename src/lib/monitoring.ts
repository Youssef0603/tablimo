/**
 * Minimal error reporting to Sentry (free tier) without the SDK (keeps bundles small).
 * Works in the browser, Node and edge runtimes. No DSN configured => console only.
 */
type Ctx = Record<string, unknown>;

function parseDsn(dsn: string | undefined) {
  if (!dsn) return null;
  const m = /^https:\/\/([^@]+)@([^/]+)\/(\d+)$/.exec(dsn.trim());
  return m ? { key: m[1]!, host: m[2]!, project: m[3]! } : null;
}

export async function reportError(error: unknown, context: Ctx = {}): Promise<void> {
  const err = error instanceof Error ? error : new Error(String(error));
  const dsn = parseDsn(process.env.NEXT_PUBLIC_SENTRY_DSN);
  if (!dsn) {
    console.error("[tablimo]", err, context);
    return;
  }
  const eventId = crypto.randomUUID().replace(/-/g, "");
  const event = {
    event_id: eventId,
    timestamp: Date.now() / 1000,
    platform: "javascript",
    level: "error",
    environment: process.env.NODE_ENV,
    release: process.env.NEXT_PUBLIC_RELEASE,
    tags: { runtime: typeof window === "undefined" ? "server" : "browser" },
    extra: context,
    request: typeof window !== "undefined" ? { url: location.href, headers: { "User-Agent": navigator.userAgent } } : undefined,
    exception: { values: [{ type: err.name, value: err.message, stacktrace: err.stack ? { frames: err.stack.split("\n").slice(1, 30).reverse().map((l) => ({ function: l.trim() })) } : undefined }] },
  };
  const body = `${JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString() })}\n${JSON.stringify({ type: "event" })}\n${JSON.stringify(event)}`;
  const url = `https://${dsn.host}/api/${dsn.project}/envelope/?sentry_key=${dsn.key}&sentry_version=7`;
  try {
    await fetch(url, { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/x-sentry-envelope" } });
  } catch {
    // Never let monitoring break the app.
  }
}
