import "#server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { downloadMessageMedia } from "../../lib/evolution/client";
import { uploadPatientMedia } from "../../lib/storage";
import type { AgentMessageMetadata } from "../../agent/types";

export type RemoteMediaResult =
  { ok: true } | { ok: false; error: "not_found" | "unavailable" | "failed" };

/**
 * Brings a `remote` attachment (imported history, media sent from the clinic's
 * phone) into our storage, the first time staff open it. Evolution downloads it
 * from WhatsApp, and the message keeps the stored copy from then on. WhatsApp
 * keeps a file for about two weeks; older ones mostly answer "unavailable"
 * (Evolution's re-upload request to the phone doesn't succeed on v2.3.7).
 *
 * `where` must already scope the message to the caller's clinic (and branches).
 */
export async function downloadRemoteMedia(
  where: Prisma.MessageWhereInput
): Promise<RemoteMediaResult> {
  const message = await prisma.message.findFirst({
    where,
    select: {
      id: true,
      clinicId: true,
      conversationId: true,
      metadata: true,
      whatsappMessageId: true,
      whatsappConfig: { select: { evolutionInstanceName: true } },
    },
  });
  const meta = message?.metadata as AgentMessageMetadata | null;
  if (!message || !meta?.media) return { ok: false, error: "not_found" };
  // Already stored (another click, or another teammate, got there first).
  if (meta.media.storagePath) return { ok: true };

  const instanceName = message.whatsappConfig?.evolutionInstanceName;
  if (!instanceName || !message.whatsappMessageId) return { ok: false, error: "unavailable" };

  let dl: { bytes: Buffer; mimeType: string };
  try {
    dl = await downloadMessageMedia(instanceName, message.whatsappMessageId);
  } catch (err) {
    // Gone from WhatsApp and from the phone, or the number was unlinked.
    console.error("[media] remote download failed:", err);
    return { ok: false, error: "unavailable" };
  }

  try {
    const stored = await uploadPatientMedia({
      clinicId: message.clinicId,
      conversationId: message.conversationId,
      bytes: dl.bytes,
      contentType: dl.mimeType,
    });
    // Re-read: keep anything written meanwhile (a reaction, say).
    const fresh = await prisma.message.findUnique({
      where: { id: message.id },
      select: { metadata: true },
    });
    const freshMeta = (fresh?.metadata ?? {}) as AgentMessageMetadata;
    if (freshMeta.media?.storagePath) return { ok: true };
    const { remote: _remote, ...media } = freshMeta.media ?? meta.media;
    await prisma.message.update({
      where: { id: message.id },
      data: {
        metadata: {
          ...freshMeta,
          media: {
            ...media,
            storagePath: stored.path,
            mimeType: stored.contentType,
            sizeBytes: dl.bytes.byteLength,
          },
        } as unknown as Prisma.InputJsonValue,
      },
    });
    return { ok: true };
  } catch (err) {
    console.error("[media] storing downloaded media failed:", err);
    return { ok: false, error: "failed" };
  }
}
