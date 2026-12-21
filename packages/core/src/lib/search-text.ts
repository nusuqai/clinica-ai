/**
 * Loose text matching for short catalogs (services, categories) searched by
 * patients and the agent: Arabic spelling variants collapse (أ/إ/آ→ا, ة→ه,
 * ى→ي, no diacritics/tatweel), case is ignored, and a multi-word term matches
 * when every word appears somewhere — so «ليزر تحت الابط» finds
 * «ليزر – تحت الإبط فقط». A leading «ال» is ignored on each word.
 */
export function normalizeSearchText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ً-ْٰـ]/g, "") // harakat, dagger alif, tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function words(term: string): string[] {
  return normalizeSearchText(term)
    .split(" ")
    .map((w) => (w.length > 3 && w.startsWith("ال") ? w.slice(2) : w))
    .filter((w) => w.length > 0);
}

/** A matcher: true when `haystack` matches ANY of `terms` (each term = all its words). */
export function termsMatcher(terms: readonly string[]): (haystack: string) => boolean {
  const parsed = terms.map(words).filter((w) => w.length > 0);
  return (haystack) => {
    const h = normalizeSearchText(haystack);
    return parsed.some((ws) => ws.every((w) => h.includes(w)));
  };
}
