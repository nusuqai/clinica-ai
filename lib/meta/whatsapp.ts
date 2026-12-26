/**
 * WhatsApp Cloud API client (Meta official).
 *
 * Every outbound call — free-form replies, template sends, and template
 * management — goes through here. Credentials are always passed in by the
 * caller (loaded per-clinic from `lib/meta/whatsapp-config.ts`); nothing here
 * reaches for env or a default number.
 */

/** Graph API version. Meta supports each for ~2 years; bump when the App
 *  Dashboard starts showing a newer one. */
const GRAPH_VERSION = process.env.META_GRAPH_VERSION ?? "v23.0";
const GRAPH_BASE = "https://graph.facebook.com";

/** Credentials for sending to a recipient (the sender id goes in the URL). */
export interface WhatsAppCredentials {
  phoneNumberId: string;
  /** System user token. The dashboard's temporary token expires after 24h. */
  accessToken: string;
}

/**
 * A Cloud API rejection, with Meta's numeric code preserved. `code` is worth
 * branching on: 131047 means the 24-hour customer service window has closed
 * and only an approved template will get through.
 */
export class WhatsAppApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: number
  ) {
    super(message);
    this.name = "WhatsAppApiError";
  }

  /** Window expired — free-form text is refused, a template is required. */
  get isOutsideServiceWindow(): boolean {
    return this.code === 131047;
  }
}

/** Cloud API wants digits only: country code, no "+", spaces or dashes. */
function normalisePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

/**
 * The agent (and templates) speak Markdown, but WhatsApp does not render it —
 * a `[label](url)` link shows up literally, brackets and all. Convert the
 * common Markdown constructs to WhatsApp's own formatting so replies read
 * cleanly. WhatsApp auto-links bare URLs, so links become plain text.
 */
export function markdownToWhatsApp(text: string): string {
  return (
    text
      // Images `![alt](url)` → just the url.
      .replace(/!\[[^\]]*\]\((\S+?)\)/g, "$1")
      // Links `[label](url)`: drop the brackets. If the label is the url (or a
      // trimmed variant of it), keep only the url; otherwise "label: url".
      .replace(/\[([^\]]+)\]\((\S+?)\)/g, (_m, label: string, url: string) => {
        const l = label.trim();
        return l === url || l === url.replace(/^https?:\/\//, "") ? url : `${l}: ${url}`;
      })
      // Bold `**text**` / `__text__` → WhatsApp bold `*text*`.
      .replace(/\*\*([^*]+)\*\*/g, "*$1*")
      .replace(/__([^_]+)__/g, "*$1*")
      // Strikethrough `~~text~~` → WhatsApp `~text~`.
      .replace(/~~([^~]+)~~/g, "~$1~")
      // Headings `## text` → plain (WhatsApp has no headings).
      .replace(/^#{1,6}\s+/gm, "")
  );
}

interface GraphRequest {
  path: string;
  accessToken: string;
  method?: "GET" | "POST" | "DELETE";
  body?: Record<string, unknown>;
  query?: Record<string, string>;
}

async function graphFetch({
  path,
  accessToken,
  method = "POST",
  body,
  query,
}: GraphRequest): Promise<Record<string, unknown>> {
  const url = new URL(`${GRAPH_BASE}/${GRAPH_VERSION}/${path}`);
  for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, v);

  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const error = json.error as { message?: string; code?: number } | undefined;
    throw new WhatsAppApiError(
      error?.message ?? `WhatsApp Cloud API ${res.status}`,
      res.status,
      error?.code
    );
  }

  return json;
}

/**
 * The official number's own phone (digits, with country code), as Meta shows
 * it on the number — `display_phone_number`. Null when Meta has none.
 */
export async function fetchDisplayPhoneNumber(creds: WhatsAppCredentials): Promise<string | null> {
  const json = await graphFetch({
    path: creds.phoneNumberId,
    accessToken: creds.accessToken,
    method: "GET",
    query: { fields: "display_phone_number" },
  });
  const raw = typeof json.display_phone_number === "string" ? json.display_phone_number : "";
  return normalisePhone(raw) || null;
}

/** POSTs to the sender's `/messages` endpoint. */
function sendMessage(
  creds: WhatsAppCredentials,
  message: Record<string, unknown>
): Promise<Record<string, unknown>> {
  return graphFetch({
    path: `${creds.phoneNumberId}/messages`,
    accessToken: creds.accessToken,
    body: { messaging_product: "whatsapp", ...message },
  });
}

