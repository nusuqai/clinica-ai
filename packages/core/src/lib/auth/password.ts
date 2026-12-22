import "#server-only";
import bcrypt from "bcryptjs";

// bcrypt, like Supabase Auth, so the hashes copied from it keep working.
const ROUNDS = 10;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, ROUNDS);
}

let decoy: Promise<string> | undefined;

/** With no hash it still does the work, so a missing account can't be told from a
 *  wrong password by timing. */
export async function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  const matches = await bcrypt.compare(password, hash ?? (await (decoy ??= hashPassword("-"))));
  return matches && hash !== null;
}
