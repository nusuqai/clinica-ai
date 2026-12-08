import { normalizeSearchText } from "@/lib/search-text";

// In-browser doctor search for the clinic landing. The page already holds every
// active doctor, so a search is a pure function over that list: instant, no
// request per keystroke, and free to be smarter than a SQL `contains`:
//
//  • Arabic spelling variants collapse (أ/إ/آ→ا, ة→ه, ى→ي, no harakat), and a
//    leading «ال» is ignored — «الاسنان» = «أسنان».
//  • Every word is looked up in the name, specialty, services, expertise and
//    qualifications, so «احمد اسنان» finds Dr. Ahmed in dentistry.
//  • Everyday words reach the specialty: «ضرس» → dentistry, «حمل» → OB/GYN.
//  • Small typos are forgiven («اسنن» → «اسنان»).
//  • «دكتورة» / «طبيبة» prefer female doctors; «د.» / «دكتور» are ignored.
//  • Digits match the phone number.
// Every word must match something; results are ranked by how well they match.

export interface SearchableDoctor {
  id: string;
  specialty: string;
  sex: string | null;
  expertiseAreas: string | null;
  qualifications: string | null;
  services: string[];
  profile: { fullName: string; phone: string | null };
}

export type MatchField = "name" | "specialty" | "service" | "expertise" | "qualification" | "phone";

export interface DoctorMatch<T> {
  doctor: T;
  score: number;
  /** Why it matched, when not by name — e.g. the service that matched. */
  reason: { field: Exclude<MatchField, "name">; text: string } | null;
}

const FIELD_WEIGHT: Record<MatchField, number> = {
  name: 5,
  phone: 5,
  specialty: 4,
  service: 3,
  expertise: 2.5,
  qualification: 1.5,
};

/** Honorifics and filler that say nothing about which doctor. */
const STOPWORDS = new Set(
  [
    "د",
    "دكتور",
    "دكتوره",
    "دكاتره",
    "طبيب",
    "طبيبه",
    "اطباء",
    "استاذ",
    "استاذه",
    "بروفيسور",
    "عياده",
    "عن",
    "في",
    "مع",
    "من",
    "dr",
    "doctor",
    "prof",
  ].map(normalizeSearchText)
);

const FEMALE_HINTS = new Set(["دكتوره", "طبيبه", "استاذه", "female", "انثي", "سيده"]);
const MALE_HINTS = new Set(["male", "رجل", "ذكر"]);

/**
 * Everyday words → the specialty vocabulary they point to. A query word that
 * hits one word of a group also tries the others (at a lower score), so a
 * patient can describe the problem instead of naming the specialty.
 */
const SYNONYM_GROUPS: string[][] = [
  [
    "اسنان",
    "سن",
    "ضرس",
    "ضروس",
    "تقويم",
    "حشو",
    "عصب",
    "زراعه",
    "تبييض",
    "لثه",
    "dental",
    "dentist",
    "teeth",
  ],
  ["جلديه", "جلد", "بشره", "حبوب", "اكزيما", "صدفيه", "تساقط", "derma", "skin"],
  ["اطفال", "طفل", "رضيع", "رضع", "حديثي", "pediatric", "child", "kids"],
  ["نساء", "توليد", "حمل", "ولاده", "نسائيه", "gyn", "obgyn", "pregnancy"],
  ["عيون", "عين", "رمد", "نظر", "ليزك", "eye", "ophthalmology"],
  ["قلب", "ضغط", "شرايين", "cardio", "heart"],
  ["عظام", "مفاصل", "ظهر", "ركبه", "كسور", "عمود", "ortho"],
  ["باطنه", "باطنيه", "معده", "سكر", "هضمي", "internal"],
  ["انف", "اذن", "حنجره", "ent"],
  ["تجميل", "بوتوكس", "فيلر", "ليزر", "نضاره", "cosmetic", "beauty"],
  ["نفسي", "نفسيه", "اكتئاب", "قلق", "psychiatry"],
  ["تغذيه", "رجيم", "سمنه", "وزن", "nutrition", "diet"],
  ["مسالك", "بوليه", "كلي", "urology"],
  ["مخ", "اعصاب", "صداع", "neuro"],
  ["طبيعي", "تاهيل", "physio"],
].map((g) => g.map(normalizeSearchText));

/** Normalized words of a text, with a leading «ال» dropped. */
function tokens(text: string | null | undefined): string[] {
  if (!text) return [];
  return normalizeSearchText(text)
    .split(" ")
    .map((w) => (w.length > 3 && w.startsWith("ال") ? w.slice(2) : w))
    .filter(Boolean);
}

