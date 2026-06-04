"use client";
// Generic status-aware people grid. Columns: checkbox, response id, info, gender, location/date, tags, status.
// Configurable per screen via render props.
import React from "react";
import { bn, fmtDate, type Person } from "@/lib/data";
import { C } from "@/lib/theme";
import { TagChips } from "./StatusChip";

export interface Row {
  person: Person;
  checked: boolean;
  disabled: boolean; // checkbox disabled (locked/banned/PB or read-only)
  disabledTitle?: string;
  rowTint?: "staged" | "draft" | "rejected" | "cgAdded" | "stale" | "disabled" | "none";
  statusCell: React.ReactNode;
}

interface Props {
  rows: Row[];
  showCheckbox?: boolean;
  showDate?: boolean;
  showLocation?: boolean;
  onToggle?: (personId: string, checked: boolean) => void;
  onToggleAll?: (checked: boolean) => void;
  allChecked?: boolean;
  emptyText?: string;
}

const TINT: Record<NonNullable<Row["rowTint"]>, string | undefined> = {
  staged: C.staged,
  draft: undefined,
  rejected: "#fdf2f2",
  cgAdded: "#e6f6f3",
  stale: undefined,
  disabled: "#f6f7f7",
  none: undefined,
};

export default function PeopleTable({
  rows,
  showCheckbox = true,
  showDate = false,
  showLocation = false,
  onToggle,
  onToggleAll,
  allChecked = false,
  emptyText = "কোনো মিল নেই",
}: Props) {
  const colSpan = 4 + (showCheckbox ? 1 : 0) + (showDate ? 1 : 0) + (showLocation ? 1 : 0);
  return (
    <div style={{ overflow: "auto", maxHeight: "62vh" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr>
            {showCheckbox && (
              <th style={{ ...th, width: 34 }}>
                <input
                  type="checkbox"
                  checked={allChecked}
                  onChange={(e) => onToggleAll?.(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: C.green }}
                  title="সব নির্বাচন"
                />
              </th>
            )}
            <th style={th}>রেসপন্স আইডি</th>
            <th style={th}>উপকারভোগীর তথ্য</th>
            <th style={th}>লিঙ্গ</th>
            {showLocation && <th style={th}>অবস্থান</th>}
            {showDate && <th style={{ ...th, whiteSpace: "nowrap" }}>জরিপের তারিখ</th>}
            <th style={th}>ট্যাগ</th>
            <th style={{ ...th, width: 230 }}>স্ট্যাটাস</th>
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map(({ person: p, checked, disabled, disabledTitle, rowTint = "none", statusCell }) => {
              const staleBorder = rowTint === "stale" ? "3px solid #d97706" : undefined;
              return (
                <tr key={p.id} style={{ background: TINT[rowTint], borderLeft: staleBorder }}>
                  {showCheckbox && (
                    <td style={td}>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        title={disabled ? disabledTitle : undefined}
                        onChange={(e) => onToggle?.(p.id, e.target.checked)}
                        style={{ width: 16, height: 16, accentColor: C.green, opacity: disabled ? 0.45 : 1, cursor: disabled ? "not-allowed" : "pointer" }}
                      />
                    </td>
                  )}
                  <td style={td}>{p.id}</td>
                  <td style={td}>
                    <b style={{ display: "block", fontWeight: 700 }}>{p.name}</b>
                    <span style={{ color: C.muted, fontSize: 11.5 }}>{p.ph}</span>
                  </td>
                  <td style={td}>{p.g}</td>
                  {showLocation && <td style={td}>{p.loc}</td>}
                  {showDate && <td style={{ ...td, whiteSpace: "nowrap", color: "#2c3b36" }}>{fmtDate(p.date)}</td>}
                  <td style={td}>
                    <TagChips sel={p.sel} pref={p.pref} />
                  </td>
                  <td style={td}>{statusCell}</td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={colSpan} style={{ textAlign: "center", color: C.muted, padding: 24 }}>
                {emptyText}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <div style={{ padding: "10px 14px", color: C.muted, fontSize: 12, display: "flex", justifyContent: "space-between" }}>
        <span>মোট {bn(rows.length)} জন দেখানো হচ্ছে</span>
        <span>প্রোটোটাইপ — পেজিনেশন বাদ</span>
      </div>
    </div>
  );
}

const th: React.CSSProperties = {
  fontSize: 12,
  textAlign: "left",
  color: C.text,
  fontWeight: 700,
  padding: "10px 8px",
  borderBottom: `1px solid ${C.line}`,
  background: "#fbfcfb",
  position: "sticky",
  top: 0,
};
const td: React.CSSProperties = {
  padding: "9px 8px",
  borderBottom: "1px dashed #cfd8d4",
  verticalAlign: "middle",
};
