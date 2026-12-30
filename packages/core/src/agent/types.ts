import type { Role, Channel } from "@prisma/client";

/**
 * Per-request identity the agent acts on behalf of. Every tool authorizes
 * against this — the agent can only ever do what this actor is allowed to do.
 *
 * `role` is the effective role driving tool selection:
 *   - PATIENT → an identified patient (web always; WhatsApp when the phone
 *     matches a profile) — the only role with action tools.
 *   - DOCTOR | ADMIN | STAFF → an identified team member; info-only tools (they
 *     have no assistant of their own — see getToolsForRole).
 *   - null → an unknown WhatsApp contact (info-only tools, no actions).
 */
export interface AgentContext {
  actorId: string | null;
  role: Role | null;
  /** The clinic (tenant) this conversation belongs to; scopes every tool. */
  clinicId: string;
  /** The clinic's URL slug — used to build public links (e.g. the register page). */
  clinicSlug: string;
  /**
   * The contact's WhatsApp number (wa_id, e.g. "201014443991"), or null on web.
   * Used to prefill the register link so the phone matches their WhatsApp number.
   */
  contactPhone: string | null;
  channel: Channel;
  conversationId: string;
  sessionId: string;
  /** Display name used to greet the contact. */
  actorName: string;
  /** The AI employee on shift for this reply (name + persona), set by
   *  `generateAgentReply` — which never runs the agent without one. */
  agent?: AgentPersona | null;
  /** Where that agent sits — routing, branch scope. Set with `agent`. */
  seat?: AgentSeat | null;
  /** The clinic WhatsApp number this reply goes out from (and the inbound came
   *  in on) — it picks the agent and scopes its memory. Null on web. */
  numberId?: string | null;
  /**
   * Set when a clinic MEMBER is talking to the team assistant (#89) — from their
   * own WhatsApp or the dashboard bubble. Switches the agent to the staff prompt
   * and tool set; every tool authorizes against this (permissions, branch scope,
   * own-doctor). Absent on every patient/contact conversation.
   */
  staff?: StaffActor;
  /**
   * The conversation-memory block (#29) — live patient snapshot, long-term
   * profile and the latest summary segments — appended at the END of the system
   * prompt (after the cacheable static part). Built by the runner; absent for
   * the team assistant.
   */
  memory?: string;
}

/** The team member the assistant acts for, and exactly what they may do. */
export interface StaffActor {
  /** ClinicMember id. */
  memberId: string;
  role: "ADMIN" | "STAFF" | "DOCTOR";
  /** Permission keys (lib/permissions) — all for ADMIN, the role's for STAFF,
   *  none for DOCTOR (a doctor acts on their own appointments only). */
  permissions: string[];
  /** Branch scope: null = every branch (ADMIN / unrestricted STAFF / DOCTOR). */
  branchIds: string[] | null;
  /** The Doctor row of a DOCTOR member; null otherwise. */
  doctorId: string | null;
}

/** The identity an AI employee speaks with — see AiAgent in the schema. */
export interface AgentPersona {
  id: string;
  name: string;
  jobTitle: string | null;
  /** Clinic-written tone/style instructions; may be empty. */
  persona: string;
  /** The agent's own instructions (same five fields as ClinicAiProfile). They
   *  extend the clinic's and win where they differ; empty fields add nothing. */
  instructions: AgentInstructions;
}

export interface AgentInstructions {
  about: string;
  rules: string;
  restrictions: string;
  workflow: string;
  specialCases: string;
}

/**
 * Where the agent answering this reply sits (server/services/agentRouting.ts):
 *   general   — a CLINIC agent (a number with no agent of its own, or web).
 *   number    — a NUMBERS agent of the number the message came to.
 *   reception — branch routing's front desk: answers, routes, never books.
 *   branch    — branch routing: the agent of the branch the chat is with.
 */
export interface AgentSeat {
  kind: "general" | "number" | "reception" | "branch";
  /** The branch this agent works for (a branch agent's branch, or the branch
   *  of a number agent's number); null = the whole clinic. */
  homeBranch: { id: string; name: string } | null;
  /** true = may act and read records for homeBranch only (OWN_BRANCH). */
  ownBranchOnly: boolean;
  /** Branch routing is on for this reply: the agent can hand the patient to
   *  another branch (or back to reception) with transfer_to_branch. */
  routing: boolean;
  /** Set on the turn a patient was just handed over: who handed them, and why. */
  handoff?: { fromName: string; note: string | null } | null;
}

/**
 * One tool invocation, captured during a run and persisted on the AGENT
 * message so the web chat can re-render its rich card after reload.
 * `id` links the AIMessage tool_call to its ToolMessage when rebuilding history.
 */
export interface ToolCallRecord {
  id: string;
  name: string;
  args: Record<string, unknown>;
  result: unknown;
  status: "ok" | "error";
}

