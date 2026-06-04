"use client";
// Flat review people list shared by CG / wings / PMU.
// Photocopied tag chips, per-row selection (active members only), rejected rows show reason + undo.
import React from "react";
import { bn, fmtDate, segLabelOf, LBL, type TagKey } from "@/lib/data";
import { C } from "@/lib/theme";
import { useStore } from "@/lib/store";
import { TagChips, StatusBadge } from "./StatusChip";
import type { Bundle } from "@/lib/types";

interface Props {
  bundle: Bundle;
  selected: Set<string>;
  onToggle: (personId: string, checked: boolean) => void;
  onToggleAll: (checked: boolean) => void;
  readOnly: boolean;
  canUndoReject: boolean; // until forwarded
  onUndoReject: (personId: string) => void;
}

export default function ReviewList({ bundle, selected, onToggle, onToggleAll, readOnly, canUndoReject, onUndoReject }: Props) {
  const { people } = useStore();
  const byId = (id: string) => people.find((p) => p.id === id)!;
  // newest-first
  const members = [...bundle.members].sort((a, b) => byId(b.personId).date.localeCompare(byId(a.personId).date));
  const eligible = members.filter((m) => m.status === "active");
  const allChecked = eligible.length > 0 && eligible.every((m) => selected.has(m.personId));

  return (
    <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
      <div style={{ overflow: "auto", maxHeight: "62vh" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr>
              <th style={{ ...th, width: 34 }}>
                <input
                  type="checkbox"
                  checked={allChecked}
                  disabled={readOnly}
                  onChange={(e) => onToggleAll(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: C.green }}
                  title="সব নির্বাচন (প্রত্যাখ্যাত ছাড়া)"
                />
              </th>
              <th style={th}>রেসপন্স আইডি</th>
              <th style={th}>উপকারভোগীর তথ্য</th>
              <th style={th}>লিঙ্গ</th>
              <th style={{ ...th, whiteSpace: "nowrap" }}>জরিপের তারিখ</th>
              <th style={th}>ট্যাগ (ফটোকপি)</th>
              <th style={{ ...th, width: 240 }}>স্ট্যাটাস</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => {
              const p = byId(m.personId);
              const rej = m.status === "rejected";
              const checked = selected.has(m.personId);
              const cgAdded = m.addedByStage === "cg";
              return (
                <tr key={m.personId} style={{ background: rej ? "#fdf2f2" : cgAdded ? "#e6f6f3" : checked ? C.staged : undefined }}>
                  <td style={td}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={rej || readOnly}
                      title={rej ? "প্রত্যাখ্যাত — নির্বাচনযোগ্য নয়" : readOnly ? "পঠনযোগ্য" : undefined}
                      onChange={(e) => onToggle(m.personId, e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: C.green, opacity: rej || readOnly ? 0.45 : 1, cursor: rej || readOnly ? "not-allowed" : "pointer" }}
                    />
                  </td>
                  <td style={td}>{p.id}</td>
                  <td style={td}>
                    <b style={{ display: "block", fontWeight: 700 }}>{p.name}</b>
                    <span style={{ color: C.muted, fontSize: 11.5 }}>{p.ph}</span>
                  </td>
                  <td style={td}>{p.g}</td>
                  <td style={{ ...td, whiteSpace: "nowrap" }}>{fmtDate(p.date)}</td>
                  <td style={td}>
                    <TagChips sel={p.sel} pref={p.pref} />
                  </td>
                  <td style={td}>
                    {rej ? (
                      <span>
                        <StatusBadge kind="rejected" label="🔴 প্রত্যাখ্যাত" />
                        {canUndoReject && !readOnly && (
                          <span onClick={() => onUndoReject(m.personId)} style={{ marginLeft: 6, fontSize: 11, color: C.green, cursor: "pointer", textDecoration: "underline", fontWeight: 700 }} title="ফরোয়ার্ডের আগ পর্যন্ত ফেরানো যায়">
                            ↩ ফেরান
                          </span>
                        )}
                        {m.rejectedReason && <span style={{ display: "block", fontSize: 10.5, color: "#b03030", marginTop: 3, fontStyle: "italic" }}>কারণ: {m.rejectedReason}</span>}
                      </span>
                    ) : cgAdded ? (
                      <StatusBadge kind="cgAdded" label="🟢 কমিটি সংযোজিত — CG" />
                    ) : (
                      <StatusBadge kind="review" label="পর্যালোচনাধীন" />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ padding: "10px 16px", color: C.muted, fontSize: 12, display: "flex", justifyContent: "space-between" }}>
        <span>মোট {bn(members.length)} জন · সক্রিয় {bn(eligible.length)} · প্রত্যাখ্যাত {bn(members.filter((m) => m.status === "rejected").length)}</span>
        <span>সমতল তালিকা — ট্রে/সেগমেন্ট/কোটা নেই</span>
      </div>
    </div>
  );
}

export function PhotocopyTagsRow({ bundle }: { bundle: Bundle }) {
  if (!bundle.photocopy) return null;
  const sel = bundle.photocopy.sel as TagKey[];
  const pref = bundle.photocopy.pref as TagKey[];
  return (
    <div style={{ marginTop: 10, fontSize: 12.5, color: C.muted, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
      <span style={{ fontWeight: 700 }}>ফটোকপি ট্যাগ (সাবমিটের দিনের নিয়ম):</span>
      <TagChips sel={sel} pref={pref} />
    </div>
  );
}

export { segLabelOf, LBL };

const th: React.CSSProperties = { fontSize: 12, textAlign: "left", color: C.text, fontWeight: 700, padding: "10px 8px", borderBottom: `1px solid ${C.line}`, background: "#fbfcfb", position: "sticky", top: 0 };
const td: React.CSSProperties = { padding: "9px 8px", borderBottom: "1px dashed #cfd8d4", verticalAlign: "middle" };
