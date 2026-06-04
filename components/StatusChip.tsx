"use client";
// Tag chips (selection/preference) + lifecycle status badges.
import React from "react";
import { LBL, SEL_KEYS, type TagKey } from "@/lib/data";
import { C } from "@/lib/theme";

export function TagChip({ k }: { k: TagKey }) {
  const isSel = (SEL_KEYS as TagKey[]).includes(k);
  const bg = isSel ? C.chipSelBg : C.chipPrefBg;
  const tx = isSel ? C.chipSelTx : C.chipPrefTx;
  const border = isSel ? "#bfe3d0" : "#c8d4f8";
  return (
    <span
      style={{
        display: "inline-block",
        borderRadius: 999,
        padding: "2px 9px",
        fontSize: 11,
        margin: "1px 2px",
        whiteSpace: "nowrap",
        background: bg,
        color: tx,
        border: `1px solid ${border}`,
      }}
    >
      {isSel ? "• " : ""}
      {LBL[k]}
    </span>
  );
}

export function TagChips({ sel, pref }: { sel: TagKey[]; pref: TagKey[] }) {
  if (!sel.length && !pref.length) return <span style={{ color: C.muted }}>—</span>;
  return (
    <>
      {sel.map((k) => (
        <TagChip key={"s" + k} k={k} />
      ))}
      {pref.map((k) => (
        <TagChip key={"p" + k} k={k} />
      ))}
    </>
  );
}

type BadgeKind =
  | "draft"
  | "banned"
  | "otherBundle"
  | "potentialBeneficiary"
  | "free"
  | "review"
  | "rejected"
  | "cgAdded"
  | "staged";

const BADGE_STYLE: Record<BadgeKind, React.CSSProperties> = {
  draft: { background: "#fff0bf", color: "#7c5b00", border: "1px solid #eedfae" },
  banned: { background: "#fbe0e0", color: "#b03030", border: "1px solid #f0bcbc" },
  rejected: { background: "#fbe0e0", color: "#b03030", border: "1px solid #f0bcbc" },
  otherBundle: { background: "#fff", color: "#15803d", border: "1px solid #5cb085" },
  potentialBeneficiary: { background: C.green, color: "#fff", border: `1px solid ${C.green}` },
  cgAdded: { background: "#d6efe9", color: "#0f766e", border: "1px solid #9fd6cb" },
  review: { background: "#eef2f1", color: "#5b6b66", border: "1px solid #d4ddd9" },
  staged: { background: "#fff0bf", color: "#7c5b00", border: "1px solid #eedfae" },
  free: { background: "#eef5f1", color: "#15803d", border: "1px solid #bfe3d0" },
};

export function StatusBadge({ kind, label }: { kind: BadgeKind; label: string }) {
  return (
    <span
      style={{
        display: "inline-block",
        borderRadius: 999,
        padding: "3px 10px",
        fontSize: 11,
        fontWeight: 700,
        whiteSpace: "nowrap",
        ...BADGE_STYLE[kind],
      }}
    >
      {label}
    </span>
  );
}

export function BundleStatusChip({ label, kind }: { label: string; kind: "submitted" | "fwd" | "draft" | "terminal" | "rejected" }) {
  const styles: Record<typeof kind, React.CSSProperties> = {
    submitted: { background: "#e6f6ec", color: "#15803d", border: "1px solid #bfe3d0" },
    fwd: { background: "#e9efff", color: "#3b5bdb", border: "1px solid #c8d4f8" },
    draft: { background: "#fff0bf", color: "#7c5b00", border: "1px solid #eedfae" },
    terminal: { background: C.green, color: "#fff", border: `1px solid ${C.green}` },
    rejected: { background: "#fbe0e0", color: "#b03030", border: "1px solid #f0bcbc" },
  };
  return (
    <span
      style={{
        display: "inline-block",
        borderRadius: 999,
        padding: "3px 11px",
        fontSize: 11.5,
        fontWeight: 700,
        whiteSpace: "nowrap",
        ...styles[kind],
      }}
    >
      {label}
    </span>
  );
}
