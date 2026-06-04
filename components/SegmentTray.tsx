"use client";
// SP build/edit right tray: display-only target progress + segment chips.
// Segment chip click -> preselect dropdowns + union view (handled by parent via onFocusSegment).
// Tag-edit: orange "tag changed" badge on BL segments; clickable ⚠ stale count -> stale-only strip.
import React from "react";
import { bn, segLabelOf, isManualKey, type SelKey, type PrefKey } from "@/lib/data";
import { C } from "@/lib/theme";
import { TagChips } from "./StatusChip";
import type { Bundle } from "@/lib/types";

const TARGET = 20;

interface Props {
  bundle: Bundle;
  activeSegKey: string | null;
  staleIdsBySeg: Record<string, string[]>; // segKey -> stale person ids (when BL edited)
  blEdited: boolean;
  onFocusSegment: (segKey: string, sel: SelKey[], pref: PrefKey[]) => void;
  onRemoveSegment: (segKey: string) => void;
  onEditRemark: (segKey: string) => void;
  onShowStaleOnly: (segKey: string) => void;
}

export default function SegmentTray({
  bundle,
  activeSegKey,
  staleIdsBySeg,
  blEdited,
  onFocusSegment,
  onRemoveSegment,
  onEditRemark,
  onShowStaleOnly,
}: Props) {
  const total = bundle.members.length;
  const pct = Math.min(100, (total / TARGET) * 100);
  const over = total > TARGET;

  return (
    <div>
      {/* target — DISPLAY-ONLY progress (no enforcement anywhere) */}
      <div style={{ padding: "12px 14px", borderBottom: `1px solid ${C.line}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
          <span style={{ fontSize: 22, fontWeight: 800 }}>
            {bn(total)} <small style={{ fontSize: 12, color: C.muted, fontWeight: 600 }}>/ {bn(TARGET)} জন (টার্গেট)</small>
          </span>
          <span style={{ fontSize: 11.5, color: C.muted }}>শুধু প্রদর্শন — কোনো গেট নেই</span>
        </div>
        <div style={{ height: 8, background: "#e8ecea", borderRadius: 99, overflow: "hidden" }}>
          <div style={{ height: "100%", width: pct + "%", background: over ? "#d97706" : C.green, borderRadius: 99, transition: "width .25s" }} />
        </div>
        {over && (
          <div style={{ fontSize: 11.5, color: "#b45309", marginTop: 5, fontWeight: 600 }}>
            টার্গেটের চেয়ে {bn(total - TARGET)} জন বেশি (প্রদর্শন মাত্র — সাবমিট আটকায় না)
          </div>
        )}
      </div>

      {/* segments */}
      <div style={{ padding: "12px 14px" }}>
        <h4 style={{ margin: "0 0 8px", fontSize: 12.5, color: C.muted, fontWeight: 700 }}>সেগমেন্ট (ট্যাগ-সেট অনুযায়ী)</h4>
        {bundle.segments.length ? (
          bundle.segments.map((seg) => {
            const man = isManualKey(seg.key) || (!seg.sel.length && !seg.pref.length);
            const count = bundle.members.filter((m) => m.segKey === seg.key).length;
            const active = seg.key === activeSegKey;
            const stale = (staleIdsBySeg[seg.key] || []).length;
            const showTagEdit = blEdited && seg.sel.includes("BL");
            const isCgAdd = seg.key === "CGADD";
            return (
              <div
                key={seg.key}
                onClick={() => onFocusSegment(seg.key, seg.sel, seg.pref)}
                title="ক্লিক করলে এই সেগমেন্টের ট্যাগ-সেট ড্রপডাউনে বসবে (ইউনিয়ন ভিউ)"
                style={{
                  border: active ? `1px solid ${C.green}` : `1px solid ${C.line}`,
                  boxShadow: active ? "0 0 0 2px #cfe9dd" : undefined,
                  borderRadius: 10,
                  padding: "8px 10px",
                  marginBottom: 8,
                  background: man ? "#f3f4f6" : "#fbfcfb",
                  borderStyle: man ? "dashed" : "solid",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", flexWrap: "wrap", gap: 2, marginBottom: 4 }}>
                  {isCgAdd ? (
                    <span style={{ ...chipManual }}>🟢 কমিটি সংযোজন — CG</span>
                  ) : man ? (
                    <span style={{ ...chipManual }}>👤 ম্যানুয়াল নির্বাচন — ফিল্টার ছাড়া</span>
                  ) : (
                    <TagChips sel={seg.sel} pref={seg.pref} />
                  )}
                </div>
                {showTagEdit && (
                  <div style={{ fontSize: 11, color: "#b45309", margin: "2px 0 4px" }}>
                    🛠 &apos;অন্ধ&apos; ট্যাগ পরিবর্তিত হয়েছে
                    {stale > 0 && (
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          onShowStaleOnly(seg.key);
                        }}
                        style={{ display: "block", fontWeight: 600, marginTop: 1, cursor: "pointer", textDecoration: "underline" }}
                        title="ক্লিক করলে কেবল এই অমিল সদস্যরা গ্রিডে দেখা যাবে"
                      >
                        ⚠ {bn(stale)} জন নতুন নিয়মে আর মেলে না
                      </span>
                    )}
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12 }}>
                  <b style={{ fontSize: 14 }}>{bn(count)} জন</b>
                  <span>
                    <span style={{ color: C.muted, fontSize: 11 }}>সেগমেন্ট</span>{" "}
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditRemark(seg.key);
                      }}
                      style={{ cursor: "pointer", padding: "0 4px", fontSize: 13, opacity: 0.75 }}
                      title="মন্তব্য (ঐচ্ছিক)"
                    >
                      📝
                    </span>{" "}
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveSegment(seg.key);
                      }}
                      style={{ color: C.danger, cursor: "pointer", fontWeight: 700, padding: "0 4px" }}
                    >
                      ✕
                    </span>
                  </span>
                </div>
                {seg.remark && (
                  <div style={{ fontSize: 11, color: "#5b6b66", fontStyle: "italic", marginTop: 4, borderTop: "1px dashed #d7ddda", paddingTop: 4 }}>
                    📝 {seg.remark}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div style={{ fontSize: 12, color: C.muted, border: "1px dashed #c9d2ce", borderRadius: 10, padding: 14, textAlign: "center" }}>
            এখনো কোনো সেগমেন্ট নেই —<br />
            ফিল্টার প্রয়োগ করে সদস্য যোগ করুন
          </div>
        )}
      </div>
    </div>
  );
}

const chipManual: React.CSSProperties = {
  display: "inline-block",
  borderRadius: 999,
  padding: "2px 9px",
  fontSize: 11,
  background: "#eceff1",
  color: "#41514c",
  border: "1px solid #b9c4c0",
};

export { TARGET };
export { segLabelOf };
