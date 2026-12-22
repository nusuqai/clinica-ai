import "reflect-metadata";
import { ConsoleLogger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { loadEnv } from "./config/env";
import { configureApp } from "./configure-app";

// Timestamps are stored without a time zone and mean UTC, as on Vercel today.
process.env.TZ = "UTC";

async function bootstrap() {
  const env = loadEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger({ json: env.NODE_ENV === "production" }),
  });
  configureApp(app);
  app.enableShutdownHooks();
  await app.listen(env.API_PORT);
}

bootstrap().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
