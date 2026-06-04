"use client";
// SP bundle list — all statuses (system table look). + নতুন বান্ডেল creates a draft.
import React from "react";
import { useRouter } from "next/navigation";
import { useStore, activeCount, rejectedCount } from "@/lib/store";
import type { Bundle } from "@/lib/types";
import { bn } from "@/lib/data";
import { C } from "@/lib/theme";
import { BundleStatusChip } from "@/components/StatusChip";

function statusChip(b: Bundle) {
  switch (b.status) {
    case "Draft":
      return <BundleStatusChip kind="draft" label="ড্রাফট" />;
    case "SubmittedToCG":
      return <BundleStatusChip kind="submitted" label="CG-তে সাবমিটেড" />;
    case "PMUApproved":
      return <BundleStatusChip kind="terminal" label="PMU অনুমোদিত" />;
    case "Rejected":
      return <BundleStatusChip kind="rejected" label="প্রত্যাখ্যাত" />;
    default:
      return <BundleStatusChip kind="fwd" label={"ফরোয়ার্ডেড (" + stageName(b.status) + ")"} />;
  }
}
function stageName(s: Bundle["status"]) {
  return s === "AtUCC" ? "UCC" : s === "AtMIS" ? "MIS" : s === "AtMNT" ? "MNT" : s === "AtPMU" ? "PMU" : "";
}

export default function SpList() {
  const { state, dispatch } = useStore();
  const router = useRouter();

  return (
    <div style={{ maxWidth: 1320, margin: "0 auto", padding: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <h2 style={{ fontSize: 18, margin: 0, color: C.text }}>📋 আমার বান্ডেল তালিকা</h2>
        <button
          onClick={() => dispatch({ type: "CREATE_DRAFT" })}
          style={{ background: C.green, color: "#fff", border: "none", borderRadius: 10, padding: "10px 18px", fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
        >
          + নতুন বান্ডেল
        </button>
      </div>
      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflow: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {["ক্র.নং", "বান্ডেলের নাম", "তারিখ", "মোট জরিপ", "স্ট্যাটাস", "মোট গৃহীত", "মোট প্রত্যাখ্যাত", "ক্রিয়া"].map((h, i) => (
                  <th key={h} style={{ ...th, textAlign: i === 0 || i === 3 || i === 5 || i === 6 ? "center" : "left" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {state.bundles.map((b, i) => {
                const acted = b.status !== "Draft";
                return (
                  <tr key={b.id}>
                    <td style={{ ...td, textAlign: "center" }}>{bn(i + 1)}</td>
                    <td style={td}>
                      <b>{b.name}</b>
                    </td>
                    <td style={td}>{b.createdDate}</td>
                    <td style={{ ...td, textAlign: "center" }}>{bn(b.members.length)}</td>
                    <td style={td}>{statusChip(b)}</td>
                    <td style={{ ...td, textAlign: "center" }}>{acted ? bn(activeCount(b)) : "—"}</td>
                    <td style={{ ...td, textAlign: "center" }}>{acted ? bn(rejectedCount(b)) : "—"}</td>
                    <td style={td}>
                      <button
                        onClick={() => router.push("/sp/" + b.id)}
                        style={{ border: "none", background: "none", color: C.green, cursor: "pointer", fontSize: 13, fontWeight: 700, textDecoration: "underline", fontFamily: "inherit" }}
                      >
                        {b.status === "Draft" ? "ম্যানেজ করুন" : "দেখুন"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div style={{ padding: "10px 16px", fontSize: 12, color: C.muted }}>
          ℹ সাবমিট করা বান্ডেল সার্ভিস প্রোভাইডারের কাছে শুধু পঠনযোগ্য (CG প্রথম ক্রিয়ার আগে রিকল করা যায়)।
        </div>
      </div>
    </div>
  );
}

const th: React.CSSProperties = { fontSize: 12, color: C.text, fontWeight: 700, padding: "10px 8px", borderBottom: `1px solid ${C.line}`, background: "#fbfcfb" };
const td: React.CSSProperties = { padding: "9px 8px", borderBottom: "1px dashed #cfd8d4", verticalAlign: "middle" };
