import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import type { Response } from "express";

/** Every failure leaves as `{ error: string }`, the shape the web app already
 *  reads, plus `details` when a route gave some: `new HttpException({ message, details })`. Unexpected errors are logged in full and answered with a generic text. */
@Catch()
export class ErrorsFilter implements ExceptionFilter {
  private readonly logger = new Logger("Errors");

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const status = httpStatus(exception);
    if (status >= 500) {
      this.logger.error(
        exception instanceof Error ? (exception.stack ?? exception.message) : exception
      );
    }
    if (res.headersSent) {
      res.end();
      return;
    }
    const error = status < 500 && exception instanceof Error ? exception.message : "خطأ غير متوقع";
    res.status(status).json({ error, details: details(exception) });
  }
}

function details(exception: unknown): unknown {
  const body = exception instanceof HttpException ? exception.getResponse() : null;
  return body && typeof body === "object" && "details" in body ? body.details : undefined;
}

function httpStatus(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  // body-parser errors (malformed JSON, body too large) carry their own 4xx.
  const status = (exception as { status?: unknown } | null)?.status;
  return typeof status === "number" && status >= 400 && status < 500 ? status : 500;
}
