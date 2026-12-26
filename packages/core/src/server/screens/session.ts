import "#server-only";
import {
  resolveClinicContext,
  type ClinicContext,
  type ClinicSummary,
  type CurrentUser,
} from "../../lib/auth-context";

export interface SessionView {
  user: CurrentUser | null;
  /** The clinic whose site it is. Null on the platform's own. */
  clinic: ClinicSummary | null;
  /** What the user is in that clinic. Null for a visitor or someone without access. */
  member: Omit<ClinicContext, "user" | "clinic"> | null;
}

/** What every page starts from. */
export async function sessionView(
  user: CurrentUser | null,
  clinic: ClinicSummary | null
): Promise<SessionView> {
  const ctx = user && clinic ? await resolveClinicContext(user, clinic) : null;
  if (!ctx) return { user, clinic, member: null };
  const { user: _user, clinic: _clinic, ...member } = ctx;
  return { user, clinic, member };
}