/** Pulls the sent message's wamid from a Cloud API send response. */
function sentWamid(json: Record<string, unknown>): string | null {
  const messages = json.messages;
  if (!Array.isArray(messages) || messages.length === 0) return null;
  const id = (messages[0] as { id?: string }).id;
  return id ?? null;
}

/**
 * How to address an outbound message. A classic contact is reached by phone
 * (`to`); a contact whose phone is hidden behind a WhatsApp username is reached
 * by their Business-Scoped User ID (`recipient`) — Meta's send API accepts the
 * BSUID there instead of a phone. A plain string is treated as a phone number
 * for backward compatibility.
 */
export type WhatsAppRecipient = string | { phone?: string | null; userId?: string | null };

/** Builds the addressing field(s) for a send. Prefers phone when available. */
function recipientAddress(recipient: WhatsAppRecipient): Record<string, string> {
  const r = typeof recipient === "string" ? { phone: recipient } : recipient;
  if (r.phone) return { to: normalisePhone(r.phone) };
  if (r.userId) return { recipient: r.userId };
  // No phone and no BSUID — nothing to send to. Surface it rather than POST a
  // malformed body that Meta would reject with an opaque error.
  throw new WhatsAppApiError("outbound message has no recipient (neither phone nor BSUID)", 400);
}

/**
 * Renders the send as a quoted reply to an earlier message (WhatsApp's
 * swipe-to-reply bubble). Meta silently drops the quote if the wamid is unknown
 * or too old, so the message still goes out.
 */
export interface SendOptions {
  replyToWamid?: string | null;
}

function replyContext(options?: SendOptions): Record<string, unknown> {
  return options?.replyToWamid ? { context: { message_id: options.replyToWamid } } : {};
}

/** Cloud API caps a text body at 4096 characters. */
const MAX_BODY_LENGTH = 4096;

/**
 * Splits an over-long reply on paragraph/line boundaries where possible, so a
 * verbose agent answer arrives as several messages instead of being rejected.
 */
