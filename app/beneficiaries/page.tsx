"use client";
// Potential Beneficiary list (Q20) — flat, print-style header, search box.
// Populated from livePersonStatus === "potentialBeneficiary": baseline PB people +
// active members of any PMUApproved bundle.
import React, { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { PEOPLE, bn, fmtDate, TODAY } from "@/lib/data";
import { C } from "@/lib/theme";
import { TagChips } from "@/components/StatusChip";

export default function Beneficiaries() {
  const { personStatus } = useStore();
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const pb = PEOPLE.filter((p) => personStatus(p.id) === "potentialBeneficiary");
    const needle = q.trim().toLowerCase();
    const filtered = needle
      ? pb.filter((p) => p.name.toLowerCase().includes(needle) || p.id.toLowerCase().includes(needle) || p.loc.toLowerCase().includes(needle))
      : pb;
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "bn"));
  }, [q, personStatus]);

  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: 16 }}>
      {/* print-style header */}
      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: "18px 20px", marginBottom: 14, textAlign: "center" }}>
        <div style={{ fontSize: 12.5, color: C.muted }}>গণপ্রজাতন্ত্রী বাংলাদেশ সরকার · EARN — উপকারভোগী ব্যবস্থাপনা</div>
        <h2 style={{ fontSize: 19, margin: "6px 0 2px", color: C.greenDark }}>📋 সম্ভাব্য উপকারভোগী তালিকা</h2>
        <div style={{ fontSize: 12, color: C.muted }}>PMU চূড়ান্ত অনুমোদনের পর তৈরি · মুদ্রণের তারিখ: {TODAY}</div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10, flexWrap: "wrap" }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="🔍 নাম / আইডি / অবস্থান দিয়ে খুঁজুন..."
          style={{ flex: 1, minWidth: 260, border: `1px solid ${C.line}`, borderRadius: 10, padding: "10px 12px", fontSize: 13, fontFamily: "inherit", outline: "none" }}
        />
        <button onClick={() => typeof window !== "undefined" && window.print()} style={printBtn}>🖨 প্রিন্ট</button>
      </div>

      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflow: "auto", maxHeight: "66vh" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {["ক্র.নং", "রেসপন্স আইডি", "নাম ও যোগাযোগ", "লিঙ্গ", "অবস্থান", "জরিপের তারিখ", "ট্যাগ"].map((h, i) => (
                  <th key={h} style={{ ...th, textAlign: i === 0 ? "center" : "left" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.length ? (
                list.map((p, i) => (
                  <tr key={p.id}>
                    <td style={{ ...td, textAlign: "center" }}>{bn(i + 1)}</td>
                    <td style={td}>{p.id}</td>
                    <td style={td}>
                      <b style={{ display: "block" }}>{p.name}</b>
                      <span style={{ color: C.muted, fontSize: 11.5 }}>{p.ph}</span>
                    </td>
                    <td style={td}>{p.g}</td>
                    <td style={td}>{p.loc}</td>
                    <td style={{ ...td, whiteSpace: "nowrap" }}>{fmtDate(p.date)}</td>
                    <td style={td}><TagChips sel={p.sel} pref={p.pref} /></td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: C.muted, padding: 28 }}>
                    {q.trim() ? "খোঁজার সাথে কোনো মিল নেই।" : "এখনো কোনো সম্ভাব্য উপকারভোগী নেই — PMU কোনো বান্ডেল অনুমোদন করলে এখানে যোগ হবে।"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div style={{ padding: "10px 16px", fontSize: 12, color: C.muted, display: "flex", justifyContent: "space-between" }}>
          <span>মোট সম্ভাব্য উপকারভোগী: <b>{bn(list.length)}</b> জন</span>
          <span>সমতল তালিকা — থ্রোঅ্যাওয়ে প্রোটোটাইপ</span>
        </div>
      </div>
    </div>
  );
}

const th: React.CSSProperties = { fontSize: 12, color: C.text, fontWeight: 700, padding: "10px 8px", borderBottom: `1px solid ${C.line}`, background: "#fbfcfb", position: "sticky", top: 0 };
const td: React.CSSProperties = { padding: "9px 8px", borderBottom: "1px dashed #cfd8d4", verticalAlign: "middle" };
const printBtn: React.CSSProperties = { background: C.greenDark, color: "#fff", border: "none", borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
