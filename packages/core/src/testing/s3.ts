import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { presignUrl, type S3Config } from "../lib/s3";

/**
 * An in-memory S3 server for tests. Like the real ones it recomputes the
 * signature from the headers it actually received, so a wrong type, size, path
 * or expiry is refused.
 */
export async function startFakeS3(pageSize = 2) {
  const objects = new Map<string, { bytes: Buffer; contentType: string }>();
  const keys = { region: "auto", accessKeyId: "test-key", secretAccessKey: "test-secret" };
  /** Responses to send before answering normally, e.g. [503]. */
  const failures: number[] = [];

  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const url = new URL(req.url!, `http://${req.headers.host}`);
    const reply = (status: number, body = "", headers: Record<string, string> = {}) => {
      res.writeHead(status, { "access-control-allow-origin": "*", ...headers }).end(body);
    };
    const refuse = (status: number, code: string) =>
      reply(status, `<Error><Code>${code}</Code></Error>`);

    const failure = failures.shift();
    if (failure) return refuse(failure, "SlowDown");
    if (req.method === "OPTIONS") {
      return reply(204, "", {
        "access-control-allow-methods": "PUT, GET",
        "access-control-allow-headers": "content-type",
      });
    }

    const query = Object.fromEntries(url.searchParams);
    const { "X-Amz-Date": date = "", "X-Amz-SignedHeaders": signed = "host" } = query;
    const now = new Date(
      date.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/, "$1-$2-$3T$4:$5:$6Z")
    );
    const expiresIn = Number(query["X-Amz-Expires"]);
    if (Number.isNaN(now.getTime())) return refuse(403, "AccessDenied");
    if (Date.now() > now.getTime() + expiresIn * 1000) return refuse(403, "ExpiredRequest");
    const expected = presignUrl(keys, {
      method: req.method!,
      url: url.origin + url.pathname,
      query: Object.fromEntries(Object.entries(query).filter(([k]) => !k.startsWith("X-Amz-"))),
      headers: Object.fromEntries(
        signed
          .split(";")
          .filter((h) => h !== "host")
          .map((h) => [h, String(req.headers[h] ?? "")])
      ),
      expiresIn,
      now,
    });
    if (new URL(expected).searchParams.get("X-Amz-Signature") !== query["X-Amz-Signature"]) {
      return refuse(403, "SignatureDoesNotMatch");
    }

    const path = decodeURIComponent(url.pathname.slice(1));
    if (query["list-type"] === "2") {
      const all = [...objects].filter(([k]) => k.startsWith(`${path}/`)).sort();
      const start = Number(query["continuation-token"] ?? 0);
      const more = start + pageSize < all.length;
      const entries = all.slice(start, start + pageSize).map(([k, o]) => {
        const key = k.slice(path.length + 1).replace(/&/g, "&amp;");
        return `<Contents><Key>${key}</Key><Size>${o.bytes.byteLength}</Size></Contents>`;
      });
      const next = more ? `<NextContinuationToken>${start + pageSize}</NextContinuationToken>` : "";
      return reply(
        200,
        `<ListBucketResult><IsTruncated>${more}</IsTruncated>${entries.join("")}${next}</ListBucketResult>`
      );
    }
    if (req.method === "PUT") {
      objects.set(path, {
        bytes: Buffer.concat(chunks),
        contentType: req.headers["content-type"] ?? "",
      });
      return reply(200);
    }
    if (req.method === "DELETE") {
      objects.delete(path);
      return reply(204);
    }
    const object = objects.get(path);
    if (!object) return refuse(404, "NoSuchKey");
    res.writeHead(200, {
      "content-type": object.contentType,
      "content-length": object.bytes.byteLength,
    });
    res.end(req.method === "HEAD" ? undefined : object.bytes);
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const config: S3Config = {
    ...keys,
    endpoint: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
  };
  return {
    config,
    /** `<bucket>/<key>` → object. */
    objects,
    failures,
    /** The settings the app reads, optionally as the copy script's source. */
    env: (prefix = "") => ({
      [`${prefix}S3_ENDPOINT`]: config.endpoint,
      [`${prefix}S3_REGION`]: config.region,
      [`${prefix}S3_ACCESS_KEY_ID`]: config.accessKeyId,
      [`${prefix}S3_SECRET_ACCESS_KEY`]: config.secretAccessKey,
    }),
    close: () =>
      new Promise<unknown>((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      }),
  };
}