function chunkText(text: string): string[] {
  if (text.length <= MAX_BODY_LENGTH) return [text];

  const chunks: string[] = [];
  let rest = text;
  while (rest.length > MAX_BODY_LENGTH) {
    const slice = rest.slice(0, MAX_BODY_LENGTH);
    // Prefer a paragraph break, then any line break, then a hard cut.
    const cut = Math.max(slice.lastIndexOf("\n\n"), slice.lastIndexOf("\n"));
    const at = cut > MAX_BODY_LENGTH / 2 ? cut : MAX_BODY_LENGTH;
    chunks.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

/**
 * Sends a free-form text message. Only works inside the 24-hour customer
 * service window — outside it Meta rejects the call with code 131047 and an
 * approved template is the only option.
 */
export async function sendTextMessage(
  recipient: WhatsAppRecipient,
  text: string,
  creds: WhatsAppCredentials,
  options?: SendOptions
): Promise<string | null> {
  const address = recipientAddress(recipient);
  // On a multi-chunk reply, the first chunk's wamid is what a reaction would
  // reference (it's the visible message the patient taps). Only that chunk
  // carries the quote, so a long reply doesn't repeat it on every part.
  let firstWamid: string | null = null;
  const chunks = chunkText(markdownToWhatsApp(text));
  for (const [i, body] of chunks.entries()) {
    const res = await sendMessage(creds, {
      recipient_type: "individual",
      ...address,
      ...(i === 0 ? replyContext(options) : {}),
      type: "text",
      text: { preview_url: true, body },
    });
    firstWamid ??= sentWamid(res);
  }
  return firstWamid;
}

/**
 * Sends an approved template. Unlike free-form text this is allowed outside the
 * 24-hour window — it is the only thing that is. `variables` fill the body's
 * `{{1}}`, `{{2}}`… placeholders in order.
 */
export async function sendTemplateMessage(
  recipient: WhatsAppRecipient,
  template: { name: string; languageCode: string; variables?: string[] },
  creds: WhatsAppCredentials
): Promise<string | null> {
  const components =
    template.variables && template.variables.length > 0
      ? [
          {
            type: "body",
            parameters: template.variables.map((text) => ({
              type: "text",
              text,
            })),
          },
        ]
      : undefined;

  const res = await sendMessage(creds, {
    ...recipientAddress(recipient),
    type: "template",
    template: {
      name: template.name,
      language: { code: template.languageCode },
      ...(components ? { components } : {}),
    },
  });
  return sentWamid(res);
}

/**
 * Marks the contact's message as read (blue ticks) and raises the "typing…"
 * indicator in one call. Meta clears it when our reply arrives, or after
 * ~25 seconds — there is nothing to hold open or cancel.
 */
export async function markReadAndStartTyping(
  messageId: string,
  creds: WhatsAppCredentials
): Promise<void> {
  await graphFetch({
    path: `${creds.phoneNumberId}/messages`,
    accessToken: creds.accessToken,
    body: {
      messaging_product: "whatsapp",
      status: "read",
      message_id: messageId,
      typing_indicator: { type: "text" },
    },
  });
}

// ─── Media (download inbound, upload + send audio) ───────────────────────────

export interface DownloadedMedia {
  bytes: Buffer;
  /** The media's mime type as Meta reports it (e.g. "audio/ogg; codecs=opus"). */
  mimeType: string;
}

/**
 * Downloads an inbound media object (e.g. a voice note) by its media id.
 *
 * Two hops, both authenticated with the clinic's token: first resolve the media
 * id to a short-lived, single-use CDN URL, then fetch the bytes from it. The
 * CDN URL also requires the Bearer token — a plain fetch without it 401s.
 */
export async function downloadMedia(
  mediaId: string,
  accessToken: string
): Promise<DownloadedMedia> {
  const metaRes = await fetch(`${GRAPH_BASE}/${GRAPH_VERSION}/${mediaId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const meta = (await metaRes.json().catch(() => ({}))) as {
    url?: string;
    mime_type?: string;
    error?: { message?: string; code?: number };
  };
  if (!metaRes.ok || !meta.url) {
    throw new WhatsAppApiError(
      meta.error?.message ?? `failed to resolve media ${mediaId} (${metaRes.status})`,
      metaRes.status,
      meta.error?.code
    );
  }

  const binRes = await fetch(meta.url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!binRes.ok) {
    throw new WhatsAppApiError(`failed to download media bytes (${binRes.status})`, binRes.status);
  }
  const bytes = Buffer.from(await binRes.arrayBuffer());
  const mimeType =
    meta.mime_type ?? binRes.headers.get("content-type") ?? "application/octet-stream";
  return { bytes, mimeType };
}

/**
 * Uploads media to a clinic's WhatsApp number and returns the resulting media
 * id, which `sendAudioMessage` then references. Required before sending any
 * media we generated ourselves (e.g. a TTS voice reply).
 */
export async function uploadMedia(
  creds: WhatsAppCredentials,
  bytes: Buffer,
  mimeType: string,
  filename: string = "attachment"
): Promise<string> {
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", mimeType);
  form.append("file", new Blob([new Uint8Array(bytes)], { type: mimeType }), filename);

  const res = await fetch(`${GRAPH_BASE}/${GRAPH_VERSION}/${creds.phoneNumberId}/media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${creds.accessToken}` },
    body: form,
  });
  const json = (await res.json().catch(() => ({}))) as {
    id?: string;
    error?: { message?: string; code?: number };
  };
  if (!res.ok || !json.id) {
    throw new WhatsAppApiError(
      json.error?.message ?? `media upload failed (${res.status})`,
      res.status,
      json.error?.code
    );
  }
  return json.id;
}

/**
 * Sends a voice/audio message referencing a previously uploaded media id. Like
 * free-form text, this only works inside the 24-hour service window.
 */
export async function sendAudioMessage(
  recipient: WhatsAppRecipient,
  mediaId: string,
  creds: WhatsAppCredentials
): Promise<string | null> {
  const res = await sendMessage(creds, {
    recipient_type: "individual",
    ...recipientAddress(recipient),
    type: "audio",
    audio: { id: mediaId },
  });
  return sentWamid(res);
}

/** The media message types staff can send outbound (stickers aren't produced). */
export type OutboundMediaKind = "image" | "video" | "audio" | "document";

/**
 * Sends a media message (image/video/audio/document) by a previously uploaded
 * media id. Like free-form text this only works inside the 24-hour window. A
 * caption rides on image/video/document (audio ignores it); `filename` is honored
 * for documents so the recipient sees a sensible name.
 */
export async function sendMediaMessage(
  recipient: WhatsAppRecipient,
  media: {
    kind: OutboundMediaKind;
    mediaId: string;
    caption?: string;
    filename?: string;
    /** audio only: deliver as a voice note (requires OGG/Opus), not a file. */
    voice?: boolean;
  },
  creds: WhatsAppCredentials,
  options?: SendOptions
): Promise<string | null> {
  const payload: Record<string, unknown> = { id: media.mediaId };
  if (media.kind === "audio" && media.voice) payload.voice = true;
  if (media.caption && media.kind !== "audio") payload.caption = media.caption;
  if (media.kind === "document" && media.filename) payload.filename = media.filename;
  const res = await sendMessage(creds, {
    recipient_type: "individual",
    ...recipientAddress(recipient),
    ...replyContext(options),
    type: media.kind,
    [media.kind]: payload,
  });
  return sentWamid(res);
}

// ─── Template management (WABA node) ─────────────────────────────────────────

export type TemplateStatus =
  "APPROVED" | "PENDING" | "REJECTED" | "PAUSED" | "DISABLED" | (string & {});

export type TemplateCategory = "MARKETING" | "UTILITY" | "AUTHENTICATION";

/** A button attached to a template. We support the three most common types. */
export type TemplateButtonType = "QUICK_REPLY" | "URL" | "PHONE_NUMBER";

export interface TemplateButton {
  type: TemplateButtonType;
  text: string;
  /** For URL buttons. */
  url?: string;
  /** For PHONE_NUMBER buttons. */
  phoneNumber?: string;
}

export interface MessageTemplate {
  id: string;
  name: string;
  status: TemplateStatus;
  category: string;
  language: string;
  /** Optional TEXT header ("title"), with `{{n}}` placeholders left in. */
  headerText: string;
  /** The BODY component text, with `{{n}}` placeholders left in. */
  bodyText: string;
  /** Optional FOOTER text. */
  footerText: string;
  /** Buttons on the template (empty if none). */
  buttons: TemplateButton[];
  /** Number of `{{n}}` placeholders in the body — how many inputs to render. */
  variableCount: number;
  /** The header's format ("TEXT", "IMAGE", "VIDEO", "DOCUMENT", "LOCATION"),
   *  or "" when there is no header. A media header needs a file at send time. */
  headerFormat: string;
}

interface RawButton {
  type?: string;
  text?: string;
  url?: string;
  phone_number?: string;
}

interface RawComponent {
  type?: string;
  format?: string;
  text?: string;
  buttons?: RawButton[];
}

/** Pulls the display-relevant pieces out of a template's components array. */
function extractComponents(components: RawComponent[] | undefined): {
  headerText: string;
  bodyText: string;
  footerText: string;
  buttons: TemplateButton[];
  variableCount: number;
} {
  const find = (type: string) => components?.find((c) => c.type?.toUpperCase() === type);

  const header = find("HEADER");
  // Only TEXT headers carry text we can render; media headers have no `text`.
  const headerText = header?.format?.toUpperCase() === "TEXT" ? (header.text ?? "") : "";
  const bodyText = find("BODY")?.text ?? "";
  const footerText = find("FOOTER")?.text ?? "";

  const rawButtons = find("BUTTONS")?.buttons ?? [];
  const buttons: TemplateButton[] = rawButtons
    .map((b): TemplateButton | null => {
      const type = b.type?.toUpperCase();
      if (type === "QUICK_REPLY" || type === "URL" || type === "PHONE_NUMBER") {
        return {
          type,
          text: b.text ?? "",
          url: b.url,
          phoneNumber: b.phone_number,
        };
      }
      return null;
    })
    .filter((b): b is TemplateButton => b !== null);

  const matches = bodyText.match(/\{\{\s*\d+\s*\}\}/g);
  return {
    headerText,
    bodyText,
    footerText,
    buttons,
    variableCount: matches ? matches.length : 0,
  };
}

/** Lists all message templates for a WABA, with their approval status (every
 *  page — a WABA can hold far more than one page of 100). */
export async function listMessageTemplates(
  accessToken: string,
  wabaId: string
): Promise<MessageTemplate[]> {
  const data: unknown[] = [];
  let after: string | undefined;
  for (let page = 0; page < 20; page++) {
    const json = await graphFetch({
      path: `${wabaId}/message_templates`,
      accessToken,
      method: "GET",
      query: {
        fields: "id,name,status,category,language,components",
        limit: "100",
        ...(after ? { after } : {}),
      },
    });
    if (Array.isArray(json.data)) data.push(...json.data);
    const paging = json.paging as { cursors?: { after?: string }; next?: string } | undefined;
    after = paging?.next ? paging.cursors?.after : undefined;
    if (!after) break;
  }

  return data.map((raw) => {
    const t = raw as Record<string, unknown>;
    const { headerText, bodyText, footerText, buttons, variableCount } = extractComponents(
      t.components as RawComponent[] | undefined
    );
    const header = (t.components as RawComponent[] | undefined)?.find(
      (c) => c.type?.toUpperCase() === "HEADER"
    );
    return {
      id: String(t.id ?? ""),
      name: String(t.name ?? ""),
      status: String(t.status ?? "") as TemplateStatus,
      category: String(t.category ?? ""),
      language: String(t.language ?? ""),
      headerText,
      bodyText,
      footerText,
      buttons,
      variableCount,
      headerFormat: header?.format?.toUpperCase() ?? "",
    };
  });
}

/**
 * Meta's messaging limit for this number's business portfolio: how many unique
 * people it may start conversations with in a rolling 24h (templates outside
 * the window). Null = unlimited or unknown.
 */
export async function fetchMessagingLimit(creds: WhatsAppCredentials): Promise<number | null> {
  const json = await graphFetch({
    path: creds.phoneNumberId,
    accessToken: creds.accessToken,
    method: "GET",
    query: { fields: "whatsapp_business_manager_messaging_limit" },
  });
  const tier = String(json.whatsapp_business_manager_messaging_limit ?? "");
  const map: Record<string, number> = {
    TIER_50: 50,
    TIER_250: 250,
    TIER_1K: 1000,
    TIER_2K: 2000,
    TIER_10K: 10000,
    TIER_100K: 100000,
  };
  return map[tier] ?? null;
}

export interface CreateTemplateInput {
  /** Lowercase letters, digits and underscores only (Meta requirement). */
  name: string;
  category: TemplateCategory;
  /** BCP-47-ish language code, e.g. `ar` or `en_US`. */
  language: string;
  /** Optional TEXT header ("title"). Kept static (no variables) for now. */
  headerText?: string;
  /** Body text; use `{{1}}`, `{{2}}`… for variables. */
  bodyText: string;
  /** Optional short footer line. */
  footerText?: string;
  /** Optional buttons (quick-reply / URL / phone). Kept static (no variables). */
  buttons?: TemplateButton[];
  /** Example values for each body variable — Meta requires them to review. */
  bodyExamples?: string[];
}

/** Maps our button shape to the Cloud API's component button shape. */
function toApiButton(b: TemplateButton): Record<string, unknown> {
  switch (b.type) {
    case "URL":
      return { type: "URL", text: b.text, url: b.url };
    case "PHONE_NUMBER":
      return { type: "PHONE_NUMBER", text: b.text, phone_number: b.phoneNumber };
    case "QUICK_REPLY":
    default:
      return { type: "QUICK_REPLY", text: b.text };
  }
}

/**
 * Submits a new template to Meta for approval. Approval happens asynchronously
 * (minutes to hours); the returned status is usually `PENDING`.
 */
export async function createMessageTemplate(
  accessToken: string,
  wabaId: string,
  input: CreateTemplateInput
): Promise<{ id: string; status: string }> {
  // Component order matters to Meta: HEADER, BODY, FOOTER, BUTTONS.
  const components: Record<string, unknown>[] = [];
  if (input.headerText?.trim()) {
    components.push({
      type: "HEADER",
      format: "TEXT",
      text: input.headerText.trim(),
    });
  }
  components.push({
    type: "BODY",
    text: input.bodyText,
    ...(input.bodyExamples && input.bodyExamples.length > 0
      ? { example: { body_text: [input.bodyExamples] } }
      : {}),
  });
  if (input.footerText?.trim()) {
    components.push({ type: "FOOTER", text: input.footerText.trim() });
  }
  if (input.buttons && input.buttons.length > 0) {
    components.push({
      type: "BUTTONS",
      buttons: input.buttons.map(toApiButton),
    });
  }

  const json = await graphFetch({
    path: `${wabaId}/message_templates`,
    accessToken,
    body: {
      name: input.name,
      category: input.category,
      language: input.language,
      components,
    },
  });

  return { id: String(json.id ?? ""), status: String(json.status ?? "PENDING") };
}

/** Deletes a template by name (removes every language version). */
export async function deleteMessageTemplate(
  accessToken: string,
  wabaId: string,
  name: string
): Promise<void> {
  await graphFetch({
    path: `${wabaId}/message_templates`,
    accessToken,
    method: "DELETE",
    query: { name },
  });
}
