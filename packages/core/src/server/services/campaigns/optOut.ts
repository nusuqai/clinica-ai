import "#server-only";
import { MarketingOptOutSource, Prisma, SenderType } from "@prisma/client";
import { prisma } from "../../../lib/prisma";
import { normalizePhone } from "../../../lib/phone";
import {
  OPT_OUT_KEYWORDS,
  OPT_OUT_KEYWORDS_AFTER_CAMPAIGN,
  contactAddress,
  contactName,
  normalizeKeyword,
} from "../../../lib/campaigns/shared";

/**
 * The opted-out list (docs/bulk-messages.md §6): contacts who asked for no more
 * campaign messages. Keyed per clinic by address — the phone digits, or the
 * chat id when WhatsApp hides the number. Only campaigns read it.
 */

/** Typed phones become wa_id digits; a hidden-number chat id is kept as is. */
function normalizeAddress(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  return /^[+\d\s()-]+$/.test(t) ? normalizePhone(t) : t;
}

export async function addOptOut(args: {
  clinicId: string;
  address: string;
  source: MarketingOptOutSource;
  campaignId?: string | null;
  createdById?: string | null;
}): Promise<boolean> {
  const address = normalizeAddress(args.address);
  if (!address) return false;
  try {
    await prisma.marketingOptOut.upsert({
      where: { clinicId_address: { clinicId: args.clinicId, address } },
      update: {},
      create: {
        clinicId: args.clinicId,
        address,
        source: args.source,
        campaignId: args.campaignId ?? null,
        createdById: args.createdById ?? null,
      },
    });
    return true;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return true;
    throw err;
  }
}

export async function removeOptOut(clinicId: string, rawAddress: string): Promise<void> {
  const address = normalizeAddress(rawAddress);
  if (!address) return;
  await prisma.marketingOptOut.deleteMany({ where: { clinicId, address } });
}

/** Of these addresses, the ones on the clinic's opted-out list. */
export async function optedOutAddresses(
  clinicId: string,
  addresses: string[]
): Promise<Set<string>> {
  if (addresses.length === 0) return new Set();
  const rows = await prisma.marketingOptOut.findMany({
    where: { clinicId, address: { in: addresses } },
    select: { address: true },
  });
  return new Set(rows.map((r) => r.address));
}

/**
 * The campaign this contact is replying to: their most recent campaign
 * message, when it is also the last thing we sent in the conversation.
 */
async function answeringCampaign(
  clinicId: string,
  conversationId: string
): Promise<{ campaignId: string; recipientId: string } | null> {
  const lastOut = await prisma.message.findFirst({
    where: { conversationId, senderType: { in: [SenderType.ADMIN, SenderType.AGENT] } },
    orderBy: { createdAt: "desc" },
    select: { campaignRecipient: { select: { id: true, campaignId: true, clinicId: true } } },
  });
  const r = lastOut?.campaignRecipient;
  return r && r.clinicId === clinicId ? { campaignId: r.campaignId, recipientId: r.id } : null;
}

/**
 * Called for every inbound text from a contact. Returns true when it was an
 * opt-out request (it is then recorded, and the caller answers with a short
 * confirmation instead of the AI).
 */
export async function detectOptOutReply(args: {
  clinicId: string;
  conversationId: string;
  /** The conversation's address (lib/campaigns/shared.ts contactAddress). */
  address: string | null;
  text: string;
}): Promise<{ campaignId: string | null } | null> {
  if (!args.address || args.text.length > 40) return null;
  const word = normalizeKeyword(args.text);
  if (!word) return null;
  const always = OPT_OUT_KEYWORDS.includes(word);
  const afterCampaign = OPT_OUT_KEYWORDS_AFTER_CAMPAIGN.includes(word);
  if (!always && !afterCampaign) return null;
  const answering = await answeringCampaign(args.clinicId, args.conversationId);
  if (!always && !answering) return null;
  await addOptOut({
    clinicId: args.clinicId,
    address: args.address,
    source: MarketingOptOutSource.KEYWORD,
    campaignId: answering?.campaignId ?? null,
  });
  return { campaignId: answering?.campaignId ?? null };
}

/** The confirmation sent back after an opt-out reply. */
export const OPT_OUT_CONFIRMATION =
  "تم إيقاف الرسائل الترويجية لهذا الرقم. يمكنك مراسلتنا في أي وقت، وسنرد عليك كالمعتاد.";

/** The opted-out page: newest first, searchable by phone, with the chat's
 *  name — the only way to tell who a hidden number is. */
export async function listOptOuts(clinicId: string, query?: string) {
  const q = query?.replace(/\D/g, "");
  const rows = await prisma.marketingOptOut.findMany({
    where: { clinicId, ...(q ? { address: { contains: q } } : {}) },
    orderBy: { createdAt: "desc" },
    take: 500,
    select: {
      id: true,
      address: true,
      source: true,
      createdAt: true,
      campaign: { select: { id: true, name: true } },
      createdBy: { select: { fullName: true } },
    },
  });
  const addresses = rows.map((r) => r.address);
  const convs = addresses.length
    ? await prisma.conversation.findMany({
        where: {
          clinicId,
          OR: [{ whatsappPhone: { in: addresses } }, { whatsappUserId: { in: addresses } }],
        },
        select: {
          whatsappPhone: true,
          whatsappUserId: true,
          whatsappName: true,
          user: { select: { fullName: true } },
        },
      })
    : [];
  const nameOf = new Map<string, string>();
  for (const c of convs) {
    const name = c.user?.fullName ?? contactName(c.whatsappName, c.whatsappUserId);
    if (!name) continue;
    if (c.whatsappPhone) nameOf.set(c.whatsappPhone, name);
    if (c.whatsappUserId) nameOf.set(c.whatsappUserId, name);
  }
  return rows.map((r) => ({ ...r, name: nameOf.get(r.address) ?? null }));
}

/**
 * The AI understood a stop request in other words (agent/tools/optOut.ts).
 * Linked to the newest campaign that reached this conversation, if any.
 */
export async function optOutByAi(args: {
  clinicId: string;
  conversationId: string;
}): Promise<{ alreadyOptedOut: boolean; recorded: boolean }> {
  const conv = await prisma.conversation.findFirst({
    where: { id: args.conversationId, clinicId: args.clinicId },
    select: { whatsappPhone: true, whatsappUserId: true },
  });
  const address = conv && contactAddress(conv.whatsappPhone, conv.whatsappUserId);
  if (!address) return { alreadyOptedOut: false, recorded: false };
  const existing = await prisma.marketingOptOut.findUnique({
    where: { clinicId_address: { clinicId: args.clinicId, address } },
    select: { id: true },
  });
  if (existing) return { alreadyOptedOut: true, recorded: true };
  const recipient = await prisma.campaignRecipient.findFirst({
    where: { clinicId: args.clinicId, conversationId: args.conversationId },
    orderBy: { createdAt: "desc" },
    select: { campaignId: true },
  });
  const recorded = await addOptOut({
    clinicId: args.clinicId,
    address,
    source: MarketingOptOutSource.AI,
    campaignId: recipient?.campaignId ?? null,
  });
  return { alreadyOptedOut: false, recorded };
}
