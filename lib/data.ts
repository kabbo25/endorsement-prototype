// THROWAWAY PROTOTYPE — seed data ported from the three HTML prototypes
// (bundle-build / bundle-edit / cg-review). Decisions live in ../endorsement-flow.md.
//
// All client-side, no DB. Bengali UI throughout.

/* ---------- tag vocabulary ---------- */
// Selection tags + Preference tags. Labels are the canonical Bengali strings.
export type SelKey = "BL" | "L1";
export type PrefKey = "W" | "H" | "E" | "D";
export type TagKey = SelKey | PrefKey;

export const LBL: Record<TagKey, string> = {
  BL: "অন্ধ (Blind)",
  L1: "সিলেকশন লেভেল ১",
  W: "মহিলা",
  H: "হিজড়া",
  E: "ক্ষুদ্র নৃগোষ্ঠী",
  D: "প্রতিবন্ধী",
};

export const SEL_KEYS: SelKey[] = ["BL", "L1"];
export const PREF_KEYS: PrefKey[] = ["W", "H", "E", "D"];

// Tag rule summaries (display-only; the "অন্ধ" rule mutates via the admin simulate action).
export interface TagDef {
  key: TagKey;
  kind: "selection" | "preference";
  rule: string; // human-readable rule summary (the photocopy stores this string)
}

export const TAG_DEFS: TagDef[] = [
  { key: "BL", kind: "selection", rule: "দৃষ্টি প্রতিবন্ধিতা — সার্ভে প্রশ্ন ৪.২ = হ্যাঁ" },
  { key: "L1", kind: "selection", rule: "সিলেকশন স্কোর ≥ ৬০ (লেভেল ১)" },
  { key: "W", kind: "preference", rule: "লিঙ্গ = মহিলা" },
  { key: "H", kind: "preference", rule: "লিঙ্গ = হিজড়া" },
  { key: "E", kind: "preference", rule: "ক্ষুদ্র নৃগোষ্ঠী = হ্যাঁ" },
  { key: "D", kind: "preference", rule: "প্রতিবন্ধিতা (যেকোনো) = হ্যাঁ" },
];

// The mutated "অন্ধ" rule the admin simulate action swaps in (adds an age clause).
export const BL_RULE_EDITED = "দৃষ্টি প্রতিবন্ধিতা — সার্ভে প্রশ্ন ৪.২ = হ্যাঁ এবং বয়স ≥ ১৮";

/* ---------- demo dates (static, deterministic) ---------- */
export const SUBMIT_DATE = "৩১ জানুয়ারি ২০২৬";
export const TODAY = "৪ জুন ২০২৬";

/* ---------- person lifecycle ---------- */
// free | locked (in any bundle) | banned (rejected anywhere, permanent) | potentialBeneficiary (PMU approved)
export type PersonStatus =
  | "free"
  | "locked"
  | "banned"
  | "potentialBeneficiary";

export interface Person {
  id: string;
  name: string;
  ph: string; // masked phone
  g: string; // gender (Bengali)
  loc: string;
  date: string; // ISO survey date
  sel: SelKey[];
  pref: PrefKey[];
  // baseline lifecycle status as seeded (the store derives live status from bundle membership too)
  status: PersonStatus;
}

const P = (
  id: string,
  name: string,
  ph: string,
  g: string,
  loc: string,
  date: string,
  status: PersonStatus,
  sel: SelKey[],
  pref: PrefKey[],
): Person => ({
  id: "***" + id,
  name,
  ph: "মোবাইল: *******" + ph,
  g,
  loc: loc + ", লক্ষ্মীপুর",
  date,
  sel,
  pref,
  status,
});

