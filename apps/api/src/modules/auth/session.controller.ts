import { Controller, Get, Req } from "@nestjs/common";
import type { Request } from "express";
import { sessionView } from "@clinica/core/server/screens/session";
import { hostClinic } from "../../core/http/request";
import { Public } from "./access.decorators";
import { SessionService } from "./session.service";

@Controller("session")
@Public()
export class SessionController {
  constructor(private readonly sessions: SessionService) {}

  /** Who is asking, on which clinic's site, and what they may do there. Answers visitors
   *  too, with nulls: every page of the web app starts from it. */
  @Get()
  async session(@Req() req: Request) {
    const [user, clinic] = await Promise.all([this.sessions.verify(req), hostClinic(req)]);
    return sessionView(user, clinic);
  }
}
