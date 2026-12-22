import type { NestExpressApplication } from "@nestjs/platform-express";

/** What the real server and the test one must have in common. */
export function configureApp(app: NestExpressApplication) {
  app.setGlobalPrefix("api");
  app.disable("x-powered-by");
  // WhatsApp events carry thumbnails and quoted messages; the default is 100 kB.
  app.useBodyParser("json", { limit: "5mb" });
}
