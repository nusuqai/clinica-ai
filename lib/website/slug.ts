/**
 * The last part of a service's or doctor's address. Arabic words stay Arabic:
 * people and search engines read them, and browsers show them as written.
 */
export const slugify = (name: string) =>
  name
    .normalize("NFKC")
    .toLowerCase()
    // Vowel marks and the stretching line say nothing in an address.
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/, "");

/** `wanted`, or `wanted-2`… when it is taken. Adds the answer to `taken`. */
export function freeSlug(wanted: string, taken: Set<string>): string {
  const base = wanted || "page";
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  taken.add(slug);
  return slug;
}
