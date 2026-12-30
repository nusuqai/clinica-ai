import { Controller, Get, NotFoundException, Query } from "@nestjs/common";
import { z } from "zod";
import type { ClinicContext } from "@clinica/core/lib/auth-context";
import { messagePageSchema } from "@clinica/core/lib/validations/inbox";
import * as Admin from "@clinica/core/server/screens/admin";
import { getAssistantChatMessages } from "@clinica/core/server/services/staff/chats";
import { CONVERSATION_NOT_FOUND } from "@clinica/core/server/services/messages";
import { ClinicMember, Ctx } from "../auth/access.decorators";
import { Id } from "../../core/http/id.param";
import { ZodPipe } from "../../core/http/zod.pipe";

const pageSchema = z.object({ id: z.guid().optional().catch(undefined) });

/** The team's chats with their assistant. Admins only, and only to read: no permission key
 *  opens it, as members write to the assistant in private. */
@Controller("team-assistant/chats")
@ClinicMember("ADMIN")
export class AssistantChatsController {
  /** The whole page, with the chat `id` open. */
  @Get()
  page(
    @Ctx() ctx: ClinicContext,
    @Query(new ZodPipe(pageSchema)) { id }: z.infer<typeof pageSchema>
  ) {
    return Admin.assistantChatsPage(ctx.clinic.id, id);
  }

  /** The newest page of the thread, or the one before a message. */
  @Get(":id/messages")
  async messages(
    @Ctx() ctx: ClinicContext,
    @Id() id: string,
    @Query(new ZodPipe(messagePageSchema))
    { beforeId, beforeAt }: z.infer<typeof messagePageSchema>
  ) {
    const before = beforeId && beforeAt ? { id: beforeId, createdAt: beforeAt } : null;
    const page = await getAssistantChatMessages(ctx.clinic.id, id, before);
    if (!page) throw new NotFoundException(CONVERSATION_NOT_FOUND.error);
    return page;
  }
}
