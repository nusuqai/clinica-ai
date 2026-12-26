import { Controller, Get, Logger, ServiceUnavailableException } from "@nestjs/common";
import { Public } from "../auth/access.decorators";
import { PrismaService } from "../../core/database/prisma.service";

@Public()
@Controller("health")
export class HealthController {
  private readonly logger = new Logger("Health");

  constructor(private readonly prisma: PrismaService) {}

  /** The process is up. Restart the container when this fails. */
  @Get()
  live() {
    return { ok: true };
  }

  /** It can also serve requests. Hold traffic (don't restart) when this fails. */
  @Get("ready")
  async ready() {
    try {
      await this.prisma.client.$queryRaw`SELECT 1`;
    } catch (e) {
      this.logger.error(`database unreachable: ${e instanceof Error ? e.message : e}`);
      throw new ServiceUnavailableException();
    }
    return { ok: true };
  }
}