// ~40 sanitized surveys ported & merged from the three prototypes.
// Membership in seed bundles is declared separately (SEED_BUNDLES); people here carry
// the lifecycle baseline so non-bundle statuses (banned/PB/free) render correctly.
export const PEOPLE: Person[] = [
  /* --- Bundle 1 draft, segment {BL,W}: 10 blind women (locked) --- */
  P("2K3L4", "সেলিমা বেগম", "8321", "মহিলা", "রামগতি", "2026-02-14", "locked", ["BL", "L1"], ["W"]),
  P("7H2M9", "প্রিয়াঙ্কা ঘোষ", "8344", "মহিলা", "রামগতি", "2026-01-22", "locked", ["BL", "L1"], ["W", "D"]),
  P("9P4Q1", "কারিনা ঘোষ", "8367", "মহিলা", "কমলনগর", "2026-03-02", "locked", ["BL"], ["W"]),
  P("5R8S2", "নৌরি সাইন", "8312", "মহিলা", "রামগতি", "2026-01-09", "locked", ["BL", "L1"], ["W", "E"]),
  P("3T6U7", "রাবেয়া খাতুন", "8390", "মহিলা", "সদর", "2026-02-27", "locked", ["BL", "L1"], ["W"]),
  P("8V1W3", "ফারজানা আক্তার", "8355", "মহিলা", "কমলনগর", "2026-01-30", "locked", ["BL"], ["W"]),
  P("4X9Y5", "শাপলা চাকমা", "8338", "মহিলা", "রামগতি", "2026-03-11", "locked", ["BL", "L1"], ["W", "E"]),
  P("6Z2A8", "মিতু রানী দাস", "8329", "মহিলা", "সদর", "2026-02-05", "locked", ["BL", "L1"], ["W"]),
  P("1B7C4", "সুমাইয়া ইসলাম", "8372", "মহিলা", "রামগতি", "2026-01-16", "locked", ["BL"], ["W"]),
  P("5D3E9", "তাসলিমা বেগম", "8381", "মহিলা", "কমলনগর", "2026-02-20", "locked", ["BL", "L1"], ["W"]),
  /* --- Bundle 1 draft, segment {BL,H}: 5 blind hijra (locked) --- */
  P("8P2Q7", "পার্বতী রানী", "8336", "হিজড়া", "রামগতি", "2026-02-09", "locked", ["BL", "L1"], ["H"]),
  P("4R6S1", "শবনম আরা", "8342", "হিজড়া", "কমলনগর", "2026-01-27", "locked", ["BL", "L1"], ["H", "D"]),
  P("6T3U9", "ডালিয়া বেগম", "8377", "হিজড়া", "সদর", "2026-03-06", "locked", ["BL"], ["H"]),
  P("1V8W5", "কাজল রেখা", "8319", "হিজড়া", "রামগতি", "2026-02-01", "locked", ["BL", "L1"], ["H"]),
  P("5X2Y7", "রাণী সরকার", "8351", "হিজড়া", "কমলনগর", "2026-01-13", "locked", ["BL"], ["H"]),
  /* --- Bundle 1 draft, MANUAL: 2 men (locked) --- */
  P("2B4C8", "মোঃ রাহুল আহমেদ", "8328", "পুরুষ", "রামগতি", "2026-02-18", "locked", ["BL", "L1"], ["D"]),
  P("8H5J9", "আব্দুল করিম", "8386", "পুরুষ", "কমলনগর", "2026-01-19", "locked", ["BL", "L1"], ["D"]),

  /* --- Bundle 2 (SubmittedToCG), segment {BL,W}: 10 blind women (locked) --- */
  P("B201", "নুসরাত জাহান", "8401", "মহিলা", "রামগতি", "2026-02-12", "locked", ["BL", "L1"], ["W"]),
  P("B202", "শাহিদা বেগম", "8402", "মহিলা", "সদর", "2026-01-21", "locked", ["BL", "L1"], ["W"]),
  P("B203", "রুমা আক্তার", "8403", "মহিলা", "কমলনগর", "2026-03-01", "locked", ["BL", "L1"], ["W", "D"]),
  P("B204", "সালমা খাতুন", "8404", "মহিলা", "রামগতি", "2026-02-08", "locked", ["BL", "L1"], ["W"]),
  P("B205", "ফাতেমা বেগম", "8405", "মহিলা", "সদর", "2026-01-29", "locked", ["BL", "L1"], ["W"]),
  P("B206", "আনোয়ারা বেগম", "8406", "মহিলা", "কমলনগর", "2026-03-10", "locked", ["BL", "L1"], ["W"]),
  P("B207", "রেহানা পারভীন", "8407", "মহিলা", "রামগতি", "2026-02-04", "locked", ["BL", "L1"], ["W"]),
  P("B208", "মাহমুদা আক্তার", "8408", "মহিলা", "সদর", "2026-01-15", "locked", ["BL", "L1"], ["W"]),
  P("B209", "নাসরিন সুলতানা", "8409", "মহিলা", "কমলনগর", "2026-02-19", "locked", ["BL", "L1"], ["W"]),
  P("B210", "শিউলি রানী", "8410", "মহিলা", "রামগতি", "2026-03-05", "locked", ["BL", "L1"], ["W"]),
  /* --- Bundle 2 (SubmittedToCG), segment {BL,H}: 5 blind hijra (locked) --- */
  P("B211", "মালা রানী", "8411", "হিজড়া", "রামগতি", "2026-02-13", "locked", ["BL", "L1"], ["H"]),
  P("B212", "জুঁই আক্তার", "8412", "হিজড়া", "সদর", "2026-01-23", "locked", ["BL", "L1"], ["H", "D"]),
  P("B213", "বিউটি রানী", "8413", "হিজড়া", "কমলনগর", "2026-03-03", "locked", ["BL", "L1"], ["H"]),
  P("B214", "শাপলা রানী", "8414", "হিজড়া", "রামগতি", "2026-02-06", "locked", ["BL", "L1"], ["H"]),
  P("B215", "চম্পা খানম", "8415", "হিজড়া", "সদর", "2026-01-17", "locked", ["BL", "L1"], ["H"]),
  /* --- Bundle 2, MANUAL: 2 men (locked) --- */
  P("B216", "জসিম উদ্দিন", "8416", "পুরুষ", "রামগতি", "2026-02-15", "locked", ["BL", "L1"], ["D"]),
  P("B217", "হারুন মিয়া", "8417", "পুরুষ", "কমলনগর", "2026-01-20", "locked", ["BL", "L1"], ["D"]),

  /* --- Bundle 3 (at MIS), members that survived CG/UCC (locked) --- */
  P("B301", "মোসাঃ রিনা বেগম", "8501", "মহিলা", "রামগতি", "2026-02-11", "locked", ["BL", "L1"], ["W"]),
  P("B302", "সুরাইয়া আক্তার", "8502", "মহিলা", "সদর", "2026-01-25", "locked", ["BL", "L1"], ["W"]),
  P("B303", "পিংকি রানী", "8503", "মহিলা", "কমলনগর", "2026-03-08", "locked", ["BL", "L1"], ["W", "D"]),
  P("B304", "রোজিনা বেগম", "8504", "মহিলা", "রামগতি", "2026-02-02", "locked", ["BL", "L1"], ["W"]),
  P("B305", "তহমিনা খাতুন", "8505", "মহিলা", "সদর", "2026-01-12", "locked", ["BL", "L1"], ["W"]),
  P("B306", "লাকি আক্তার", "8506", "হিজড়া", "কমলনগর", "2026-02-24", "locked", ["BL", "L1"], ["H"]),
  P("B307", "শেফালী রানী", "8507", "হিজড়া", "রামগতি", "2026-03-12", "locked", ["BL", "L1"], ["H"]),
  P("B308", "কবির হোসেন", "8508", "পুরুষ", "সদর", "2026-01-31", "locked", ["BL", "L1"], ["D", "E"]),

  /* --- banned (prior permanent rejections): never addable --- */
  P("3M9N6", "জাহানারা বেগম", "8363", "মহিলা", "সদর", "2026-03-15", "banned", ["BL", "L1"], ["W"]),
  P("7K5L2", "নাজমা আক্তার", "8359", "মহিলা", "কমলনগর", "2026-02-11", "banned", ["L1"], ["W"]),
  P("9Z6A3", "সুফিয়া খাতুন", "8333", "হিজড়া", "সদর", "2026-01-24", "banned", ["L1"], ["H"]),
  P("3F7G2", "সুজন ত্রিপুরা", "8324", "পুরুষ", "সদর", "2026-02-23", "banned", ["BL", "L1"], ["D", "E"]),

  /* --- potentialBeneficiary (already through PMU in a past cycle) --- */
  P("9H4J1", "হালিমা খাতুন", "8347", "মহিলা", "রামগতি", "2026-03-18", "potentialBeneficiary", ["BL"], ["W"]),
  P("7D1E5", "মিয়ান চাকমা", "8395", "পুরুষ", "রামগতি", "2026-02-07", "potentialBeneficiary", ["BL", "L1"], ["D", "E"]),
  P("4K1L6", "রোকসানা পারভীন", "8341", "মহিলা", "রামগতি", "2026-01-11", "potentialBeneficiary", ["BL", "L1"], ["W"]),
  P("1S5T2", "অনিল মারমা", "8366", "পুরুষ", "কমলনগর", "2026-03-09", "potentialBeneficiary", ["L1"], ["E"]),

  /* --- free pool: enough blind women + variety for every flow --- */
  P("5E9F3", "রহিমা বেগম", "8302", "মহিলা", "রামগতি", "2026-02-16", "free", ["BL", "L1"], ["W"]),
  P("8G2H7", "মর্জিনা খাতুন", "8357", "মহিলা", "সদর", "2026-01-28", "free", ["BL", "L1"], ["W"]),
  P("9R5S2", "ফরিদা ইয়াসমিন", "8326", "মহিলা", "কমলনগর", "2026-03-07", "free", ["BL", "L1"], ["W"]),
  P("2A8B4", "আমেনা বেগম", "8371", "মহিলা", "রামগতি", "2026-01-18", "free", ["BL", "L1"], ["W"]),
  P("4J6K1", "পরিমল বড়ুয়া", "8369", "পুরুষ", "কমলনগর", "2026-03-13", "free", ["L1"], ["E"]),
  P("1L8M5", "জরিনা বেগম", "8314", "মহিলা", "রামগতি", "2026-02-03", "free", ["L1"], ["W"]),
  P("6N3P9", "সুবল চন্দ্র", "8392", "পুরুষ", "সদর", "2026-01-15", "free", ["L1"], []),
  P("3T7U1", "দীপালি রানী", "8383", "হিজড়া", "রামগতি", "2026-02-22", "free", ["BL", "L1"], ["H"]),
  P("7V2W6", "নুরুল আমিন", "8339", "পুরুষ", "সদর", "2026-01-05", "free", ["L1"], ["D"]),
  P("8N4P2", "সাবিনা ইয়াসমিন", "8318", "মহিলা", "কমলনগর", "2026-02-26", "free", ["BL", "L1"], ["W", "D"]),
  P("3K9L5", "মুন্নি আক্তার", "8377", "মহিলা", "সদর", "2026-03-14", "free", ["BL", "L1"], ["W"]),
  P("5P1Q8", "রতন কুমার", "8344", "পুরুষ", "রামগতি", "2026-01-26", "free", ["BL", "L1"], ["D"]),
];

export const BN = "০১২৩৪৫৬৭৮৯";
export const bn = (n: number | string): string =>
  String(n).replace(/\d/g, (d) => BN[Number(d)]);

export const fmtDate = (iso: string): string => {
  const [y, m, d] = iso.split("-");
  return `${bn(d)}/${bn(m)}/${bn(y)}`;
};

// segment key from a tag-set (sorted, stable). Empty tag-set => MANUAL.
export const segKeyOf = (sel: SelKey[], pref: PrefKey[]): string => {
  const parts: TagKey[] = [...[...sel].sort(), ...[...pref].sort()];
  const k = parts.join("|");
  return k || "MANUAL";
};

export const segLabelOf = (sel: TagKey[], pref: TagKey[]): string => {
  if (!sel.length && !pref.length) return "ম্যানুয়াল নির্বাচন (ফিল্টার ছাড়া)";
  return [...sel, ...pref].map((k) => LBL[k]).join(" + ");
};

export const isManualKey = (key: string): boolean => key === "MANUAL";
