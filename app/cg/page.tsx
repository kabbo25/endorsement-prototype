"use client";
// CG committee bundle list — submitted bundles + bundles returned by a wing.
// Returned rows carry a request banner (Q19: wing return-to-CG with written request).
import React from "react";
import { useRouter } from "next/navigation";
import { useStore, activeCount, rejectedCount, STAGE_LABEL } from "@/lib/store";
import { bn } from "@/lib/data";
import { C } from "@/lib/theme";
import { BundleStatusChip } from "@/components/StatusChip";

export default function CgList() {
  const { state } = useStore();
  const router = useRouter();

  // CG sees every bundle currently sitting at CG: fresh submissions AND wing returns.
  const inbox = state.bundles.filter((b) => b.status === "SubmittedToCG");

  return (
    <div style={{ maxWidth: 1320, margin: "0 auto", padding: 16 }}>
      <div style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 18, margin: "0 0 4px", color: C.text }}>🏛 CG কমিটি — রিভিউ ইনবক্স</h2>
        <p style={{ fontSize: 12.5, color: C.muted, margin: 0 }}>
          সাবমিটেড বান্ডেল ও উইং থেকে ফেরত আসা বান্ডেল। রিভিউতে: প্রত্যাখ্যান (স্থায়ী ব্যান), আরও যোগ (ফটোকপি ট্যাগ), ফরোয়ার্ড।
        </p>
      </div>

      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflow: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {["ক্র.নং", "বান্ডেলের নাম", "তারিখ", "মোট সদস্য", "স্ট্যাটাস", "সক্রিয়", "প্রত্যাখ্যাত", "ক্রিয়া"].map((h, i) => (
                  <th key={h} style={{ ...th, textAlign: i === 0 || i === 3 || i === 5 || i === 6 ? "center" : "left" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {inbox.length ? (
                inbox.map((b, i) => {
                  const returned = !!b.returnedToCgFrom;
                  return (
                    <React.Fragment key={b.id}>
                      <tr>
                        <td style={{ ...td, textAlign: "center" }}>{bn(i + 1)}</td>
                        <td style={td}>
                          <b>{b.name}</b>
                        </td>
                        <td style={td}>{b.createdDate}</td>
                        <td style={{ ...td, textAlign: "center" }}>{bn(b.members.length)}</td>
                        <td style={td}>
                          {returned ? (
                            <BundleStatusChip kind="fwd" label={`${STAGE_LABEL[b.returnedToCgFrom!]} থেকে ফেরত`} />
                          ) : (
                            <BundleStatusChip kind="submitted" label="রিভিউয়ের অপেক্ষায়" />
                          )}
                        </td>
                        <td style={{ ...td, textAlign: "center" }}>{bn(activeCount(b))}</td>
                        <td style={{ ...td, textAlign: "center" }}>{bn(rejectedCount(b))}</td>
                        <td style={td}>
                          <button onClick={() => router.push("/cg/" + b.id)} style={reviewBtn}>
                            রিভিউ করুন →
                          </button>
                        </td>
                      </tr>
                      {returned && (
                        <tr>
                          <td colSpan={8} style={{ padding: "0 8px 10px" }}>
                            <div style={requestBanner}>
                              📨 <b>{STAGE_LABEL[b.returnedToCgFrom!]}</b> অনুরোধ পাঠিয়েছে:{" "}
                              <span style={{ fontStyle: "italic" }}>&quot;{b.returnRequest}&quot;</span>
                              <span style={{ display: "block", marginTop: 3, fontSize: 11, color: C.muted, fontStyle: "normal" }}>
                                অনুরোধ পূরণ করে ফরোয়ার্ড করলে বান্ডেল সরাসরি {STAGE_LABEL[b.returnedToCgFrom!]}-এ ফিরে যাবে (মাঝের ধাপ বাদ)।
                              </span>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", color: C.muted, padding: 28 }}>
                    রিভিউয়ের জন্য কোনো বান্ডেল নেই।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div style={{ padding: "10px 16px", fontSize: 12, color: C.muted }}>
          ℹ শুধু CG কমিটিই সদস্য যোগ করতে পারে (Q18/Q20)। উইং কেবল প্রত্যাখ্যান/ফরোয়ার্ড/CG-তে ফেরত পাঠাতে পারে।
        </div>
      </div>
    </div>
  );
}

const th: React.CSSProperties = { fontSize: 12, color: C.text, fontWeight: 700, padding: "10px 8px", borderBottom: `1px solid ${C.line}`, background: "#fbfcfb" };
const td: React.CSSProperties = { padding: "9px 8px", borderBottom: "1px dashed #cfd8d4", verticalAlign: "middle" };
const reviewBtn: React.CSSProperties = { border: "none", background: "none", color: C.green, cursor: "pointer", fontSize: 13, fontWeight: 700, textDecoration: "underline", fontFamily: "inherit" };
const requestBanner: React.CSSProperties = { background: "#fff7df", border: "1px solid #ecd28a", borderLeft: "3px solid #d9a300", borderRadius: 9, padding: "8px 12px", fontSize: 12.5, color: "#7c5b00" };
