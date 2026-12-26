import { Controller, Get, Res } from "@nestjs/common";
import type { Response } from "express";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { ClinicMember, Ctx } from "../auth/access.decorators";
import { RealtimeService } from "../../core/realtime/realtime.service";

@Controller("realtime")
export class RealtimeController {
  constructor(private readonly realtime: RealtimeService) {}

  /**
   * Server-Sent Events for the host's clinic; see core's lib/realtime-events.ts.
   * Open to every member: what each one receives is decided per event.
   */
  @Get()
  @ClinicMember()
  async stream(@Ctx() ctx: ClinicContext, @Res() res: Response): Promise<void> {
    await this.realtime.open(res, ctx);
  }
}
