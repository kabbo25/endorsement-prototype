// THROWAWAY PROTOTYPE — seed bundles assembled deterministically from PEOPLE.
//   Bundle 1 = DRAFT  (segments BL|W=10, BL|H=5, MANUAL=2 w/ remark) — SP build/edit flow
//   Bundle 2 = SubmittedToCG (with photocopy) — CG flow
//   Bundle 3 = at MIS (through CG/UCC, rejection history in audit) — wing + PMU flow
import {
  PEOPLE,
  TAG_DEFS,
  LBL,
  SUBMIT_DATE,
  segKeyOf,
  type SelKey,
  type PrefKey,
  type TagKey,
} from "./data";
import type {
  Bundle,
  Member,
  Segment,
  Photocopy,
  PhotocopyTag,
} from "./types";

const ids = (prefix: string) =>
  PEOPLE.filter((p) => p.id.startsWith("***" + prefix)).map((p) => p.id);

// member helper
const mem = (
  personId: string,
  segKey: string,
  extra: Partial<Member> = {},
): Member => ({ personId, segKey, status: "active", ...extra });

const seg = (
  sel: SelKey[],
  pref: PrefKey[],
  remark?: string,
): Segment => ({ key: segKeyOf(sel, pref), sel, pref, remark });

const photocopyOf = (sel: SelKey[], pref: PrefKey[]): Photocopy => {
  const used: TagKey[] = [...sel, ...pref];
  const tags: PhotocopyTag[] = used.map((k) => {
    const def = TAG_DEFS.find((d) => d.key === k)!;
    return { key: k, label: LBL[k], rule: def.rule };
  });
  return { sel, pref, tags, frozenAt: SUBMIT_DATE };
};

