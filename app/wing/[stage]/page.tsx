"use client";
// Wing review (UCC | MIS | MNT) — Q19/Q20.
//  List of bundles currently at this wing → Review.
//  Powers: Reject-selected (reason → permanent ban), Forward (→ next stage),
//          Return-to-CG (mandatory request textarea; bundle resumes DIRECTLY here after CG forwards).
//  Add is NOT available to wings (CG-exclusive). Read-only after acting.
import React, { Suspense, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useStore, activeCount, rejectedCount, STAGE_LABEL, bundleStage } from "@/lib/store";
import { bn } from "@/lib/data";
import { C } from "@/lib/theme";
import type { Stage } from "@/lib/types";
import ReviewList, { PhotocopyTagsRow } from "@/components/ReviewList";
import RejectModal from "@/components/RejectModal";
import Modal from "@/components/Modal";
import AuditDrawer from "@/components/AuditDrawer";
import { BundleStatusChip } from "@/components/StatusChip";

const WING_STAGES: Stage[] = ["ucc", "mis", "mnt"];
const NEXT_LABEL: Record<string, string> = { ucc: "MIS", mis: "MNT উইং", mnt: "PMU" };

export default function WingPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24, color: C.muted }}>লোড হচ্ছে…</div>}>
      <WingScreen />
    </Suspense>
  );
}

