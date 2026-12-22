import { randomUUID } from "node:crypto";
import { prisma } from "@clinica/core/lib/prisma";
import type { TestClinic } from "@clinica/core/testing/db";

let n = 0;
export const newPhone = () =>
  `2010${String(process.pid % 10_000).padStart(4, "0")}${String(++n).padStart(4, "0")}`;

/** A WhatsApp Web number of the clinic, with an AI agent ready to answer on it. */
export async function makeNumber(clinic: TestClinic) {
  const token = randomUUID();
  const instance = `wa-${token}`;
  const number = await prisma.whatsappConfig.create({
    data: {
      clinicId: clinic.id,
      provider: "EVOLUTION",
      evolutionInstanceName: instance,
      webhookToken: token,
      isPrimary: true,
    },
  });
  await giveAgent(clinic);
  return { id: number.id, clinicId: clinic.id, token, instance };
}
export type TestNumber = Awaited<ReturnType<typeof makeNumber>>;

/** Someone on duty with units to spend, answering a second after the last message. */
export async function giveAgent(clinic: TestClinic) {
  await prisma.clinic.update({ where: { id: clinic.id }, data: { debounceSeconds: 1 } });
  await prisma.clinicAiCredit.create({ data: { clinicId: clinic.id, unitBalance: 100 } });
  await prisma.aiAgent.create({ data: { clinicId: clinic.id, name: "Agent", alwaysOn: true } });
}

/** One message as Evolution describes it. */
export const evolutionMessage = (
  phone: string,
  text: string,
  { fromMe = false, id = randomUUID() as string, at = Date.now() } = {}
) => ({
  key: { id, remoteJid: `${phone}@s.whatsapp.net`, fromMe },
  pushName: "Patient",
  message: { conversation: text },
  messageTimestamp: Math.floor(at / 1000),
});

export const evolutionEvent = (number: TestNumber, data: unknown, event = "messages.upsert") =>
  JSON.stringify({ event, instance: number.instance, data });
