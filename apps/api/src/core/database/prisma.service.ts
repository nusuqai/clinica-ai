import { Injectable, type OnApplicationShutdown } from "@nestjs/common";
import { prisma } from "@clinica/core/lib/prisma";

/** The one client core's services use, so the API has a single connection pool. */
@Injectable()
export class PrismaService implements OnApplicationShutdown {
  readonly client = prisma;

  async onApplicationShutdown() {
    await this.client.$disconnect();
  }
}
