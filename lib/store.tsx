"use client";
// THROWAWAY PROTOTYPE — client-side store (React context + useReducer).
// No DB, no API routes. State resets on refresh (acceptable). All domain rules wired here.
import React, { createContext, useContext, useReducer, useMemo } from "react";
import {
  PEOPLE,
  LBL,
  TAG_DEFS,
  BL_RULE_EDITED,
  SUBMIT_DATE,
  segKeyOf,
  type Person,
  type PersonStatus,
  type SelKey,
  type PrefKey,
  type TagKey,
} from "./data";
import { SEED_BUNDLES } from "./seed";
import type {
  Bundle,
  Member,
  Photocopy,
  PhotocopyTag,
  Stage,
  TagSim,
  AuditEntry,
} from "./types";

export type Role =
  | "sp"
  | "cg"
  | "ucc"
  | "mis"
  | "mnt"
  | "pmu"
  | "beneficiaries"
  | "admin";

interface State {
  bundles: Bundle[];
  tagSim: TagSim; // admin "edit অন্ধ rule" simulation
  seq: number; // deterministic incrementing audit sequence (not Date.now)
}

type Action =
  | { type: "CREATE_DRAFT" }
  | { type: "ADD_SEGMENT_MEMBERS"; bundleId: string; sel: SelKey[]; pref: PrefKey[]; personIds: string[] }
  | { type: "REMOVE_MEMBER"; bundleId: string; personId: string }
  | { type: "REMOVE_SEGMENT"; bundleId: string; segKey: string }
  | { type: "SET_SEGMENT_REMARK"; bundleId: string; segKey: string; remark: string }
  | { type: "SAVE_DRAFT"; bundleId: string }
  | { type: "DISCARD_DRAFT"; bundleId: string }
  | { type: "SUBMIT_BUNDLE"; bundleId: string }
  | { type: "RECALL_BUNDLE"; bundleId: string }
  | { type: "REJECT_MEMBERS"; bundleId: string; stage: Stage; personIds: string[]; reason: string }
  | { type: "UNDO_REJECT"; bundleId: string; personId: string }
  | { type: "CG_ADD_MEMBERS"; bundleId: string; personIds: string[] }
  | { type: "FORWARD"; bundleId: string; stage: Stage; remark?: string }
  | { type: "RETURN_TO_CG"; bundleId: string; stage: Stage; request: string }
  | { type: "WHOLE_BUNDLE_REJECT"; bundleId: string; stage: Stage; reason: string }
  | { type: "PMU_APPROVE"; bundleId: string }
  | { type: "SIMULATE_BL_EDIT" };

/* ---------- chain helpers ---------- */
const NEXT_STAGE: Record<Stage, Stage | null> = {
  cg: "ucc",
  ucc: "mis",
  mis: "mnt",
  mnt: "pmu",
  pmu: null,
};
const STAGE_TO_STATUS: Record<Stage, Bundle["status"]> = {
  cg: "SubmittedToCG",
  ucc: "AtUCC",
  mis: "AtMIS",
  mnt: "AtMNT",
  pmu: "AtPMU",
};
export const STAGE_LABEL: Record<Stage | "sp", string> = {
  sp: "সার্ভিস প্রোভাইডার",
  cg: "CG কমিটি",
  ucc: "UCC",
  mis: "MIS",
  mnt: "MNT উইং",
  pmu: "PMU",
};

/* current stage of a bundle (derived from status) */
export function bundleStage(b: Bundle): Stage | null {
  switch (b.status) {
    case "SubmittedToCG":
      return "cg";
    case "AtUCC":
      return "ucc";
    case "AtMIS":
      return "mis";
    case "AtMNT":
      return "mnt";
    case "AtPMU":
      return "pmu";
    default:
      return null;
  }
}

const photocopyOf = (sel: SelKey[], pref: PrefKey[], date: string): Photocopy => {
  const used: TagKey[] = [...sel, ...pref];
  const tags: PhotocopyTag[] = used.map((k) => {
    const def = TAG_DEFS.find((d) => d.key === k)!;
    return { key: k, label: LBL[k], rule: def.rule };
  });
  return { sel, pref, tags, frozenAt: date };
};

/* immutable bundle update helper */
function patchBundle(state: State, id: string, fn: (b: Bundle) => Bundle): State {
  return { ...state, bundles: state.bundles.map((b) => (b.id === id ? fn(b) : b)) };
}

