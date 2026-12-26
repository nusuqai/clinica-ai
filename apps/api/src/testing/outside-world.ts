/**
 * Stands in for the services the API calls with `fetch`: OpenAI, Meta and the Evolution
 * (WhatsApp Web) server. Requests to S3_ENDPOINT go through, for tests that start a fake
 * one. Anything else fails, so no test can reach the internet.
 */
export interface SentMessage {
  instance: string;
  number: string;
  /** The text, or a file's caption. */
  text: string;
  /** A file's or voice note's content. */
  file?: string;
  /** The WhatsApp id of the message it quotes. */
  quotes?: string;
}

export const outside = {
  /** WhatsApp messages sent to patients, in order. */
  sent: [] as SentMessage[],
  /** The conversation text of every request to the model. */
  prompts: [] as string[],
  /** What the model answers, given its prompt. */
  answer: async (_prompt: string): Promise<string> => "أهلاً",
  /** Return false to have a WhatsApp send fail. */
  sendWorks: (_message: SentMessage): boolean => true,
  /** What a recording says. */
  transcribe: async (): Promise<string> => "transcript",
  /** Other Evolution calls: `GET /instance/…`, `POST /chat/…`. */
  evolution: async (_path: string, _body: Record<string, unknown>): Promise<unknown> => ({}),
  /** Reads from Meta: `/v23.0/<account>/message_templates`. */
  meta: async (_path: string, _token: string | null): Promise<unknown> => ({}),
  /** Changes on Meta: `POST` a template or a message, `DELETE` a template. */
  metaWrite: async (_method: string, _url: URL, _body: Record<string, unknown>) => ({}) as unknown,
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });

let sentCount = 0;
const realFetch = globalThis.fetch;

globalThis.fetch = async (input, init) => {
  const request = new Request(input, init);
  const url = new URL(request.url);
  // Without a fake S3 the two share the address that answers nothing.
  const isEvolution = url.origin === process.env.EVOLUTION_API_URL;
  if (url.origin === process.env.S3_ENDPOINT && !isEvolution) return realFetch(input, init);
  if (url.href === "https://api.openai.com/v1/audio/transcriptions") {
    return json({ text: await outside.transcribe() });
  }
  if (url.origin === "https://graph.facebook.com" && request.method === "GET") {
    return json(await outside.meta(url.pathname, request.headers.get("authorization")));
  }
  const body = JSON.parse((await request.text()) || "{}") as Record<string, unknown>;

  if (url.origin === "https://graph.facebook.com") {
    return json(await outside.metaWrite(request.method, url, body));
  }
  if (isEvolution) {
    if (!/^\/message\/send(Text|Media|WhatsAppAudio)\//.test(url.pathname)) {
      return json(await outside.evolution(url.pathname, body));
    }
    const file = body.media ?? body.audio;
    const quoted = body.quoted as { key: { id: string } } | undefined;
    const message: SentMessage = {
      instance: decodeURIComponent(url.pathname.split("/").at(-1)!),
      number: String(body.number),
      text: String(body.text ?? body.caption ?? ""),
      ...(file ? { file: Buffer.from(String(file), "base64").toString() } : {}),
      ...(quoted ? { quotes: quoted.key.id } : {}),
    };
    if (!outside.sendWorks(message)) return json({ response: { message: "down" } }, 500);
    outside.sent.push(message);
    return json({ key: { id: `sent-${process.pid}-${++sentCount}` } });
  }
  if (url.href === "https://api.openai.com/v1/responses") {
    const prompt = JSON.stringify(body.input);
    outside.prompts.push(prompt);
    return modelStream(await outside.answer(prompt));
  }
  throw new Error(`Unexpected request in a test: ${request.method} ${url.origin}${url.pathname}`);
};

/** OpenAI's Responses API, as the events it streams for a plain text answer. */
function modelStream(text: string): Response {
  const item = { type: "message", id: "msg_1", role: "assistant", status: "completed" };
  const part = { type: "output_text", text, annotations: [] };
  const response = { id: "resp_1", object: "response", created_at: 0, model: "test", output: [] };
  const at = { output_index: 0, content_index: 0, item_id: item.id };
  const events = [
    { type: "response.created", response: { ...response, status: "in_progress" } },
    { type: "response.output_item.added", output_index: 0, item: { ...item, content: [] } },
    { type: "response.content_part.added", ...at, part: { ...part, text: "" } },
    { type: "response.output_text.delta", ...at, delta: text },
    { type: "response.output_text.done", ...at, text },
    { type: "response.output_item.done", output_index: 0, item: { ...item, content: [part] } },
    {
      type: "response.completed",
      response: {
        ...response,
        status: "completed",
        output: [{ ...item, content: [part] }],
        usage: {
          input_tokens: 10,
          output_tokens: 5,
          total_tokens: 15,
          input_tokens_details: { cached_tokens: 0 },
          output_tokens_details: { reasoning_tokens: 0 },
        },
      },
    },
  ];
  const stream = events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join("");
  return new Response(stream, { headers: { "content-type": "text/event-stream" } });
}
