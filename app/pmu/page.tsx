"use client";
// PMU — terminal stage (Q20).
//  List of bundles at PMU → Review.
//  Powers: Reject-selected (reason → permanent ban) + Final Approve
//          (confirm → every remaining active member becomes a Potential Beneficiary; bundle PMUApproved, terminal).
import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore, activeCount, rejectedCount, bundleStage } from "@/lib/store";
import { bn } from "@/lib/data";
import { C } from "@/lib/theme";
import ReviewList, { PhotocopyTagsRow } from "@/components/ReviewList";
import RejectModal from "@/components/RejectModal";
import Modal from "@/components/Modal";
import AuditDrawer from "@/components/AuditDrawer";
import { BundleStatusChip } from "@/components/StatusChip";

export default function PmuPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24, color: C.muted }}>লোড হচ্ছে…</div>}>
      <PmuScreen />
    </Suspense>
  );
}

function PmuScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const selected = params.get("bundle");
  const { state } = useStore();

  if (selected) return <PmuReview bundleId={selected} />;

  const inbox = state.bundles.filter((b) => bundleStage(b) === "pmu");
  return (
    <div style={{ maxWidth: 1320, margin: "0 auto", padding: 16 }}>
      <div style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 18, margin: "0 0 4px", color: C.text }}>✅ PMU — চূড়ান্ত অনুমোদন</h2>
        <p style={{ fontSize: 12.5, color: C.muted, margin: 0 }}>
          চেইনের শেষ ধাপ। প্রত্যাখ্যান (স্থায়ী ব্যান) করুন অথবা চূড়ান্ত অনুমোদন দিন — অবশিষ্ট সদস্যরা সম্ভাব্য উপকারভোগী হবেন।
        </p>
      </div>
      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflow: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {["ক্র.নং", "বান্ডেলের নাম", "তারিখ", "মোট সদস্য", "স্ট্যাটাস", "সক্রিয়", "প্রত্যাখ্যাত", "ক্রিয়া"].map((h, i) => (
                  <th key={h} style={{ ...th, textAlign: i === 0 || i === 3 || i === 5 || i === 6 ? "center" : "left" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {inbox.length ? (
                inbox.map((b, i) => (
                  <tr key={b.id}>
                    <td style={{ ...td, textAlign: "center" }}>{bn(i + 1)}</td>
                    <td style={td}><b>{b.name}</b></td>
                    <td style={td}>{b.createdDate}</td>
                    <td style={{ ...td, textAlign: "center" }}>{bn(b.members.length)}</td>
                    <td style={td}><BundleStatusChip kind="fwd" label="PMU-তে" /></td>
                    <td style={{ ...td, textAlign: "center" }}>{bn(activeCount(b))}</td>
                    <td style={{ ...td, textAlign: "center" }}>{bn(rejectedCount(b))}</td>
                    <td style={td}>
                      <button onClick={() => router.push(`/pmu?bundle=${b.id}`)} style={reviewBtn}>রিভিউ করুন →</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={8} style={{ textAlign: "center", color: C.muted, padding: 28 }}>PMU-তে কোনো বান্ডেল নেই।</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function PmuReview({ bundleId }: { bundleId: string }) {
  const router = useRouter();
  const { dispatch, bundle } = useStore();
  const b = bundle(bundleId);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejectOpen, setRejectOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toast = (m: string) => { setToastMsg(m); window.setTimeout(() => setToastMsg(null), 3500); };

  if (!b) {
    return (
      <div style={{ maxWidth: 800, margin: "40px auto", padding: 24, color: C.muted }}>
        বান্ডেল পাওয়া যায়নি। <button onClick={() => router.push("/pmu")} style={linkBtn}>← PMU ইনবক্স</button>
      </div>
    );
  }
  const readOnly = bundleStage(b) !== "pmu";

  const onReject = (reason: string) => {
    dispatch({ type: "REJECT_MEMBERS", bundleId: b.id, stage: "pmu", personIds: [...selected], reason });
    toast(`🔴 ${bn(selected.size)} জন প্রত্যাখ্যাত (স্থায়ী ব্যান)`);
    setSelected(new Set());
    setRejectOpen(false);
  };
  const onApprove = () => {
    dispatch({ type: "PMU_APPROVE", bundleId: b.id });
    setApproveOpen(false);
    toast(`🟢 চূড়ান্ত অনুমোদন — ${bn(activeCount(b))} জন সম্ভাব্য উপকারভোগী`);
    router.push("/beneficiaries");
  };

  return (
    <div style={{ maxWidth: 1320, margin: "0 auto", padding: 16 }}>
      <button onClick={() => router.push("/pmu")} style={linkBtn}>← PMU ইনবক্স</button>

      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: 16, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <h2 style={{ fontSize: 18, margin: 0, color: C.text }}>✅ PMU চূড়ান্ত রিভিউ — {b.name}</h2>
          <button onClick={() => setAuditOpen(true)} style={auditBtn}>📜 অডিট লগ</button>
        </div>
        <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>চেইনের শেষ ফিল্টার — অনুমোদন চূড়ান্ত (terminal)</div>
        <PhotocopyTagsRow bundle={b} />

        <div style={{ display: "flex", gap: 18, marginTop: 12, flexWrap: "wrap" }}>
          <Counter label="মোট সদস্য" value={b.members.length} />
          <Counter label="সক্রিয় (অনুমোদন পাবে)" value={activeCount(b)} tone={C.green} />
          <Counter label="প্রত্যাখ্যাত" value={rejectedCount(b)} tone={C.danger} />
          <Counter label="নির্বাচিত" value={selected.size} tone={C.yellowDark} />
        </div>

        {readOnly ? (
          <div style={{ ...banner("#eef2f1", "#cdd6d2", "#41514c"), marginTop: 12, marginBottom: 0 }}>
            🔒 এই বান্ডেল আর PMU-তে নেই {b.status === "PMUApproved" ? "— চূড়ান্ত অনুমোদিত" : ""} — পঠনযোগ্য।
          </div>
        ) : (
          <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
            <button
              onClick={() => setRejectOpen(true)}
              disabled={selected.size === 0}
              style={{ ...dangerBtn, opacity: selected.size ? 1 : 0.5, cursor: selected.size ? "pointer" : "not-allowed" }}
              title={selected.size ? undefined : "প্রথমে অন্তত একজন নির্বাচন করুন"}
            >
              🔴 নির্বাচিত প্রত্যাখ্যান ({bn(selected.size)})
            </button>
            <button onClick={() => setApproveOpen(true)} style={approveBtn}>✅ চূড়ান্ত অনুমোদন</button>
          </div>
        )}
      </div>

      <ReviewList
        bundle={b}
        selected={selected}
        onToggle={(pid, checked) =>
          setSelected((prev) => {
            const next = new Set(prev);
            if (checked) next.add(pid);
            else next.delete(pid);
            return next;
          })
        }
        onToggleAll={(checked) =>
          setSelected(() => (checked ? new Set(b.members.filter((m) => m.status === "active").map((m) => m.personId)) : new Set()))
        }
        readOnly={readOnly}
        canUndoReject={bundleStage(b) === "pmu"}
        onUndoReject={(pid) => dispatch({ type: "UNDO_REJECT", bundleId: b.id, personId: pid })}
      />

      {rejectOpen && <RejectModal personIds={[...selected]} onConfirm={onReject} onClose={() => setRejectOpen(false)} />}

      {approveOpen && (
        <Modal title="✅ চূড়ান্ত অনুমোদন নিশ্চিত করুন" titleKind="fwd" onClose={() => setApproveOpen(false)}>
          <div style={{ fontSize: 13, lineHeight: 1.6, marginBottom: 12 }}>
            অবশিষ্ট <b style={{ color: C.green }}>{bn(activeCount(b))} জন সক্রিয় সদস্য</b> এখন <b>সম্ভাব্য উপকারভোগী</b> হবেন (NEET প্রশিক্ষণের জন্য প্রস্তুত)। এই ক্রিয়া চূড়ান্ত — বান্ডেলটি বন্ধ হয়ে যাবে।
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button onClick={() => setApproveOpen(false)} style={ghostBtn}>ফিরে যান</button>
            <button onClick={onApprove} style={approveBtn}>চূড়ান্ত অনুমোদন দিন</button>
          </div>
        </Modal>
      )}

      <AuditDrawer bundle={b} open={auditOpen} onClose={() => setAuditOpen(false)} />
      {toastMsg && <div style={toastStyle}>{toastMsg}</div>}
    </div>
  );
}

function Counter({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div>
      <div style={{ fontSize: 22, fontWeight: 800, color: tone ?? C.text }}>{bn(value)}</div>
      <div style={{ fontSize: 11, color: C.muted }}>{label}</div>
    </div>
  );
}

const linkBtn: React.CSSProperties = { display: "inline-block", margin: "0 0 12px", fontSize: 12.5, color: C.green, cursor: "pointer", fontWeight: 700, background: "none", border: "none" };
const th: React.CSSProperties = { fontSize: 12, color: C.text, fontWeight: 700, padding: "10px 8px", borderBottom: `1px solid ${C.line}`, background: "#fbfcfb" };
const td: React.CSSProperties = { padding: "9px 8px", borderBottom: "1px dashed #cfd8d4", verticalAlign: "middle" };
const reviewBtn: React.CSSProperties = { border: "none", background: "none", color: C.green, cursor: "pointer", fontSize: 13, fontWeight: 700, textDecoration: "underline", fontFamily: "inherit" };
const dangerBtn: React.CSSProperties = { background: C.danger, color: "#fff", border: "none", borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700, fontFamily: "inherit" };
const approveBtn: React.CSSProperties = { background: C.green, color: "#fff", border: "none", borderRadius: 10, padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const ghostBtn: React.CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, color: C.muted, borderRadius: 10, padding: "10px 16px", fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const auditBtn: React.CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, color: C.green, borderRadius: 10, padding: "7px 13px", fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const toastStyle: React.CSSProperties = { position: "fixed", right: 18, bottom: 18, zIndex: 90, background: "#1c2b27", color: "#fff", borderRadius: 10, padding: "10px 14px", fontSize: 12.5, boxShadow: "0 8px 24px rgba(0,0,0,.25)", maxWidth: 360 };
const banner = (bg: string, border: string, color: string): React.CSSProperties => ({ margin: "0 0 14px", padding: "10px 16px", background: bg, border: `1px solid ${border}`, borderRadius: 10, fontSize: 13, color, fontWeight: 700 });