function appendAudit(b: Bundle, seq: number, e: Omit<AuditEntry, "seq">): Bundle {
  return { ...b, audit: [...b.audit, { seq, ...e }] };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "CREATE_DRAFT": {
      const n = state.bundles.length + 1;
      const seq = state.seq + 1;
      const nb: Bundle = {
        id: "b" + (Date.now() % 100000) + n, // unique enough for a session
        name: "বান্ডেল " + bnNum(n),
        createdDate: SUBMIT_DATE,
        status: "Draft",
        members: [],
        segments: [],
        audit: [{ seq, stage: "sp", action: "বান্ডেল তৈরি (ড্রাফট)", count: 0, date: SUBMIT_DATE }],
      };
      return { ...state, bundles: [...state.bundles, nb], seq };
    }

    case "ADD_SEGMENT_MEMBERS": {
      const { bundleId, sel, pref, personIds } = action;
      const key = segKeyOf(sel, pref);
      const seq = state.seq + 1;
      return {
        ...patchBundle(state, bundleId, (b) => {
          // first-segment-wins dedupe lives in addMembersImpl
          const before = b.members.length;
          const withMembers = addMembersImpl(b, key, sel, pref, personIds);
          const added = withMembers.members.length - before;
          if (!added) return b;
          return appendAudit(withMembers, seq, {
            stage: "sp",
            action: "সদস্য যোগ: " + segLabel(sel, pref),
            count: added,
            date: SUBMIT_DATE,
          });
        }),
        seq,
      };
    }

    case "REMOVE_MEMBER": {
      return patchBundle(state, action.bundleId, (b) => {
        const members = b.members.filter((m) => m.personId !== action.personId);
        // drop now-empty segments
        const usedKeys = new Set(members.map((m) => m.segKey));
        const segments = b.segments.filter((s) => usedKeys.has(s.key));
        return { ...b, members, segments };
      });
    }

    case "REMOVE_SEGMENT": {
      return patchBundle(state, action.bundleId, (b) => {
        const members = b.members.filter((m) => m.segKey !== action.segKey);
        const segments = b.segments.filter((s) => s.key !== action.segKey);
        return { ...b, members, segments };
      });
    }

    case "SET_SEGMENT_REMARK": {
      return patchBundle(state, action.bundleId, (b) => ({
        ...b,
        segments: b.segments.map((s) =>
          s.key === action.segKey ? { ...s, remark: action.remark || undefined } : s,
        ),
      }));
    }

    case "SAVE_DRAFT":
      return state; // in-memory: nothing to persist; kept for the action log / UX toast

    case "DISCARD_DRAFT": {
      return { ...state, bundles: state.bundles.filter((b) => b.id !== action.bundleId) };
    }

    case "SUBMIT_BUNDLE": {
      const seq = state.seq + 1;
      return {
        ...patchBundle(state, action.bundleId, (b) => {
          // freeze photocopy = union of every segment's tag-set (Q12-B)
          const sel = uniq(b.segments.flatMap((s) => s.sel)) as SelKey[];
          const pref = uniq(b.segments.flatMap((s) => s.pref)) as PrefKey[];
          const updated: Bundle = {
            ...b,
            status: "SubmittedToCG",
            photocopy: photocopyOf(sel, pref, SUBMIT_DATE),
            cgActed: false,
          };
          return appendAudit(updated, seq, {
            stage: "sp",
            action: "CG-তে সাবমিট (ট্যাগ ফটোকপি সংরক্ষিত)",
            count: activeCount(b),
            date: SUBMIT_DATE,
          });
        }),
        seq,
      };
    }

    case "RECALL_BUNDLE": {
      const seq = state.seq + 1;
      return {
        ...patchBundle(state, action.bundleId, (b) => {
          if (b.status !== "SubmittedToCG" || b.cgActed) return b;
          const updated: Bundle = { ...b, status: "Draft", photocopy: undefined };
          return appendAudit(updated, seq, { stage: "sp", action: "রিকল (ড্রাফটে ফেরত)", count: 0, date: SUBMIT_DATE });
        }),
        seq,
      };
    }

    case "REJECT_MEMBERS": {
      const seq = state.seq + 1;
      return {
        ...patchBundle(state, action.bundleId, (b) => {
          const set = new Set(action.personIds);
          const members = b.members.map((m) =>
            set.has(m.personId)
              ? { ...m, status: "rejected" as const, rejectedReason: action.reason, rejectedAtStage: action.stage }
              : m,
          );
          const updated = markCgActed({ ...b, members }, action.stage);
          return appendAudit(updated, seq, {
            stage: action.stage,
            action: "প্রত্যাখ্যান (স্থায়ী ব্যান)",
            count: action.personIds.length,
            remarks: action.reason,
            date: SUBMIT_DATE,
          });
        }),
        seq,
      };
    }

    case "UNDO_REJECT": {
      // allowed only until the stage forwards (i.e. while bundle still at the rejecting stage)
      return patchBundle(state, action.bundleId, (b) => ({
        ...b,
        members: b.members.map((m) =>
          m.personId === action.personId
            ? { ...m, status: "active" as const, rejectedReason: undefined, rejectedAtStage: undefined }
            : m,
        ),
      }));
    }

    case "CG_ADD_MEMBERS": {
      const seq = state.seq + 1;
      return {
        ...patchBundle(state, action.bundleId, (b) => {
          const existing = new Set(b.members.map((m) => m.personId));
          const fresh = action.personIds.filter((id) => !existing.has(id));
          if (!fresh.length) return b;
          // CG additions are attributed; they form a "cg-add" pseudo segment for provenance
          const cgKey = "CGADD";
          let segments = b.segments;
          if (!segments.some((s) => s.key === cgKey)) {
            segments = [...segments, { key: cgKey, sel: [], pref: [] }];
          }
          const newMembers: Member[] = fresh.map((id) => ({
            personId: id,
            segKey: cgKey,
            status: "active",
            addedByStage: "cg" as const,
            addedDate: SUBMIT_DATE,
          }));
          const updated = markCgActed({ ...b, segments, members: [...b.members, ...newMembers] }, "cg");
          return appendAudit(updated, seq, { stage: "cg", action: "কমিটি সংযোজন", count: fresh.length, date: SUBMIT_DATE });
        }),
        seq,
      };
    }

    case "FORWARD": {
      const seq = state.seq + 1;
      return {
        ...patchBundle(state, action.bundleId, (b) => {
          const cur = action.stage;
          // if fulfilling a wing return, resume DIRECTLY at the requesting wing
          let target: Stage | null;
          if (cur === "cg" && b.returnedToCgFrom) {
            target = b.returnedToCgFrom;
          } else {
            target = NEXT_STAGE[cur];
          }
          if (!target) return b;
          const updated: Bundle = {
            ...markCgActed(b, cur),
            status: STAGE_TO_STATUS[target],
            returnedToCgFrom: cur === "cg" ? undefined : b.returnedToCgFrom,
            returnRequest: cur === "cg" ? undefined : b.returnRequest,
          };
          return appendAudit(updated, seq, {
            stage: cur,
            action: `${STAGE_LABEL[target]}-তে ফরোয়ার্ড`,
            count: activeCount(b),
            remarks: action.remark,
            date: SUBMIT_DATE,
          });
        }),
        seq,
      };
    }

    case "RETURN_TO_CG": {
      const seq = state.seq + 1;
      return {
        ...patchBundle(state, action.bundleId, (b) => {
          const updated: Bundle = {
            ...b,
            status: "SubmittedToCG",
            returnedToCgFrom: action.stage,
            returnRequest: action.request,
            cgActed: false, // CG must act again to fulfill
          };
          return appendAudit(updated, seq, {
            stage: action.stage,
            action: "CG-তে ফেরত (অনুরোধসহ)",
            count: 0,
            remarks: action.request,
            date: SUBMIT_DATE,
          });
        }),
        seq,
      };
    }

    case "WHOLE_BUNDLE_REJECT": {
      const seq = state.seq + 1;
      return {
        ...patchBundle(state, action.bundleId, (b) => {
          const members = b.members.map((m) =>
            m.status === "active"
              ? { ...m, status: "rejected" as const, rejectedReason: action.reason, rejectedAtStage: action.stage }
              : m,
          );
          const updated = markCgActed({ ...b, members, status: "Rejected" as const }, action.stage);
          return appendAudit(updated, seq, {
            stage: action.stage,
            action: "সম্পূর্ণ বান্ডেল প্রত্যাখ্যান (সবাই স্থায়ী ব্যান)",
            count: members.length,
            remarks: action.reason,
            date: SUBMIT_DATE,
          });
        }),
        seq,
      };
    }

    case "PMU_APPROVE": {
      const seq = state.seq + 1;
      return {
        ...patchBundle(state, action.bundleId, (b) => {
          const updated: Bundle = { ...b, status: "PMUApproved" };
          return appendAudit(updated, seq, {
            stage: "pmu",
            action: "চূড়ান্ত অনুমোদন — সদস্যরা Potential Beneficiary",
            count: activeCount(b),
            date: SUBMIT_DATE,
          });
        }),
        seq,
      };
    }

    case "SIMULATE_BL_EDIT":
      return { ...state, tagSim: { blEdited: true } };

    default:
      return state;
  }
}

