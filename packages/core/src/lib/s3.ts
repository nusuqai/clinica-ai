import "#server-only";
import { createHash, createHmac } from "node:crypto";

/**
 * A small S3 client: the few object operations we need, for any S3-compatible
 * provider (Cloudflare R2, AWS S3, Supabase Storage's S3 endpoint).
 *
 * Every request, ours or a browser's, is a presigned URL (AWS Signature V4 in
 * the query string). `s3.test.ts` checks the signature against AWS's example.
 */

export interface S3Config {
  /** Provider endpoint without the bucket, e.g. `https://<account>.r2.cloudflarestorage.com`. */
  endpoint: string;
  /** `auto` for R2, the real region elsewhere. */
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export interface S3Object {
  size: number;
  contentType: string;
}

const hmac = (key: string | Buffer, data: string) =>
  createHmac("sha256", key).update(data).digest();
const sha256 = (data: string) => createHash("sha256").update(data).digest("hex");

/** RFC 3986 encoding, which AWS requires; encodeURIComponent leaves `!'()*`. */
const encode = (s: string) =>
  encodeURIComponent(s).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );

/**
 * Signs one request. Headers given here become part of the signature: the
 * provider refuses the request unless the client sends exactly these values.
 */
export function presignUrl(
  config: Omit<S3Config, "endpoint">,
  request: {
    method: string;
    /** Absolute URL, path already encoded, without a query. */
    url: string;
    query?: Record<string, string>;
    headers?: Record<string, string>;
    expiresIn: number;
    now?: Date;
  }
): string {
  const url = new URL(request.url);
  const time = (request.now ?? new Date()).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const day = time.slice(0, 8);
  const scope = `${day}/${config.region}/s3/aws4_request`;

  const headers = Object.entries({ ...request.headers, host: url.host })
    .map(([name, value]) => [name.toLowerCase(), value.trim()] as const)
    .sort(([a], [b]) => (a < b ? -1 : 1));
  const signedHeaders = headers.map(([name]) => name).join(";");

  const query = Object.entries({
    ...request.query,
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${config.accessKeyId}/${scope}`,
    "X-Amz-Date": time,
    "X-Amz-Expires": String(request.expiresIn),
    "X-Amz-SignedHeaders": signedHeaders,
  })
    .map(([name, value]) => [encode(name), encode(value)] as const)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([name, value]) => `${name}=${value}`)
    .join("&");

  const canonical = [
    request.method,
    url.pathname,
    query,
    ...headers.map(([name, value]) => `${name}:${value}`),
    "",
    signedHeaders,
    "UNSIGNED-PAYLOAD",
  ].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", time, scope, sha256(canonical)].join("\n");

  const key = [config.region, "s3", "aws4_request"].reduce<Buffer>(
    hmac,
    hmac(`AWS4${config.secretAccessKey}`, day)
  );
  const signature = createHmac("sha256", key).update(toSign).digest("hex");
  return `${url.origin}${url.pathname}?${query}&X-Amz-Signature=${signature}`;
}

const ATTEMPTS = 3;
const TIMEOUT_MS = 60_000;

const xmlText = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, n) =>
      String.fromCodePoint(parseInt(n, hex ? 16 : 10))
    )
    .replace(/&amp;/g, "&");

export class S3 {
  constructor(private readonly config: S3Config) {}

  /** A URL that allows exactly one operation on one object until it expires. */
  presign(
    method: string,
    bucket: string,
    key: string,
    options: { expiresIn: number; headers?: Record<string, string>; query?: Record<string, string> }
  ): string {
    const segments = key.split("/");
    // The URL would resolve these, and reach a file outside the folder the key names.
    if (segments.some((s) => s === "." || s === "..")) throw new Error("invalid object key");
    const path = [bucket, ...segments].map(encode).join("/");
    const url = `${this.config.endpoint.replace(/\/+$/, "")}/${path}`;
    return presignUrl(this.config, { method, url, ...options });
  }

  async put(bucket: string, key: string, body: Uint8Array, contentType: string): Promise<void> {
    const res = await this.send("PUT", bucket, key, {
      body,
      headers: { "content-type": contentType },
    });
    await this.expectOk(res, "PUT", key);
  }

  /** The object's bytes, or null when it doesn't exist. */
  async get(bucket: string, key: string): Promise<(S3Object & { bytes: Buffer }) | null> {
    const res = await this.send("GET", bucket, key);
    if (res.status === 404) return null;
    await this.expectOk(res, "GET", key);
    const bytes = Buffer.from(await res.arrayBuffer());
    return { bytes, size: bytes.byteLength, contentType: contentTypeOf(res) };
  }

  /** The object's size and type, or null when it doesn't exist. */
  async head(bucket: string, key: string): Promise<S3Object | null> {
    const res = await this.send("HEAD", bucket, key);
    if (res.status === 404) return null;
    await this.expectOk(res, "HEAD", key);
    return { size: Number(res.headers.get("content-length")), contentType: contentTypeOf(res) };
  }

  /** Deleting an object that doesn't exist succeeds. */
  async delete(bucket: string, key: string): Promise<void> {
    const res = await this.send("DELETE", bucket, key);
    if (res.status !== 404) await this.expectOk(res, "DELETE", key);
  }

  /** Every object in the bucket: key → size. */
  async list(bucket: string): Promise<Map<string, number>> {
    const objects = new Map<string, number>();
    let token: string | undefined;
    do {
      const res = await this.send("GET", bucket, "", {
        query: { "list-type": "2", ...(token ? { "continuation-token": token } : {}) },
      });
      await this.expectOk(res, "LIST", bucket);
      const xml = await res.text();
      if (!xml.includes("<ListBucketResult")) throw new Error(`S3 LIST ${bucket}: not a listing`);
      for (const [, entry] of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
        const key = entry.match(/<Key>([\s\S]*?)<\/Key>/)?.[1];
        const size = entry.match(/<Size>(\d+)<\/Size>/)?.[1];
        if (key === undefined || size === undefined) {
          throw new Error(`S3 LIST ${bucket}: unreadable entry`);
        }
        objects.set(xmlText(key), Number(size));
      }
      const next = xml.match(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/)?.[1];
      token = next && xmlText(next);
      if (!token && /<IsTruncated>true</.test(xml)) {
        throw new Error(`S3 LIST ${bucket}: listing is cut short`);
      }
    } while (token);
    return objects;
  }

  /** Sends a request, retrying network errors and 5xx (all operations are repeatable). */
  private async send(
    method: string,
    bucket: string,
    key: string,
    options: {
      body?: Uint8Array;
      headers?: Record<string, string>;
      query?: Record<string, string>;
    } = {}
  ): Promise<Response> {
    const { body, headers, query } = options;
    // A bucket itself has no trailing slash.
    const url = key
      ? this.presign(method, bucket, key, { expiresIn: 300, headers, query })
      : presignUrl(this.config, {
          method,
          url: `${this.config.endpoint.replace(/\/+$/, "")}/${encode(bucket)}`,
          query,
          expiresIn: 300,
        });
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await fetch(url, {
          method,
          // Unsigned: ask for the stored bytes, never a compressed copy.
          headers: { ...headers, "accept-encoding": "identity" },
          body: body as BodyInit | undefined,
          cache: "no-store",
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (res.status < 500 || attempt === ATTEMPTS) return res;
        await res.body?.cancel();
      } catch (err) {
        if (attempt === ATTEMPTS) throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
    }
  }

  private async expectOk(res: Response, method: string, key: string): Promise<void> {
    if (res.ok) return;
    const code = (await res.text()).match(/<Code>([^<]*)<\/Code>/)?.[1] ?? "";
    throw new Error(`S3 ${method} ${key} failed: ${res.status} ${code}`.trim());
  }
}

const contentTypeOf = (res: Response) =>
  res.headers.get("content-type") ?? "application/octet-stream";
