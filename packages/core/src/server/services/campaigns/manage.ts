import "#server-only";
import { MarketingOptOutSource, WhatsappProvider } from "@prisma/client";
import type { MessageTemplate } from "../../../lib/meta/whatsapp";
import { prisma } from "../../../lib/prisma";
import {
  createPatientMediaUploadUrl,
  statPatientMedia,
  type UploadTarget,
} from "../../../lib/storage";
import type { CampaignDraftInput } from "../../../lib/validations/campaigns";
import { err, missing, ok, type Refused, type Result } from "../_result";
import { clinicMessageTemplates } from "../officialWhatsapp";
import { parsePastedPhones } from "./audience";
import { createCampaign, previewCampaign, type CampaignDraft } from "./campaigns";
import {
  cancelCampaign,
  moveRecipients,
  pauseCampaign,
  resumeCampaign,
  resumeNumber,
} from "./lifecycle";
import { addOptOut } from "./optOut";

/**
 * What the team does with campaigns (bulk WhatsApp messages). Everything needs the
 * `campaigns` permission; the clinic is responsible for what is sent, and nobody on the
 * platform approves it. See docs/bulk-messages.md.
 */

/** A campaign's file lives under <clinicId>/campaigns/ in the patient-media bucket. */
const FOLDER = "campaigns";
const MEDIA_MAX_BYTES = 16 * 1024 * 1024;
const TOO_BIG = err("حجم المرفق أكبر من 16 ميجابايت");
const NOT_FOUND = missing("الحملة غير موجودة");

/** Where the browser uploads the campaign's file to. */
export async function createCampaignUpload(
  clinicId: string,
  file: { mimeType: string; size: number }
): Promise<Result<UploadTarget>> {
  if (file.size > MEDIA_MAX_BYTES) return TOO_BIG;
  return ok(await createPatientMediaUploadUrl({ clinicId, conversationId: FOLDER, ...file }));
}

/** Refuses a file that isn't this clinic's, or whose upload never finished. */
async function checkMedia(clinicId: string, media: CampaignDraftInput["media"]): Promise<Result> {
  if (!media) return ok(undefined);
  if (!media.path.startsWith(`${clinicId}/${FOLDER}/`)) return err("المرفق غير صالح");
  const stored = await statPatientMedia(media.path);
  if (!stored) return err("لم يكتمل رفع المرفق");
  return stored.size > MEDIA_MAX_BYTES ? TOO_BIG : ok(undefined);
}

/** The approved templates a campaign can use. Text only: a media header would need a file
 *  with every send. */
export async function campaignTemplates(
  clinicId: string
): Promise<Result<MessageTemplate[]> | Refused> {
  const templates = await clinicMessageTemplates(clinicId);
  if (!templates.ok) return templates;
  return ok(
    templates.data.filter(
      (t) =>
        t.status === "APPROVED" &&
        (t.category === "MARKETING" || t.category === "UTILITY") &&
        (t.headerFormat === "" || t.headerFormat === "TEXT")
    )
  );
}

/** The form as the campaign service takes it, and the pasted phones that aren't phones. */
function readDraft(input: CampaignDraftInput): { draft: CampaignDraft; invalidPasted: string[] } {
  const invalidPasted: string[] = [];
  const lists = input.lists.map(({ whatsappConfigId, conversationIds, pastedText }) => {
    const { valid, invalid } = parsePastedPhones(pastedText);
    invalidPasted.push(...invalid);
    return { whatsappConfigId, conversationIds, pastedPhones: valid };
  });
  const template = input.provider === WhatsappProvider.META_CLOUD ? input.template : null;
  return { draft: { ...input, lists, template }, invalidPasted };
}

/** Who would get it, who is left out and why, and what it costs. Sends nothing. */
export async function previewDraft(clinicId: string, input: CampaignDraftInput) {
  const { draft, invalidPasted } = readDraft(input);
  const { recipients: _recipients, ...preview } = await previewCampaign(clinicId, draft);
  return {
    ...preview,
    invalidPasted: [...invalidPasted, ...preview.invalidPasted].slice(0, 50),
  };
}
export type CampaignPreview = Awaited<ReturnType<typeof previewDraft>>;

/** Creates it, and starts it unless it is scheduled. Refused with everything that is wrong
 *  with the form, one problem per line. */
export async function createFromDraft(
  clinicId: string,
  createdById: string,
  input: CampaignDraftInput
): Promise<Result<{ campaignId: string }>> {
  const media = await checkMedia(clinicId, input.media);
  if (!media.ok) return media;
  const res = await createCampaign(clinicId, createdById, readDraft(input).draft);
  return res.ok ? ok({ campaignId: res.campaignId }) : err(res.errors.join("\n"));
}

// ─── A running campaign ──────────────────────────────────────────────────────

function ownCampaign(clinicId: string, id: string) {
  return prisma.campaign.findFirst({
    where: { id, clinicId },
    select: { id: true, provider: true },
  });
}

const CONTROLS = { pause: pauseCampaign, resume: resumeCampaign, cancel: cancelCampaign };
export type CampaignControl = keyof typeof CONTROLS;
export const CAMPAIGN_CONTROLS = Object.keys(CONTROLS) as [CampaignControl, ...CampaignControl[]];

export async function controlCampaign(
  clinicId: string,
  id: string,
  action: CampaignControl
): Promise<Result | Refused> {
  if (!(await ownCampaign(clinicId, id))) return NOT_FOUND;
  await CONTROLS[action](id);
  return ok(undefined);
}

/** Starts one stopped number again, once its problem is solved. */
export async function resumeCampaignNumber(
  clinicId: string,
  id: string,
  configId: string
): Promise<Result | Refused> {
  if (!(await ownCampaign(clinicId, id))) return NOT_FOUND;
  await resumeNumber(id, configId);
  return ok(undefined);
}

/** Gives those still waiting on one number to another of the same kind. */
export async function moveCampaignRecipients(
  clinicId: string,
  id: string,
  fromConfigId: string,
  toConfigId: string
): Promise<Result<{ moved: number }> | Refused> {
  const campaign = await ownCampaign(clinicId, id);
  if (!campaign) return NOT_FOUND;
  if (fromConfigId === toConfigId) return err("اختر رقماً آخر");
  const target = await prisma.whatsappConfig.count({
    where: { id: toConfigId, clinicId, provider: campaign.provider, unlinkedAt: null },
  });
  if (!target) return err("الرقم غير متاح لهذه الحملة");
  const moved = await moveRecipients({
    campaignId: id,
    fromConfigId,
    toConfigId,
    recipientIds: null,
  });
  return ok({ moved });
}

// ─── The opted-out list ──────────────────────────────────────────────────────

/** Adds the phones in a pasted text; `invalid` is what wasn't a phone. */
export async function addOptOuts(clinicId: string, createdById: string, text: string) {
  const { valid, invalid } = parsePastedPhones(text);
  let added = 0;
  for (const address of valid) {
    const source = MarketingOptOutSource.STAFF;
    if (await addOptOut({ clinicId, address, source, createdById })) added++;
  }
  return { added, invalid };
}