function buildSeedBundles(): Bundle[] {
  /* ---------- Bundle 1 — DRAFT ---------- */
  const b1w = PEOPLE.filter(
    (p) => p.status === "locked" && p.id < "***B" && p.pref.includes("W") && p.g === "মহিলা",
  )
    .slice(0, 10)
    .map((p) => p.id);
  const b1h = PEOPLE.filter(
    (p) => p.status === "locked" && p.id < "***B" && p.pref.includes("H"),
  )
    .slice(0, 5)
    .map((p) => p.id);
  const b1man = PEOPLE.filter(
    (p) => p.status === "locked" && p.id < "***B" && p.g === "পুরুষ",
  )
    .slice(0, 2)
    .map((p) => p.id);

  const segWKey = segKeyOf(["BL"], ["W"]);
  const segHKey = segKeyOf(["BL"], ["H"]);
  const segMKey = "MANUAL";

  const bundle1: Bundle = {
    id: "b1",
    name: "বান্ডেল ১",
    createdDate: "৩১ জানুয়ারি ২০২৬",
    status: "Draft",
    segments: [
      seg(["BL"], ["W"]),
      seg(["BL"], ["H"]),
      seg([], [], "কমিটির সুপারিশে অন্তর্ভুক্ত"),
    ],
    members: [
      ...b1w.map((id) => mem(id, segWKey)),
      ...b1h.map((id) => mem(id, segHKey)),
      ...b1man.map((id) => mem(id, segMKey)),
    ],
    audit: [
      { seq: 1, stage: "sp", action: "বান্ডেল তৈরি (ড্রাফট)", count: 0, date: "৩১ জানুয়ারি ২০২৬" },
      { seq: 2, stage: "sp", action: "সেগমেন্ট যোগ: অন্ধ + মহিলা", count: 10, date: "৩১ জানুয়ারি ২০২৬" },
      { seq: 3, stage: "sp", action: "সেগমেন্ট যোগ: অন্ধ + হিজড়া", count: 5, date: "৩১ জানুয়ারি ২০২৬" },
      { seq: 4, stage: "sp", action: "ম্যানুয়াল নির্বাচন যোগ", count: 2, remarks: "কমিটির সুপারিশে অন্তর্ভুক্ত", date: "৩১ জানুয়ারি ২০২৬" },
    ],
  };

  /* ---------- Bundle 2 — SubmittedToCG (with photocopy) ---------- */
  const b2 = ids("B2");
  const b2w = b2.filter((id) => {
    const p = PEOPLE.find((x) => x.id === id)!;
    return p.pref.includes("W");
  });
  const b2h = b2.filter((id) => {
    const p = PEOPLE.find((x) => x.id === id)!;
    return p.pref.includes("H");
  });
  const b2man = b2.filter((id) => {
    const p = PEOPLE.find((x) => x.id === id)!;
    return p.g === "পুরুষ";
  });

  const bundle2: Bundle = {
    id: "b2",
    name: "বান্ডেল ২",
    createdDate: "২৮ জানুয়ারি ২০২৬",
    status: "SubmittedToCG",
    segments: [seg(["BL"], ["W"]), seg(["BL"], ["H"]), seg([], [])],
    members: [
      ...b2w.map((id) => mem(id, segWKey)),
      ...b2h.map((id) => mem(id, segHKey)),
      ...b2man.map((id) => mem(id, segMKey)),
    ],
    photocopy: photocopyOf(["BL", "L1"], ["W", "H", "D"]),
    audit: [
      { seq: 1, stage: "sp", action: "বান্ডেল তৈরি (ড্রাফট)", count: 0, date: "২৮ জানুয়ারি ২০২৬" },
      { seq: 2, stage: "sp", action: "সেগমেন্ট ও সদস্য যোগ", count: 17, date: "২৮ জানুয়ারি ২০২৬" },
      { seq: 3, stage: "sp", action: "CG-তে সাবমিট (ট্যাগ ফটোকপি সংরক্ষিত)", count: 17, date: SUBMIT_DATE },
    ],
  };

  /* ---------- Bundle 3 — at MIS (history of CG/UCC, some rejected) ---------- */
  const b3 = ids("B3");
  const bundle3: Bundle = {
    id: "b3",
    name: "বান্ডেল ৩",
    createdDate: "২ ফেব্রুয়ারি ২০২৬",
    status: "AtMIS",
    segments: [seg(["BL"], ["W"]), seg(["BL"], ["H"]), seg([], [])],
    members: b3.map((id) => {
      const p = PEOPLE.find((x) => x.id === id)!;
      const k = p.g === "পুরুষ" ? segMKey : p.pref.includes("H") ? segHKey : segWKey;
      return mem(id, k);
    }),
    photocopy: photocopyOf(["BL", "L1"], ["W", "H", "D", "E"]),
    cgActed: true,
    audit: [
      { seq: 1, stage: "sp", action: "বান্ডেল তৈরি ও সাবমিট", count: 11, date: "২ ফেব্রুয়ারি ২০২৬" },
      { seq: 2, stage: "cg", action: "প্রত্যাখ্যান (যাচাই সভায় অনুপস্থিত)", count: 3, remarks: "যাচাই সভায় অনুপস্থিত", date: "৫ ফেব্রুয়ারি ২০২৬" },
      { seq: 3, stage: "cg", action: "কমিটি সংযোজন", count: 2, date: "৫ ফেব্রুয়ারি ২০২৬" },
      { seq: 4, stage: "cg", action: "UCC-তে ফরোয়ার্ড", count: 10, date: "৫ ফেব্রুয়ারি ২০২৬" },
      { seq: 5, stage: "ucc", action: "প্রত্যাখ্যান (তথ্য অসম্পূর্ণ)", count: 1, remarks: "তথ্য অসম্পূর্ণ", date: "১২ ফেব্রুয়ারি ২০২৬" },
      { seq: 6, stage: "ucc", action: "MIS-তে ফরোয়ার্ড", count: 9, date: "১২ ফেব্রুয়ারি ২০২৬" },
    ],
  };
  // reflect the historical rejections inside bundle 3's first member entries (so counts read right)
  bundle3.members[0].status = "rejected";
  bundle3.members[0].rejectedReason = "তথ্য অসম্পূর্ণ";
  bundle3.members[0].rejectedAtStage = "ucc";

  return [bundle1, bundle2, bundle3];
}

export const SEED_BUNDLES: Bundle[] = buildSeedBundles();