/**
 * Voice-note metadata (issue #49), attached to `Message.metadata.voice`. The
 * audio bytes live in Supabase Storage at `storagePath`; the transcript is kept
 * here so a message is transcribed exactly once and history reads never re-hit
 * the audio. Present on USER voice messages, and on AGENT messages when the
 * clinic replied with synthesized speech.
 */
export interface VoiceMessageMetadata {
  /** Object path in the patient-media bucket (not a URL — signed on demand). */
  storagePath: string;
  mimeType: string;
  /** Audio length in seconds; null when it couldn't be determined. */
  durationSec: number | null;
  /** Empty on an AGENT (TTS) message or a failed transcription. */
  transcript: string;
  /** Model that produced (STT) or spoke (TTS) this audio. */
  model: string;
  /** "transcribing" = a staff voice note whose transcript is still on its way. */
  status: "transcribed" | "failed" | "spoken" | "transcribing";
}

/**
 * A downloadable media attachment a patient sent over WhatsApp, archived to the
 * private bucket so the clinic keeps a record independent of WhatsApp (the bytes
 * live at `storagePath`; the DB only points at them). Only `image` is ever read
 * by the agent — and only when the clinic enabled image analysis: the one-time
 * vision description then lives in `analysis`, so the image is never re-read and
 * every later turn reuses that text. All other kinds are archive-only.
 */
export interface MediaAttachmentMetadata {
  kind: "image" | "video" | "audio" | "document" | "sticker";
  /** Object path in the patient-media bucket (not a URL — signed on demand).
   *  Absent while `remote`: the file is still only on WhatsApp. */
  storagePath?: string;
  /** Not stored by us yet (imported history, media sent from the clinic's
   *  phone): staff download it on demand — through Evolution, from WhatsApp —
   *  and it's stored then. */
  remote?: true;
  mimeType: string;
  /** Original filename, for documents. */
  filename?: string;
  /** Caption the patient attached to the media, if any. */
  caption?: string;
  /** Byte length of the stored object. */
  sizeBytes?: number;
  /** Intrinsic pixel dimensions of an image, when known (staff-sent images) —
   *  lets the UI reserve exact space and avoid layout shift. */
  width?: number;
  height?: number;
  /**
   * The one-time vision description of an image (Arabic), reused on every later
   * turn so the image is transcribed-to-text exactly once. Present only on an
   * `image` the agent was allowed to read; absent when analysis was off.
   */
  analysis?: string;
  /** Model that produced `analysis` (snapshot for the record). */
  analysisModel?: string;
  /**
   * OCR/vision extraction produced for the call-centre team when the clinic runs
   * images in EXTRACT-ONLY mode (imageAutoReplyEnabled = false). Deliberately a
   * SEPARATE field from `analysis`: it is shown in the admin inbox so a human can
   * read a hard-to-read prescription, but is NOT injected into the agent context
   * by `toPrior`, so the agent never auto-answers an extract-only image.
   */
  extraction?: string;
  /** Model that produced `extraction` (snapshot for the record). */
  extractionModel?: string;
}

/**
 * A structured (non-file) WhatsApp message — a shared location, contact card, or
 * catalog order. There are no bytes to store, so the raw payload is kept here for
 * the record and a human-readable summary is the message content. Archive-only:
 * the agent never acts on these; a human is escalated.
 */
export interface StructuredMessageMetadata {
  kind: "location" | "contacts" | "order";
  /** The raw Cloud API sub-object (location/contacts/order), kept verbatim. */
  data: unknown;
}

export interface AgentMessageMetadata {
  toolCalls?: ToolCallRecord[];
  voice?: VoiceMessageMetadata;
  /** A downloadable media attachment (image/video/document/sticker/audio). */
  media?: MediaAttachmentMetadata;
  /** A structured message (location/contacts/order). */
  structured?: StructuredMessageMetadata;
  /** The patient's emoji reaction to THIS message (WhatsApp), shown as a chip on
   *  the bubble. Latest reaction wins; cleared when the patient removes it. */
  reaction?: string;
}

/**
 * Token usage for a single agent turn, summed across the (possibly several) LLM
 * calls a ReAct turn makes. Fed to the credit service to compute + charge cost.
 * `model` is the model name the provider actually billed, snapshotted per turn.
 */
export interface TokenUsage {
  /** All input tokens, INCLUDING the cached share below. */
  promptTokens: number;
  completionTokens: number;
  /** Input tokens read from OpenAI's prompt cache (billed ~0.1x input). */
  cachedInputTokens: number;
  /** Input tokens WRITTEN to the prompt cache (gpt-6+: billed 1.25x input).
   *  Also a subset of promptTokens, disjoint from cachedInputTokens. Absent /
   *  0 for models that don't bill cache writes. */
  cacheWriteTokens?: number;
  totalTokens: number;
  model: string;
}