/** Levenshtein distance, giving up past `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** How well one query form matches one word of a field: 0 (no) … 1 (exact). */
function wordScore(form: string, word: string): number {
  if (word === form) return 1;
  if (word.startsWith(form)) return 0.8;
  if (form.length >= 3 && word.includes(form)) return 0.6;
  if (form.length >= 4) {
    const max = form.length >= 7 ? 2 : 1;
    if (distance(form, word, max) <= max) return 0.5;
    // A typo in a word still being typed: compare against the word's start.
    if (word.length > form.length && distance(form, word.slice(0, form.length), 1) <= 1) {
      return 0.4;
    }
  }
  return 0;
}

/** The query forms for a word: itself (full score) + its synonyms (lower). */
function forms(word: string): { form: string; weight: number }[] {
  const out = [{ form: word, weight: 1 }];
  if (word.length < 2) return out;
  for (const group of SYNONYM_GROUPS) {
    const hit = group.some(
      (g) =>
        g === word ||
        (word.length >= 3 && g.startsWith(word)) ||
        (g.length >= 3 && word.startsWith(g))
    );
    if (hit) for (const g of group) if (g !== word) out.push({ form: g, weight: 0.7 });
  }
  return out;
}

interface IndexedField {
  field: MatchField;
  /** Original text, for the "matched in …" hint. */
  text: string;
  words: string[];
}

function indexDoctor(d: SearchableDoctor): IndexedField[] {
  const fields: IndexedField[] = [
    { field: "name", text: d.profile.fullName, words: tokens(d.profile.fullName) },
    { field: "specialty", text: d.specialty, words: tokens(d.specialty) },
    ...d.services.map((s) => ({ field: "service" as const, text: s, words: tokens(s) })),
    { field: "expertise", text: d.expertiseAreas ?? "", words: tokens(d.expertiseAreas) },
    { field: "qualification", text: d.qualifications ?? "", words: tokens(d.qualifications) },
  ];
  return fields.filter((f) => f.words.length > 0);
}

/** Best match of one query word across a doctor's fields. */
function bestFor(word: string, fields: IndexedField[]) {
  let best: { score: number; field: IndexedField } | null = null;
  for (const { form, weight } of forms(word)) {
    for (const f of fields) {
      for (const w of f.words) {
        const s = wordScore(form, w) * weight * FIELD_WEIGHT[f.field];
        if (s > 0 && (!best || s > best.score)) best = { score: s, field: f };
      }
    }
  }
  return best;
}

/**
 * Rank `doctors` against a free-text query. A blank query returns them all in
 * their original order. Doctors are kept only when every meaningful word of the
 * query matches something about them.
 */
export function searchDoctors<T extends SearchableDoctor>(
  doctors: readonly T[],
  query: string
): DoctorMatch<T>[] {
  const all = tokens(query);
  const female = all.some((w) => FEMALE_HINTS.has(w));
  const male = all.some((w) => MALE_HINTS.has(w));
  const words = all.filter((w) => !STOPWORDS.has(w) && !FEMALE_HINTS.has(w) && !MALE_HINTS.has(w));
  const digits = query.replace(/\D/g, "");

  // A gender hint narrows the list; doctors with no sex recorded stay in.
  const pool = doctors.filter((d) =>
    female ? d.sex !== "MALE" : male ? d.sex !== "FEMALE" : true
  );
  if (words.length === 0) return pool.map((doctor) => ({ doctor, score: 0, reason: null }));

  // A number (4+ digits) searches the phone.
  if (digits.length >= 4 && digits.length === query.replace(/[\s+\-()]/g, "").length) {
    return pool
      .filter((d) => d.profile.phone?.replace(/\D/g, "").includes(digits.replace(/^0+/, "")))
      .map((doctor) => ({ doctor, score: FIELD_WEIGHT.phone, reason: null }));
  }

  const results: DoctorMatch<T>[] = [];
  for (const doctor of pool) {
    const fields = indexDoctor(doctor);
    let score = 0;
    let reason: DoctorMatch<T>["reason"] = null;
    let byName = false;
    let ok = true;
    for (const word of words) {
      const best = bestFor(word, fields);
      if (!best) {
        ok = false;
        break;
      }
      score += best.score;
      if (best.field.field === "name") byName = true;
      else if (!reason && best.field.field !== "specialty") {
        reason = { field: best.field.field as Exclude<MatchField, "name">, text: best.field.text };
      }
    }
    if (ok) results.push({ doctor, score, reason: byName ? null : reason });
  }
  // Stable: equal scores keep the list's own (alphabetical) order.
  return results.sort((a, b) => b.score - a.score);
}
