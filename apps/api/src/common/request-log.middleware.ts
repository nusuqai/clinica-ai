import { Logger } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

const logger = new Logger("Http");

/** One line per request. Logs the route PATTERN, not the URL: webhook URLs carry
 *  secret tokens and queries carry patient searches. */
export function requestLog(req: Request, res: Response, next: NextFunction) {
  const started = performance.now();
  // "close", not "finish": a live stream only ever ends by disconnecting.
  res.on("close", () => {
    const route = (req.route as { path?: string } | undefined)?.path ?? "(no route)";
    const ms = Math.round(performance.now() - started);
    logger.log(`${req.method} ${route} ${res.statusCode} ${ms}ms`);
  });
  next();
}
