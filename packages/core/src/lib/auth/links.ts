import "#server-only";
import { AuthTokenKind } from "@prisma/client";
import { clinicOrigin } from "../clinic-url";
import { prisma } from "../prisma";
import { hashSecret, newToken } from "./secrets";

// Emailed single-use links. Opening one changes nothing: the page behind it asks
// the person to act, so a mail scanner that follows links can't use it up.

/** The auth emails say "24 hours". */
const LINK_TTL_MS = 24 * 60 * 60_000;

/** The page each kind of link opens. */
type LinkPage = "/set-password" | "/reset-password" | "/confirm-email";

/**
 * A link for this user. `clinicSlug` picks the host it opens on: sessions are per
 * host, so a clinic's link belongs on that clinic's site; null is the root domain.
 */
export async function createAuthLink(args: {
  userId: string;
  page: LinkPage;
  clinicSlug?: string | null;
  newEmail?: string;
}): Promise<string> {
  const token = newToken();
  await prisma.authToken.create({
    data: {
      userId: args.userId,
      kind: args.page === "/confirm-email" ? AuthTokenKind.EMAIL_CHANGE : AuthTokenKind.PASSWORD,
      tokenHash: hashSecret(token),
      newEmail: args.newEmail ?? null,
      expiresAt: new Date(Date.now() + LINK_TTL_MS),
    },
  });
  const origin = args.clinicSlug
    ? clinicOrigin(args.clinicSlug)
    : process.env.APP_URL || "http://localhost:3000";
  const url = new URL(args.page, origin);
  url.searchParams.set("token", token);
  return url.toString();
}

/** The unexpired link behind `token`, or null. */
export function findAuthLink(token: string, kind: AuthTokenKind) {
  return prisma.authToken.findFirst({
    where: { tokenHash: hashSecret(token), kind, expiresAt: { gt: new Date() } },
    select: {
      id: true,
      userId: true,
      newEmail: true,
      user: { select: { clinic: { select: { slug: true } } } },
    },
  });
}
