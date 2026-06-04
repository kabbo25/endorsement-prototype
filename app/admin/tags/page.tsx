"use client";
// Admin — tag list with rule summaries + "Simulate: edit অন্ধ rule" (Q12-A/B).
//  Toggling dispatches SIMULATE_BL_EDIT → tagSim.blEdited.
//  Drafts referencing BL show the warn flow (the SP edit screen already consumes this from the store).
//  Submitted bundles are visibly unaffected — they read the photocopy (frozen rule), not the live tag.
import React from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { TAG_DEFS, LBL, SEL_KEYS, bn, type TagKey } from "@/lib/data";
import { C } from "@/lib/theme";

export default function AdminTags() {
  const { state, dispatch, liveTagRule } = useStore();
  const edited = state.tagSim.blEdited;

  // count exposure so the demo narrative is concrete
  const draftBundlesWithBL = state.bundles.filter(
    (b) => b.status === "Draft" && b.segments.some((s) => s.sel.includes("BL")),
  );
  const submittedWithBL = state.bundles.filter(
    (b) => b.status !== "Draft" && (b.photocopy?.sel.includes("BL") ?? false),
  );

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", padding: 16 }}>
      <div style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 18, margin: "0 0 4px", color: C.text }}>🏷 অ্যাডমিন — ট্যাগ ও নিয়ম</h2>
        <p style={{ fontSize: 12.5, color: C.muted, margin: 0 }}>
          ট্যাগের নিয়ম-সারাংশ। &apos;অন্ধ&apos; ট্যাগের নিয়ম এডিট সিমুলেট করে দেখুন: ড্রাফট সতর্ক-ফ্লো দেখায়, কিন্তু সাবমিটেড বান্ডেল ফটোকপির কারণে অপরিবর্তিত থাকে।
        </p>
      </div>

      {/* simulate panel */}
      <div style={{ background: edited ? "#fff7df" : C.card, border: `1px solid ${edited ? "#ecd28a" : C.line}`, borderRadius: 12, padding: 16, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>🛠 সিমুলেশন: &apos;অন্ধ&apos; ট্যাগের নিয়ম এডিট</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>
              নিয়মে একটি বয়স-শর্ত যোগ করে (বয়স ≥ ১৮) — এতে কিছু সদস্য নতুন নিয়মে আর মেলে না।
            </div>
          </div>
          {edited ? (
            <span style={{ background: C.green, color: "#fff", borderRadius: 999, padding: "6px 14px", fontSize: 12.5, fontWeight: 700 }}>
              ✓ সিমুলেশন সক্রিয়
            </span>
          ) : (
            <button onClick={() => dispatch({ type: "SIMULATE_BL_EDIT" })} style={simBtn}>
              ▶ &apos;অন্ধ&apos; নিয়ম এডিট সিমুলেট করুন
            </button>
          )}
        </div>

        {edited && (
          <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div style={impactBox("#fff", "#ecd28a")}>
              <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 4 }}>🟡 ড্রাফট বান্ডেল — সতর্ক-ফ্লো</div>
              <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.5 }}>
                {bn(draftBundlesWithBL.length)} টি ড্রাফটে &apos;অন্ধ&apos; সেগমেন্ট আছে। SP এডিট স্ক্রিনে অমিল সদস্যরা ⚠ ফ্ল্যাগসহ থাকে (স্বয়ংক্রিয়ভাবে বাদ যায় না), ক্লিকযোগ্য গণনা ও ইউনিয়ন ভিউ; সাবমিট আটকায় না।{" "}
                {draftBundlesWithBL.map((b) => (
                  <Link key={b.id} href={`/sp/${b.id}`} style={inlineLink}>{b.name} →</Link>
                ))}
              </div>
            </div>
            <div style={impactBox("#fff", "#bfe3d0")}>
              <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 4 }}>🟢 সাবমিটেড বান্ডেল — অপরিবর্তিত</div>
              <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.5 }}>
                {bn(submittedWithBL.length)} টি সাবমিটেড বান্ডেল &apos;অন্ধ&apos; ট্যাগ ব্যবহার করেছে — এগুলো <b>ফটোকপি</b> (সাবমিটের দিনের নিয়ম) পড়ে, তাই লাইভ এডিটে প্রভাবিত হয় না।{" "}
                {submittedWithBL.map((b) => (
                  <Link key={b.id} href={`/cg/${b.id}`} style={inlineLink}>{b.name} →</Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* tag list */}
      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflow: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {["ট্যাগ", "ধরন", "নিয়ম-সারাংশ (লাইভ)", "অবস্থা"].map((h) => (
                  <th key={h} style={th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TAG_DEFS.map((d) => {
                const isSel = (SEL_KEYS as TagKey[]).includes(d.key);
                const liveRule = liveTagRule(d.key);
                const changed = d.key === "BL" && edited;
                return (
                  <tr key={d.key} style={{ background: changed ? "#fff7df" : undefined }}>
                    <td style={td}><b>{LBL[d.key]}</b></td>
                    <td style={td}>{isSel ? "সিলেকশন" : "প্রেফারেন্স"}</td>
                    <td style={td}>
                      {liveRule}
                      {changed && <span style={{ display: "block", fontSize: 11, color: "#b45309", marginTop: 2, fontWeight: 700 }}>🛠 এডিট করা হয়েছে (বয়স-শর্ত যোগ)</span>}
                    </td>
                    <td style={td}>
                      {changed ? (
                        <span style={{ color: "#b45309", fontWeight: 700, fontSize: 12 }}>পরিবর্তিত</span>
                      ) : (
                        <span style={{ color: C.muted, fontSize: 12 }}>স্বাভাবিক</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div style={{ padding: "10px 16px", fontSize: 12, color: C.muted }}>
          ℹ ট্যাগ সফট-ডিলিট/এডিট যেকোনো সময় সম্ভব (Q12-B)। সাবমিটেড বান্ডেল সবসময় নিজস্ব ফটোকপি পড়ে — পুরোনো নাম/নিয়ম রেন্ডার হয়।
        </div>
      </div>
    </div>
  );
}

const th: React.CSSProperties = { fontSize: 12, textAlign: "left", color: C.text, fontWeight: 700, padding: "10px 8px", borderBottom: `1px solid ${C.line}`, background: "#fbfcfb" };
const td: React.CSSProperties = { padding: "9px 8px", borderBottom: "1px dashed #cfd8d4", verticalAlign: "middle" };
const simBtn: React.CSSProperties = { background: C.yellow, color: C.greenDark, border: "none", borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const inlineLink: React.CSSProperties = { color: C.green, fontWeight: 700, textDecoration: "underline", marginRight: 8, whiteSpace: "nowrap" };
const impactBox = (bg: string, border: string): React.CSSProperties => ({ background: bg, border: `1px solid ${border}`, borderRadius: 10, padding: "10px 12px" });
