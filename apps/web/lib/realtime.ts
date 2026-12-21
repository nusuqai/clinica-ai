import type { RealtimeEvent } from "@clinica/core/lib/realtime-events";

// The tab's one live connection to the API (GET /api/realtime, Server-Sent
// Events), shared by every hook in hooks/use-realtime-messages.ts. One, because
// browsers allow only ~6 connections per host over HTTP/1.1.

interface Listener {
  onEvent?: (event: RealtimeEvent) => void;
  /** Events may have been missed: re-read whatever you show. */
  onResync?: () => void;
}

/** The API pings every 20s; silence this long means the connection is dead even
 *  if the browser hasn't noticed (laptop sleep, network switch). */
const SILENCE_MS = 60_000;
const MAX_BACKOFF_MS = 60_000;
/** Moving between pages unmounts and remounts the hooks; keep the stream. */
const LINGER_MS = 5_000;

const listeners = new Set<Listener>();
let source: EventSource | null = null;
let hasConnected = false;
let failures = 0;
let lastHeard = 0;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let lingerTimer: ReturnType<typeof setTimeout> | undefined;
let watchdog: ReturnType<typeof setInterval> | undefined;

function resync() {
  for (const l of [...listeners]) l.onResync?.();
}

function connect() {
  clearTimeout(retryTimer);
  source?.close();
  const es = new EventSource("/api/realtime");
  source = es;
  lastHeard = Date.now();
  const heard = () => {
    lastHeard = Date.now();
  };

  es.addEventListener("ready", () => {
    heard();
    failures = 0;
    // The first time, the page's own data is fresh. After that there was a gap.
    if (hasConnected) resync();
    hasConnected = true;
  });
  es.addEventListener("ping", heard);
  es.addEventListener("resync", () => {
    heard();
    resync();
  });
  es.onmessage = (e: MessageEvent<string>) => {
    heard();
    const event = JSON.parse(e.data) as RealtimeEvent;
    for (const l of [...listeners]) l.onEvent?.(event);
  };
  es.onerror = () => {
    // The browser retries a dropped stream itself. It gives up for good on an
    // error response (API restarting, session being refreshed), so we retry that.
    if (source !== es || es.readyState !== EventSource.CLOSED) return;
    const delay = Math.min(2_000 * 2 ** failures++, MAX_BACKOFF_MS);
    clearTimeout(retryTimer);
    retryTimer = setTimeout(connect, delay * (0.5 + Math.random() / 2));
  };
}

function disconnect() {
  clearTimeout(retryTimer);
  clearInterval(watchdog);
  watchdog = undefined;
  source?.close();
  source = null;
  hasConnected = false;
  failures = 0;
}

/** Listen on the shared connection, opening it if needed. Returns the unsubscribe. */
export function subscribeRealtime(listener: Listener): () => void {
  listeners.add(listener);
  clearTimeout(lingerTimer);
  if (!source) {
    connect();
    watchdog = setInterval(() => {
      const dead = Date.now() - lastHeard > SILENCE_MS;
      if (dead && source?.readyState !== EventSource.CLOSED) connect();
    }, 15_000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearTimeout(lingerTimer);
    lingerTimer = setTimeout(disconnect, LINGER_MS);
  };
}
