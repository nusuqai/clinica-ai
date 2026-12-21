import "reflect-metadata";
import assert from "node:assert/strict";
import { request as httpRequest } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { Body, Controller, Get, Post, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Request } from "express";
import { z } from "zod";
import { ROOT_DOMAIN } from "@clinica/core/lib/clinic-url";
import {
  assertTestDatabase,
  makeClinic,
  makeMember,
  makeProfile,
  type TestClinic,
} from "@clinica/core/testing/db";
import { AppModule } from "../app.module";
import { ZodPipe } from "../common/zod.pipe";
import { PlatformAdmin, Public, RequirePermission, SignedIn } from "./access.decorators";
import { SessionService } from "./session.service";

@Controller("probe")
class ProbeController {
  @Get("undeclared") undeclared() {
    return { leaked: true };
  }
  @Get("platform") @PlatformAdmin() platform() {
    return { ok: true };
  }
  @Get("signed-in") @SignedIn() signedIn() {
    return { ok: true };
  }
  @Post("patients") @RequirePermission("patients") patients() {
    return { ok: true };
  }
  @Post("echo") @Public() echo(
    @Body(new ZodPipe(z.object({ n: z.number("رقم غير صالح") }))) body: { n: number }
  ) {
    return body;
  }
  @Get("boom") @Public() boom() {
    throw new Error("secret detail");
  }
}

/** Signs in whoever `x-test-user` names; everything after that is the real thing. */
class FakeSessions extends SessionService {
  async verify(req: Request) {
    const id = req.headers["x-test-user"];
    return typeof id === "string" ? { id, email: "" } : null;
  }
}

let app: INestApplication;
let port: number;
let a: TestClinic;
let b: TestClinic;

before(async () => {
  assertTestDatabase();
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [ProbeController],
  })
    .overrideProvider(SessionService)
    .useValue(new FakeSessions())
    .compile();
  app = module.createNestApplication({ logger: false });
  app.setGlobalPrefix("api");
  await app.listen(0, "127.0.0.1");
  port = (app.getHttpServer().address() as AddressInfo).port;
  [a, b] = await Promise.all([makeClinic(), makeClinic()]);
});
after(() => app.close());

interface Call {
  user?: string;
  clinic?: TestClinic;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}
// node:http rather than fetch, which refuses to set Host.
function call(path: string, { user, clinic, method = "GET", headers, body }: Call = {}) {
  return new Promise<{ status: number; body: Record<string, unknown> }>((resolve, reject) => {
    const req = httpRequest(
      {
        host: "127.0.0.1",
        port,
        path: `/api/${path}`,
        method,
        headers: {
          host: clinic ? `${clinic.slug}.${ROOT_DOMAIN}` : ROOT_DOMAIN,
          ...(user && { "x-test-user": user }),
          ...(body && { "content-type": "application/json" }),
          ...headers,
        },
      },
      (res) => {
        let text = "";
        res.on("data", (c) => (text += c));
        res.on("end", () => resolve({ status: res.statusCode!, body: JSON.parse(text) }));
      }
    );
    req.on("error", reject);
    req.end(body);
  });
}

test("health is public and reaches the database", async () => {
  assert.equal((await call("health")).status, 200);
  assert.equal((await call("health/ready")).status, 200);
});

test("a route without an access rule is refused, even for an admin", async () => {
  const admin = await makeMember(a.id, { role: "ADMIN" });
  const res = await call("probe/undeclared", { user: admin.id, clinic: a });
  assert.equal(res.status, 500);
  assert.equal(res.body.leaked, undefined);
});

test("me: 401 signed out, 200 at home, 403 at another clinic, 404 off any clinic", async () => {
  const admin = await makeMember(a.id, { role: "ADMIN" });
  assert.equal((await call("me", { clinic: a })).status, 401);
  assert.equal((await call("me", { user: admin.id })).status, 404);
  assert.equal((await call("me", { user: admin.id, clinic: b })).status, 403);
  const res = await call("me", { user: admin.id, clinic: a });
  assert.equal(res.status, 200);
  assert.equal((res.body.clinic as { id: string }).id, a.id);
});

test("the proxy's forwarded host wins; a client-sent slug header is ignored", async () => {
  const admin = await makeMember(a.id, { role: "ADMIN" });
  const forwarded = { "x-forwarded-host": `${a.slug}.${ROOT_DOMAIN}` };
  assert.equal((await call("me", { user: admin.id, headers: forwarded })).status, 200);
  const spoofed = { "x-clinic-slug": a.slug };
  assert.equal((await call("me", { user: admin.id, clinic: b, headers: spoofed })).status, 403);
});

test("permissions gate the route", async () => {
  const yes = await makeMember(a.id, { role: "STAFF", permissions: ["patients"] });
  const no = await makeMember(a.id, { role: "STAFF", permissions: ["offers"] });
  const post = (user: string) => call("probe/patients", { user, clinic: a, method: "POST" });
  assert.equal((await post(yes.id)).status, 201);
  assert.equal((await post(no.id)).status, 403);
});

test("writes from another clinic's page are refused", async () => {
  const admin = await makeMember(a.id, { role: "ADMIN" });
  const post = (origin: string) =>
    call("probe/patients", { user: admin.id, clinic: a, method: "POST", headers: { origin } });
  assert.equal((await post(`http://${a.slug}.${ROOT_DOMAIN}`)).status, 201);
  assert.equal((await post(`http://${b.slug}.${ROOT_DOMAIN}`)).status, 403);
  assert.equal((await post("null")).status, 403);
});

test("the platform console is closed to clinic admins", async () => {
  const clinicAdmin = await makeMember(a.id, { role: "ADMIN" });
  const platformAdmin = await makeProfile({ isPlatformAdmin: true });
  assert.equal((await call("probe/platform", { user: clinicAdmin.id })).status, 403);
  assert.equal((await call("probe/platform", { user: platformAdmin.id })).status, 200);
  assert.equal((await call("probe/signed-in", { user: clinicAdmin.id })).status, 200);
});

test("errors are { error }, validated input is explained, internals are hidden", async () => {
  const echo = (body: string) => call("probe/echo", { method: "POST", body });
  assert.deepEqual((await echo('{"n":1}')).body, { n: 1 });
  assert.deepEqual(await echo('{"n":"x"}'), { status: 400, body: { error: "رقم غير صالح" } });
  assert.equal((await echo("{bad")).status, 400);
  const boom = await call("probe/boom");
  assert.equal(boom.status, 500);
  assert.doesNotMatch(JSON.stringify(boom.body), /secret/);
  assert.equal((await call("nope")).status, 404);
});