function WingScreen() {
  const { stage } = useParams<{ stage: string }>();
  const router = useRouter();
  const params = useSearchParams();
  const selectedBundle = params.get("bundle");
  const { state } = useStore();

  // validate param
  if (!WING_STAGES.includes(stage as Stage)) {
    return (
      <div style={{ maxWidth: 800, margin: "40px auto", padding: 24, color: C.muted }}>
        অজানা উইং: <code>{stage}</code> — বৈধ: ucc / mis / mnt।{" "}
        <button onClick={() => router.push("/")} style={linkBtn}>← হোম</button>
      </div>
    );
  }
  const st = stage as Stage;

  if (selectedBundle) return <WingReview stage={st} bundleId={selectedBundle} />;

  const inbox = state.bundles.filter((b) => bundleStage(b) === st);
  return (
    <div style={{ maxWidth: 1320, margin: "0 auto", padding: 16 }}>
      <div style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 18, margin: "0 0 4px", color: C.text }}>{STAGE_LABEL[st]} — রিভিউ ইনবক্স</h2>
        <p style={{ fontSize: 12.5, color: C.muted, margin: 0 }}>
          এই ধাপে থাকা বান্ডেল। ক্ষমতা: প্রত্যাখ্যান (স্থায়ী ব্যান), {NEXT_LABEL[st]}-এ ফরোয়ার্ড, CG-তে ফেরত (অনুরোধসহ)। সদস্য যোগ শুধু CG করতে পারে।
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
                    <td style={td}><BundleStatusChip kind="fwd" label={`${STAGE_LABEL[st]}-তে`} /></td>
                    <td style={{ ...td, textAlign: "center" }}>{bn(activeCount(b))}</td>
                    <td style={{ ...td, textAlign: "center" }}>{bn(rejectedCount(b))}</td>
                    <td style={td}>
                      <button onClick={() => router.push(`/wing/${st}?bundle=${b.id}`)} style={reviewBtn}>রিভিউ করুন →</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={8} style={{ textAlign: "center", color: C.muted, padding: 28 }}>এই ধাপে কোনো বান্ডেল নেই।</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function WingReview({ stage, bundleId }: { stage: Stage; bundleId: string }) {
  const router = useRouter();
  const { dispatch, bundle } = useStore();
  const b = bundle(bundleId);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejectOpen, setRejectOpen] = useState(false);
  const [forwardOpen, setForwardOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnReq, setReturnReq] = useState("");
  const [auditOpen, setAuditOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toast = (m: string) => { setToastMsg(m); window.setTimeout(() => setToastMsg(null), 3500); };

  const backToList = `/wing/${stage}`;
  if (!b) {
    return (
      <div style={{ maxWidth: 800, margin: "40px auto", padding: 24, color: C.muted }}>
        বান্ডেল পাওয়া যায়নি। <button onClick={() => router.push(backToList)} style={linkBtn}>← ইনবক্স</button>
      </div>
    );
  }
  const readOnly = bundleStage(b) !== stage;
  const canUndoReject = bundleStage(b) === stage;

  const onReject = (reason: string) => {
    dispatch({ type: "REJECT_MEMBERS", bundleId: b.id, stage, personIds: [...selected], reason });
    toast(`🔴 ${bn(selected.size)} জন প্রত্যাখ্যাত (স্থায়ী ব্যান)`);
    setSelected(new Set());
    setRejectOpen(false);
  };
  const onForward = () => {
    dispatch({ type: "FORWARD", bundleId: b.id, stage });
    setForwardOpen(false);
    toast(`➡ ${NEXT_LABEL[stage]}-এ ফরোয়ার্ড হলো`);
    router.push(backToList);
  };
  const onReturn = () => {
    if (!returnReq.trim()) return;
    dispatch({ type: "RETURN_TO_CG", bundleId: b.id, stage, request: returnReq.trim() });
    setReturnOpen(false);
    toast("↩ CG-তে ফেরত পাঠানো হলো (অনুরোধসহ)");
    router.push(backToList);
  };

  return (
    <div style={{ maxWidth: 1320, margin: "0 auto", padding: 16 }}>
      <button onClick={() => router.push(backToList)} style={linkBtn}>← {STAGE_LABEL[stage]} ইনবক্স</button>

      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: 16, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <h2 style={{ fontSize: 18, margin: 0, color: C.text }}>{STAGE_LABEL[stage]} রিভিউ — {b.name}</h2>
          <button onClick={() => setAuditOpen(true)} style={auditBtn}>📜 অডিট লগ</button>
        </div>
        <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>সমতল তালিকা · সদস্য যোগ শুধু CG (Q20)</div>
        <PhotocopyTagsRow bundle={b} />

        <div style={{ display: "flex", gap: 18, marginTop: 12, flexWrap: "wrap" }}>
          <Counter label="মোট সদস্য" value={b.members.length} />
          <Counter label="সক্রিয়" value={activeCount(b)} tone={C.green} />
          <Counter label="প্রত্যাখ্যাত" value={rejectedCount(b)} tone={C.danger} />
          <Counter label="নির্বাচিত" value={selected.size} tone={C.yellowDark} />
        </div>

        {readOnly ? (
          <div style={{ ...banner("#eef2f1", "#cdd6d2", "#41514c"), marginTop: 12, marginBottom: 0 }}>
            🔒 এই বান্ডেল আর {STAGE_LABEL[stage]}-এ নেই — পঠনযোগ্য।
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
            <button onClick={() => setForwardOpen(true)} style={fwdBtn}>➡ {NEXT_LABEL[stage]}-এ ফরোয়ার্ড</button>
            <button onClick={() => setReturnOpen(true)} style={returnBtn}>↩ CG-তে ফেরত (অনুরোধসহ)</button>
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
        canUndoReject={canUndoReject}
        onUndoReject={(pid) => dispatch({ type: "UNDO_REJECT", bundleId: b.id, personId: pid })}
      />

      {rejectOpen && <RejectModal personIds={[...selected]} onConfirm={onReject} onClose={() => setRejectOpen(false)} />}

      {forwardOpen && (
        <Modal title="ফরোয়ার্ড নিশ্চিত করুন" titleKind="fwd" onClose={() => setForwardOpen(false)}>
          <div style={{ fontSize: 13, lineHeight: 1.6, marginBottom: 12 }}>
            এই বান্ডেল <b>{NEXT_LABEL[stage]}-এ</b> ফরোয়ার্ড হবে। সক্রিয় সদস্য: <b style={{ color: C.green }}>{bn(activeCount(b))}</b>, প্রত্যাখ্যাত: <b style={{ color: C.danger }}>{bn(rejectedCount(b))}</b>।
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button onClick={() => setForwardOpen(false)} style={ghostBtn}>ফিরে যান</button>
            <button onClick={onForward} style={fwdBtn}>ফরোয়ার্ড নিশ্চিত করুন</button>
          </div>
        </Modal>
      )}

      {returnOpen && (
        <Modal title="↩ CG-তে ফেরত পাঠান" titleKind="fwd" onClose={() => setReturnOpen(false)}>
          <div style={{ fontSize: 13, lineHeight: 1.6, marginBottom: 10 }}>
            CG কমিটিকে অনুরোধসহ ফেরত পাঠান (যেমন: &quot;আরও ৩ জন যোগ করুন&quot;)। CG পূরণ করে ফরোয়ার্ড করলে বান্ডেল <b>সরাসরি {STAGE_LABEL[stage]}-এ</b> ফিরবে (মাঝের ধাপ বাদ — Q19)।
          </div>
          <label style={{ display: "block", fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
            লিখিত অনুরোধ বাধ্যতামূলক <span style={{ color: C.danger }}>*</span>
          </label>
          <textarea autoFocus value={returnReq} onChange={(e) => setReturnReq(e.target.value)} placeholder="অনুরোধ লিখুন..." style={textarea} />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
            <button onClick={() => setReturnOpen(false)} style={ghostBtn}>বাতিল</button>
            <button onClick={onReturn} disabled={!returnReq.trim()} style={{ ...returnBtn, opacity: returnReq.trim() ? 1 : 0.5, cursor: returnReq.trim() ? "pointer" : "not-allowed" }}>
              CG-তে ফেরত পাঠান
            </button>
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
const fwdBtn: React.CSSProperties = { background: C.greenDark, color: "#fff", border: "none", borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const returnBtn: React.CSSProperties = { background: C.yellow, color: C.greenDark, border: "none", borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const ghostBtn: React.CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, color: C.muted, borderRadius: 10, padding: "10px 16px", fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const auditBtn: React.CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, color: C.green, borderRadius: 10, padding: "7px 13px", fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const textarea: React.CSSProperties = { width: "100%", minHeight: 80, border: `1px solid ${C.line}`, borderRadius: 8, padding: "9px 10px", fontSize: 13, fontFamily: "inherit", outline: "none", resize: "vertical" };
const toastStyle: React.CSSProperties = { position: "fixed", right: 18, bottom: 18, zIndex: 90, background: "#1c2b27", color: "#fff", borderRadius: 10, padding: "10px 14px", fontSize: 12.5, boxShadow: "0 8px 24px rgba(0,0,0,.25)", maxWidth: 360 };
const banner = (bg: string, border: string, color: string): React.CSSProperties => ({ margin: "0 0 14px", padding: "10px 16px", background: bg, border: `1px solid ${border}`, borderRadius: 10, fontSize: 13, color, fontWeight: 700 });
