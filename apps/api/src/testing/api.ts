import "reflect-metadata";
import { request as httpRequest, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import type { Type } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import type { Request } from "express";
import { ROOT_DOMAIN } from "@clinica/core/lib/clinic-url";
import { loadCurrentUser } from "@clinica/core/lib/auth-context";
import { assertTestDatabase, type TestClinic } from "@clinica/core/testing/db";
import { AppModule } from "../app.module";
import { configureApp } from "../bootstrap";
import { CookieSessionService, SessionService } from "../modules/auth/session.service";

/** Signs in whoever `x-test-user` names, else falls back to the real cookie. */
class FakeSessions extends CookieSessionService {
  override async verify(req: Request) {
    const id = req.headers["x-test-user"];
    return typeof id === "string" ? loadCurrentUser(id, "") : super.verify(req);
  }
}

export interface Call {
  user?: string;
  clinic?: TestClinic;
  method?: string;
  headers?: Record<string, string>;
  body?: string | Buffer;
}

interface TestApiOptions {
  controllers?: Type[];
  /** Also run the queued jobs. Only in jobs.test.ts: sweeps act on every clinic in the
   *  database, including those of test files running at the same time. */
  jobs?: boolean;
}

/** The whole API on a free port, against the test database. */
export async function startTestApi({ controllers = [], jobs = false }: TestApiOptions = {}) {
  assertTestDatabase();
  process.env.JOBS_ENABLED = String(jobs);
  process.env.REDIS_PREFIX ??= `test-${process.pid}-${Date.now()}`;
  const module = await Test.createTestingModule({ imports: [AppModule], controllers })
    .overrideProvider(SessionService)
    .useValue(new FakeSessions())
    .compile();
  const app = module.createNestApplication<NestExpressApplication>({ logger: false });
  configureApp(app);
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;

  // node:http rather than fetch, which refuses to set Host.
  function open(path: string, { user, clinic, method = "GET", headers, body }: Call = {}) {
    return new Promise<IncomingMessage>((resolve, reject) => {
      const req = httpRequest(
        {
          host: "127.0.0.1",
          port,
          path: `/api/${path}`,
          method,
          headers: {
            host: clinic ? `${clinic.slug}.${ROOT_DOMAIN}` : ROOT_DOMAIN,
            ...(user && { "x-test-user": user }),
            ...(typeof body === "string" && { "content-type": "application/json" }),
            ...headers,
          },
        },
        resolve
      );
      req.on("error", reject);
      req.end(body);
    });
  }

  return {
    app,
    /** The raw response, for streams. */
    open,
    async call(path: string, options?: Call) {
      const res = await open(path, options);
      let text = "";
      for await (const chunk of res) text += chunk;
      return { status: res.statusCode!, body: JSON.parse(text || "{}") as Record<string, unknown> };
    },
    close: () => app.close(),
  };
}
export type TestApi = Awaited<ReturnType<typeof startTestApi>>;
