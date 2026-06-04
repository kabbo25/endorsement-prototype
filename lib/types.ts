// THROWAWAY PROTOTYPE — store domain types.
import type { SelKey, PrefKey, TagKey } from "./data";

// Approval chain stages. SP composes; CG..PMU review.
export type Stage = "cg" | "ucc" | "mis" | "mnt" | "pmu";

// Bundle lifecycle status (vocabulary baseline from meeting notes §9, trimmed to what the demo exercises).
export type BundleStatus =
  | "Draft"
  | "SubmittedToCG"
  | "AtUCC"
  | "AtMIS"
  | "AtMNT"
  | "AtPMU"
  | "PMUApproved"
  | "Rejected"; // whole-bundle rejected (nuclear)

// Per-member membership inside a bundle.
export type MemberStatus = "active" | "rejected";

export interface Member {
  personId: string;
  segKey: string; // provenance: which segment / MANUAL this person was added under
  status: MemberStatus;
  rejectedReason?: string;
  rejectedAtStage?: Stage; // which stage banned them
  // attribution for committee/wing additions (CG-exclusive add power)
  addedByStage?: Stage; // "cg" when CG added; undefined for SP-built members
  addedDate?: string;
}

// A segment = a tag-set (AND conjunction) + the members picked under it.
// Manual (no-filter) picks live in a MANUAL segment. Optional per-segment remark.
export interface Segment {
  key: string;
  sel: SelKey[];
  pref: PrefKey[];
  remark?: string;
}

// Photocopy frozen at submit: bilingual-ish tag names + rule text as of that day.
export interface PhotocopyTag {
  key: TagKey;
  label: string;
  rule: string;
}
export interface Photocopy {
  sel: SelKey[]; // selection tags the bundle used
  pref: PrefKey[]; // preference tags the bundle used
  tags: PhotocopyTag[]; // frozen name + rule per used tag
  frozenAt: string;
}

// Audit entry — appended on every action; deterministic seq#, static demo date.
export interface AuditEntry {
  seq: number;
  stage: Stage | "sp";
  action: string;
  count: number; // people affected
  remarks?: string;
  date: string;
}

export interface Bundle {
  id: string;
  name: string;
  createdDate: string;
  status: BundleStatus;
  members: Member[];
  segments: Segment[];
  photocopy?: Photocopy; // set at submit; CG add-more filters use ONLY this
  audit: AuditEntry[];
  // wing return-to-CG bookkeeping: when set, after CG forwards the bundle resumes
  // DIRECTLY at this stage (skipping intermediate stages).
  returnedToCgFrom?: Stage;
  returnRequest?: string;
  cgActed?: boolean; // CG has taken its first action -> SP recall no longer allowed
}

// Global tag-edit simulation flag (admin "simulate edit অন্ধ rule").
export interface TagSim {
  blEdited: boolean;
}