/* ---------- impl helpers used by the reducer ---------- */
function addMembersImpl(
  b: Bundle,
  key: string,
  sel: SelKey[],
  pref: PrefKey[],
  personIds: string[],
): Bundle {
  const existing = new Set(b.members.map((m) => m.personId));
  const fresh = personIds.filter((id) => !existing.has(id));
  if (!fresh.length) return b;
  let segments = b.segments;
  if (!segments.some((s) => s.key === key)) {
    segments = [...segments, { key, sel, pref }];
  }
  const newMembers: Member[] = fresh.map((id) => ({ personId: id, segKey: key, status: "active" }));
  return { ...b, segments, members: [...b.members, ...newMembers] };
}

function markCgActed(b: Bundle, stage: Stage): Bundle {
  if (stage === "cg" && !b.cgActed) return { ...b, cgActed: true };
  return b;
}

const uniq = <T,>(arr: T[]): T[] => Array.from(new Set(arr));
const segLabel = (sel: TagKey[], pref: TagKey[]): string =>
  !sel.length && !pref.length ? "ম্যানুয়াল নির্বাচন" : [...sel, ...pref].map((k) => LBL[k]).join(" + ");
const BNX = "০১২৩৪৫৬৭৮৯";
const bnNum = (n: number): string => String(n).replace(/\d/g, (d) => BNX[Number(d)]);

