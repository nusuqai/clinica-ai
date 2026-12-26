import "#server-only";
import { prisma } from "../../../lib/prisma";
import { assistantBlock, loadStaffMember, type AssistantBlock } from "./access";
import { formatLinkCode } from "./link";

export interface MyWhatsappState {
  linked: boolean;
  /** The linked phone, "رقم مخفي" for a hidden number, null when not linked. */
  phone: string | null;
  verifiedAt: string | null;
  /** A code waiting to be sent, when one was generated and is still valid. */
  pendingCode: { code: string; expiresAt: string } | null;
  /** The clinic's numbers the code can be sent to. */
  clinicNumbers: { phone: string; label: string }[];
  /** Why the assistant is closed for this member, or null when it's open. */
  assistantBlock: AssistantBlock | null;
}

/** A team member's own WhatsApp link, as they see it. */
export async function getMyWhatsapp(
  clinicId: string,
  userId: string,
  memberId: string
): Promise<MyWhatsappState> {
  const [link, numbers, member] = await Promise.all([
    prisma.memberWhatsappLink.findUnique({ where: { memberId } }),
    prisma.whatsappConfig.findMany({
      where: { clinicId, unlinkedAt: null, phone: { not: null } },
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      select: { phone: true, isPrimary: true, branch: { select: { name: true } } },
    }),
    loadStaffMember(clinicId, userId),
  ]);
  const waiting =
    link?.linkCode && link.linkCodeExpiresAt && link.linkCodeExpiresAt > new Date()
      ? {
          code: formatLinkCode(link.linkCode),
          expiresAt: link.linkCodeExpiresAt.toISOString(),
        }
      : null;
  return {
    linked: !!link?.verifiedAt,
    phone: link?.verifiedAt ? (link.phone ?? "رقم مخفي") : null,
    verifiedAt: link?.verifiedAt?.toISOString() ?? null,
    pendingCode: waiting,
    clinicNumbers: numbers.map((n) => ({
      phone: n.phone!,
      label: n.isPrimary ? "الرقم الرئيسي" : (n.branch?.name ?? "رقم العيادة"),
    })),
    assistantBlock: member ? await assistantBlock(clinicId, member) : "member_off",
  };
}
