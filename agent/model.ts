import { createHash } from "node:crypto";
import { ChatOpenAI } from "@langchain/openai";

/**
 * The one place the LLM provider is configured. Swapping to `ChatAnthropic`
 * later only touches this module.
 *
 * Default is a GPT-6 reasoning model (Luna): it plans before answering, which
 * the booking flow needs, at a fraction of gpt-4o's cost and with a far larger
 * context window. Reasoning models don't take a `temperature` (they reject a
 * non-default value), so we only set temperature for the older non-reasoning
 * models and instead pass a `reasoning.effort` dial for the 5.x/6.x/o-series.
 */

export const DEFAULT_MODEL = "gpt-6-luna";

/** OpenAI reasoning effort levels. Higher = more thinking → smarter but slower
 *  and more output tokens (reasoning tokens are billed as output). `medium` is
 *  a good default for the booking agent.
 *  gpt-5.x: none|minimal|low|medium|high|xhigh.
 *  gpt-6.x: none|low|medium|high|xhigh|max — `minimal` is REJECTED (400). */
export type ReasoningEffort = "none" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max";

/** gpt-5+/gpt-6+ and the o-series are reasoning models; gpt-4o / gpt-4.1 are not. */
function isReasoningModel(model: string): boolean {
  return /^(gpt-([5-9]|\d{2,})|o\d)/i.test(model);
}

/** gpt-6 dropped `minimal` (live-verified: "unsupported_value"); map it to the
 *  nearest supported level so a stale env value can't take the agent down. */
function normalizeEffort(model: string, effort: ReasoningEffort): ReasoningEffort {
  if (effort === "minimal" && !/^gpt-5/i.test(model)) return "low";
  return effort;
}

/**
 * Prompt-cache WRITE tokens of one Responses-API call (gpt-6+: billed at 1.25x
 * input, reported as `usage.input_tokens_details.cache_write_tokens`, a subset
 * of input_tokens). LangChain's usage_metadata drops this field, but the
 * streamed path copies the raw `usage` into response_metadata — which is why
 * createModel forces `streaming: true`.
 */
export function cacheWriteTokensOf(msg: { response_metadata?: unknown }): number {
  const usage = (msg.response_metadata as
    | { usage?: { input_tokens_details?: { cache_write_tokens?: number } } }
    | undefined)?.usage;
  return usage?.input_tokens_details?.cache_write_tokens ?? 0;
}

export interface ModelOptions {
  /** OpenAI `prompt_cache_key`: requests sharing it are routed to the same cache,
   *  which raises the hit rate on the shared static prefix (one key per clinic
   *  + prompt variant). */
  cacheKey?: string;
  /** Override the reasoning effort (e.g. "low" for background summarization). */
  effort?: ReasoningEffort;
}

/** OpenAI rejects a `prompt_cache_key` longer than this. */
const CACHE_KEY_MAX = 64;

/** The key as is when it fits, else a stable hash of it (same key → same hash,
 *  so requests still share a cache). */
function cacheKeyFor(key: string): string {
  if (key.length <= CACHE_KEY_MAX) return key;
  return createHash("sha256").update(key).digest("base64url"); // 43 chars
}

export function createModel(opts: ModelOptions = {}) {
  const model = process.env.OPENAI_MODEL ?? DEFAULT_MODEL;

  const base = {
    model,
    apiKey: process.env.OPENAI_API_KEY,
    ...(opts.cacheKey && { promptCacheKey: cacheKeyFor(opts.cacheKey) }),
    // Surface token usage on streamed runs so `on_chat_model_end` carries
    // `usage_metadata` (needed to meter cost per reply). For reasoning models
    // output_tokens already includes the (hidden) reasoning tokens.
    streamUsage: true,
    // Always stream, even under invoke(): only the streamed Responses path keeps
    // the raw usage (with cache_write_tokens) on response_metadata — see
    // cacheWriteTokensOf. The aggregated final message is the same either way.
    streaming: true,
  };

  if (isReasoningModel(model)) {
    const effort = normalizeEffort(
      model,
      opts.effort ?? ((process.env.OPENAI_REASONING_EFFORT ?? "medium") as ReasoningEffort)
    );
    // Reasoning + function tools require the Responses API on gpt-5.6/gpt-6 — Chat
    // Completions rejects that combination (which the agent always needs, since
    // it calls tools). `reasoning.effort` is honored here.
    // The cast: the installed openai SDK types predate gpt-6's `max` level; the
    // value is passed through to the API unchanged.
    return new ChatOpenAI({
      ...base,
      reasoning: { effort: effort as Exclude<ReasoningEffort, "max"> },
      useResponsesApi: true,
    });
  }

  return new ChatOpenAI({ ...base, temperature: 0 });
}