export function activeCount(b: Bundle): number {
  return b.members.filter((m) => m.status === "active").length;
}
export function rejectedCount(b: Bundle): number {
  return b.members.filter((m) => m.status === "rejected").length;
}

/* ---------- live person status (lifecycle), accounting for all bundles ---------- */
// free | locked (in any bundle, draft or submitted) | banned | potentialBeneficiary
export function livePersonStatus(state: State, personId: string): PersonStatus {
  const base = PEOPLE.find((p) => p.id === personId);
  if (!base) return "free";
  // banned/PB baselines are sticky
  if (base.status === "banned") return "banned";
  if (base.status === "potentialBeneficiary") return "potentialBeneficiary";
  for (const b of state.bundles) {
    const m = b.members.find((mm) => mm.personId === personId);
    if (!m) continue;
    if (b.status === "PMUApproved" && m.status === "active") return "potentialBeneficiary";
    if (m.status === "rejected") return "banned"; // rejected anywhere = permanent ban
    if (b.status === "Rejected") return "banned";
    // active member of a live (non-terminal) bundle => locked
    if (b.status !== "PMUApproved") return "locked";
  }
  return "free";
}

/* ---------- context ---------- */
interface StoreCtx {
  state: State;
  dispatch: React.Dispatch<Action>;
  people: Person[];
  // convenience selectors
  bundle: (id: string) => Bundle | undefined;
  personStatus: (id: string) => PersonStatus;
  liveTagRule: (key: TagKey) => string; // reflects the BL edit simulation
}

const Ctx = createContext<StoreCtx | null>(null);

function initState(): State {
  return { bundles: SEED_BUNDLES, tagSim: { blEdited: false }, seq: 100 };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initState);
  const value = useMemo<StoreCtx>(
    () => ({
      state,
      dispatch,
      people: PEOPLE,
      bundle: (id: string) => state.bundles.find((b) => b.id === id),
      personStatus: (id: string) => livePersonStatus(state, id),
      liveTagRule: (key: TagKey) => {
        if (key === "BL" && state.tagSim.blEdited) return BL_RULE_EDITED;
        return TAG_DEFS.find((d) => d.key === key)?.rule ?? "";
      },
    }),
    [state],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore must be used within StoreProvider");
  return c;
}

export type { Bundle, Member, Segment, Photocopy, Stage } from "./types";
