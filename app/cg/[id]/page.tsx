"use client";
// CG flat review (Q14/Q18) — NO segment tray.
//  Header: photocopy tag chips (frozen rules) + live counts.
//  Three actions: Reject-selected (disabled until selection; required-reason modal; permanent ban; undo until forward),
//                 Add More (sub-view; MultiSelect offering ONLY photocopied tags, AND semantics; staged → CG-attributed),
//                 Forward (confirm modal w/ counts; direct-resume to requesting wing when fulfilling a return).
//  Plus whole-bundle reject (danger → safeguards modal: mandatory remarks + "all N PERMANENTLY banned").
//  AuditDrawer. Read-only after forward.
import React, { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useStore, activeCount, rejectedCount, STAGE_LABEL, bundleStage } from "@/lib/store";
import {
  PEOPLE,
  LBL,
  bn,
  type SelKey,
  type PrefKey,
  type TagKey,
  type Person,
} from "@/lib/data";
import { C } from "@/lib/theme";
import ReviewList, { PhotocopyTagsRow } from "@/components/ReviewList";
import RejectModal from "@/components/RejectModal";
import Modal from "@/components/Modal";
import AuditDrawer from "@/components/AuditDrawer";
import MultiSelect from "@/components/MultiSelect";
import PeopleTable, { type Row } from "@/components/PeopleTable";
import { StatusBadge } from "@/components/StatusChip";

export default function CgReview() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { dispatch, bundle, personStatus } = useStore();
  const b = bundle(id);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejectOpen, setRejectOpen] = useState(false);
  const [forwardOpen, setForwardOpen] = useState(false);
  const [bundleRejectOpen, setBundleRejectOpen] = useState(false);
  const [bundleRejectReason, setBundleRejectReason] = useState("");
  const [auditOpen, setAuditOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Add-More sub-view state: pending vs applied photocopy-tag filters + staged picks.
  const [pendSel, setPendSel] = useState<SelKey[]>([]);
  const [pendPref, setPendPref] = useState<PrefKey[]>([]);
  const [appliedSel, setAppliedSel] = useState<SelKey[]>([]);
  const [appliedPref, setAppliedPref] = useState<PrefKey[]>([]);
  const [staged, setStaged] = useState<Set<string>>(new Set());

  const toast = (m: string) => {
    setToastMsg(m);
    window.setTimeout(() => setToastMsg(null), 3500);
  };

  const stage = b ? bundleStage(b) : null;
  // CG screen only acts while the bundle is at CG.
  const readOnly = !b || stage !== "cg";

  // Add-More filtering uses ONLY the bundle's photocopied tags (Q12-B). Restrict the dropdowns.
  const photoSel = (b?.photocopy?.sel ?? []) as SelKey[];
  const photoPref = (b?.photocopy?.pref ?? []) as PrefKey[];

  const memberIds = useMemo(() => new Set((b?.members ?? []).map((m) => m.personId)), [b]);

  // Add-More candidate pool (photocopy AND filter). Computed unconditionally (hooks order) — does not depend on `b`.
  const addCandidates: Person[] = useMemo(() => {
    return [...PEOPLE]
      .sort((a, c) => c.date.localeCompare(a.date))
      .filter((p) => appliedSel.every((k) => p.sel.includes(k)) && appliedPref.every((k) => p.pref.includes(k)));
  }, [appliedSel, appliedPref]);

  if (!b) {
    return (
      <div style={{ maxWidth: 800, margin: "40px auto", padding: 24, color: C.muted }}>
        বান্ডেল পাওয়া যায়নি।{" "}
        <button onClick={() => router.push("/cg")} style={linkBtn}>
          ← CG ইনবক্স
        </button>
      </div>
    );
  }

  const returningTo = b.returnedToCgFrom ?? null;
  const canUndoReject = stage === "cg"; // undo allowed until CG forwards

  const onReject = (reason: string) => {
    dispatch({ type: "REJECT_MEMBERS", bundleId: b.id, stage: "cg", personIds: [...selected], reason });
    toast(`🔴 ${bn(selected.size)} জন প্রত্যাখ্যাত (স্থায়ী ব্যান)`);
    setSelected(new Set());
    setRejectOpen(false);
  };

  const onForward = () => {
    dispatch({ type: "FORWARD", bundleId: b.id, stage: "cg" });
    setForwardOpen(false);
    const dest = returningTo ? STAGE_LABEL[returningTo] : STAGE_LABEL.ucc;
    toast(`➡ ${dest}-এ ফরোয়ার্ড হলো`);
    router.push("/cg");
  };

  const onBundleReject = () => {
    if (!bundleRejectReason.trim()) return;
    dispatch({ type: "WHOLE_BUNDLE_REJECT", bundleId: b.id, stage: "cg", reason: bundleRejectReason.trim() });
    setBundleRejectOpen(false);
    toast("⛔ সম্পূর্ণ বান্ডেল প্রত্যাখ্যাত — সব সদস্য স্থায়ী ব্যান");
    router.push("/cg");
  };

  // ---- Add-More: apply photocopy-tag filters (exclude existing members / banned / locked / PB at row level) ----
  const applyAdd = () => {
    setAppliedSel([...pendSel]);
    setAppliedPref([...pendPref]);
  };

  const stageAdd = () => {
    if (!staged.size) return;
    dispatch({ type: "CG_ADD_MEMBERS", bundleId: b.id, personIds: [...staged] });
    toast(`🟢 ${bn(staged.size)} জন কমিটি-সংযোজন হিসেবে যোগ হলো`);
    setStaged(new Set());
    setAppliedSel([]);
    setAppliedPref([]);
    setPendSel([]);
    setPendPref([]);
    setAddOpen(false);
  };

  const addRows: Row[] = addCandidates.map((p) => {
    const inB = memberIds.has(p.id);
    const st = personStatus(p.id);
    const blocked = !inB && (st === "banned" || st === "locked" || st === "potentialBeneficiary");
    const stagedHere = staged.has(p.id);
    let statusCell: React.ReactNode;
    if (inB) statusCell = <StatusBadge kind="cgAdded" label="ইতিমধ্যে বান্ডেলে" />;
    else if (stagedHere) statusCell = <StatusBadge kind="staged" label="⏳ স্টেজ করা" />;
    else if (st === "banned") statusCell = <StatusBadge kind="banned" label="🔴 ব্যান" />;
    else if (st === "locked") statusCell = <StatusBadge kind="otherBundle" label="🟢 অন্য বান্ডেলে" />;
    else if (st === "potentialBeneficiary") statusCell = <StatusBadge kind="potentialBeneficiary" label="🟢 সম্ভাব্য উপকারভোগী" />;
    else statusCell = <span style={{ color: C.muted, fontSize: 11 }}>মুক্ত (ফ্রি)</span>;
    return {
      person: p,
      checked: inB || stagedHere,
      disabled: inB || blocked,
      disabledTitle: inB ? "ইতিমধ্যে বান্ডেলে" : "লকড/ব্যান/সম্ভাব্য উপকারভোগী — যোগ করা যাবে না",
      rowTint: inB ? "cgAdded" : stagedHere ? "staged" : blocked ? "disabled" : "none",
      statusCell,
    };
  });

  const appliedTags: TagKey[] = [...appliedSel, ...appliedPref];

  return (
    <div style={{ maxWidth: 1320, margin: "0 auto", padding: 16 }}>
      <button onClick={() => router.push("/cg")} style={linkBtn}>
        ← CG ইনবক্স
      </button>

      {/* header */}
      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: 16, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <h2 style={{ fontSize: 18, margin: 0, color: C.text }}>
            🏛 CG রিভিউ — {b.name}
          </h2>
          <button onClick={() => setAuditOpen(true)} style={auditBtn}>
            📜 অডিট লগ
          </button>
        </div>
        <div style={{ fontSize: 12.5, color: C.muted, marginTop: 4 }}>রামগতি উপজেলা — ২০২৬ সাইকেল · সমতল তালিকা (সেগমেন্ট/কোটা নেই)</div>

        {returningTo && (
          <div style={{ ...banner("#fff7df", "#ecd28a", "#7c5b00"), marginTop: 12, marginBottom: 0 }}>
            📨 {STAGE_LABEL[returningTo]} থেকে ফেরত — অনুরোধ: <i>&quot;{b.returnRequest}&quot;</i>। পূরণ করে ফরোয়ার্ড করলে বান্ডেল{" "}
            <b>সরাসরি {STAGE_LABEL[returningTo]}-এ</b> ফিরবে।
          </div>
        )}

        <PhotocopyTagsRow bundle={b} />

        {/* live counts */}
        <div style={{ display: "flex", gap: 18, marginTop: 12, flexWrap: "wrap" }}>
          <Counter label="মোট সদস্য" value={b.members.length} />
          <Counter label="সক্রিয়" value={activeCount(b)} tone={C.green} />
          <Counter label="প্রত্যাখ্যাত" value={rejectedCount(b)} tone={C.danger} />
          <Counter label="নির্বাচিত" value={selected.size} tone={C.yellowDark} />
        </div>

        {readOnly ? (
          <div style={{ ...banner("#eef2f1", "#cdd6d2", "#41514c"), marginTop: 12, marginBottom: 0 }}>
            🔒 এই বান্ডেল আর CG-তে নেই ({STAGE_LABEL[stage ?? "cg"] ?? "—"}) — পঠনযোগ্য।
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
            <button onClick={() => setAddOpen(true)} style={addBtn}>
              ➕ আরও যোগ করুন (ফটোকপি ট্যাগ)
            </button>
            <button onClick={() => setForwardOpen(true)} style={fwdBtn}>
              ➡ ফরোয়ার্ড {returningTo ? `(সরাসরি ${STAGE_LABEL[returningTo]})` : "(→ UCC)"}
            </button>
            <button onClick={() => setBundleRejectOpen(true)} style={nukeBtn} title="সম্পূর্ণ বান্ডেল প্রত্যাখ্যান — সব সদস্য ব্যান">
              ⛔ সম্পূর্ণ বান্ডেল প্রত্যাখ্যান
            </button>
          </div>
        )}
      </div>

      {/* flat review list */}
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
          setSelected(() => {
            if (!checked) return new Set();
            return new Set(b.members.filter((m) => m.status === "active").map((m) => m.personId));
          })
        }
        readOnly={readOnly}
        canUndoReject={canUndoReject}
        onUndoReject={(pid) => dispatch({ type: "UNDO_REJECT", bundleId: b.id, personId: pid })}
      />

      {/* reject-selected required-reason modal */}
      {rejectOpen && (
        <RejectModal personIds={[...selected]} onConfirm={onReject} onClose={() => setRejectOpen(false)} />
      )}

      {/* forward confirm modal */}
      {forwardOpen && (
        <Modal title="ফরোয়ার্ড নিশ্চিত করুন" titleKind="fwd" onClose={() => setForwardOpen(false)}>
          <div style={{ fontSize: 13, lineHeight: 1.6, marginBottom: 12 }}>
            {returningTo ? (
              <>
                এই বান্ডেল <b>সরাসরি {STAGE_LABEL[returningTo]}-এ</b> ফিরে যাবে (মাঝের ধাপ বাদ — Q19)।
              </>
            ) : (
              <>
                এই বান্ডেল <b>{STAGE_LABEL.ucc}-এ</b> ফরোয়ার্ড হবে।
              </>
            )}
          </div>
          <div style={countBox}>
            <span>সক্রিয় (ফরোয়ার্ড হবে): <b style={{ color: C.green }}>{bn(activeCount(b))}</b></span>
            <span>প্রত্যাখ্যাত: <b style={{ color: C.danger }}>{bn(rejectedCount(b))}</b></span>
            <span>কমিটি সংযোজিত: <b style={{ color: "#0f766e" }}>{bn(b.members.filter((m) => m.addedByStage === "cg").length)}</b></span>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
            <button onClick={() => setForwardOpen(false)} style={ghostBtn}>ফিরে যান</button>
            <button onClick={onForward} style={fwdBtn}>ফরোয়ার্ড নিশ্চিত করুন</button>
          </div>
        </Modal>
      )}

      {/* whole-bundle reject safeguards modal */}
      {bundleRejectOpen && (
        <Modal title="⛔ সম্পূর্ণ বান্ডেল প্রত্যাখ্যান" titleKind="danger" onClose={() => setBundleRejectOpen(false)}>
          <div style={{ fontSize: 13, lineHeight: 1.6, marginBottom: 10 }}>
            এটি <b>নিউক্লিয়ার অপশন</b> — বান্ডেলের <b style={{ color: C.danger }}>সব {bn(activeCount(b))} জন সক্রিয় সদস্য স্থায়ীভাবে ব্যান</b> হবেন (কেবল অ্যাডমিন আপিলের মাধ্যমে ফেরানো সম্ভব)।
          </div>
          <label style={{ display: "block", fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
            মন্তব্য বাধ্যতামূলক <span style={{ color: C.danger }}>*</span>
          </label>
          <textarea
            autoFocus
            value={bundleRejectReason}
            onChange={(e) => setBundleRejectReason(e.target.value)}
            placeholder="সম্পূর্ণ বান্ডেল প্রত্যাখ্যানের কারণ (যেমন: তালিকাজুড়ে জালিয়াতি)..."
            style={textarea}
          />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
            <button onClick={() => setBundleRejectOpen(false)} style={ghostBtn}>বাতিল</button>
            <button
              onClick={onBundleReject}
              disabled={!bundleRejectReason.trim()}
              style={{ ...dangerBtn, opacity: bundleRejectReason.trim() ? 1 : 0.5, cursor: bundleRejectReason.trim() ? "pointer" : "not-allowed" }}
            >
              সব {bn(activeCount(b))} জনকে স্থায়ী ব্যান করুন
            </button>
          </div>
        </Modal>
      )}

      {/* Add-More sub-view modal */}
      {addOpen && (
        <Modal title="➕ আরও যোগ করুন — শুধু ফটোকপি ট্যাগ" titleKind="fwd" onClose={() => setAddOpen(false)} maxWidth={1040}>
          <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 12, lineHeight: 1.5 }}>
            ফিল্টার শুধু এই বান্ডেলের <b>ফটোকপি ট্যাগ</b> থেকে (সাবমিটের দিনের নিয়ম) — AND সিমান্টিক্স। অথবা ফিল্টার ছাড়াই ম্যানুয়াল নির্বাচন। যুক্ত সদস্যরা <b>কমিটি-সংযোজিত</b> হিসেবে চিহ্নিত হবেন।
          </div>
          {photoSel.length === 0 && photoPref.length === 0 ? (
            <div style={{ fontSize: 12.5, color: C.amber, marginBottom: 10 }}>এই বান্ডেলে কোনো ফটোকপি ট্যাগ নেই — শুধু ম্যানুয়াল নির্বাচন সম্ভব।</div>
          ) : null}
          <div style={{ display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap", marginBottom: 8 }}>
            {photoPref.length > 0 && (
              <MultiSelect label="প্রেফারেন্স (ফটোকপি)" keys={photoPref as TagKey[]} value={pendPref as TagKey[]} onChange={(n) => setPendPref(n as PrefKey[])} chipKind="pref" />
            )}
            {photoSel.length > 0 && (
              <MultiSelect label="সিলেকশন (ফটোকপি)" keys={photoSel as TagKey[]} value={pendSel as TagKey[]} onChange={(n) => setPendSel(n as SelKey[])} chipKind="sel" />
            )}
            <button onClick={applyAdd} style={applyBtn}>এপ্লাই করুন</button>
            <button
              onClick={() => {
                setPendSel([]);
                setPendPref([]);
                setAppliedSel([]);
                setAppliedPref([]);
              }}
              style={ghostBtn}
              title="ফিল্টার মুছুন (ম্যানুয়াল)"
            >
              ⟳ ম্যানুয়াল
            </button>
          </div>
          <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 10 }}>
            {appliedTags.length ? (
              <>প্রযোজ্য (AND): <b style={{ color: C.green }}>{appliedTags.map((k) => LBL[k]).join(" + ")}</b></>
            ) : (
              <>কোনো ফিল্টার নেই — সম্পূর্ণ স্যানিটাইজড পুল (ম্যানুয়াল নির্বাচন)</>
            )}
          </div>

          <PeopleTable
            rows={addRows}
            showDate
            onToggle={(pid, checked) =>
              setStaged((prev) => {
                const next = new Set(prev);
                if (checked) next.add(pid);
                else next.delete(pid);
                return next;
              })
            }
            onToggleAll={(checked) =>
              setStaged((prev) => {
                const next = new Set(prev);
                if (checked) addCandidates.filter((p) => !memberIds.has(p.id) && personStatus(p.id) === "free").forEach((p) => next.add(p.id));
                else addCandidates.forEach((p) => next.delete(p.id));
                return next;
              })
            }
            allChecked={false}
            emptyText="কোনো মিল নেই — AND ফিল্টার বা ম্যানুয়াল পুল"
          />

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 12 }}>
            <span style={{ fontSize: 12.5, color: C.muted }}>স্টেজ করা: <b>{bn(staged.size)}</b> জন</span>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setAddOpen(false)} style={ghostBtn}>বাতিল</button>
              <button
                onClick={stageAdd}
                disabled={staged.size === 0}
                style={{ ...addBtn, opacity: staged.size ? 1 : 0.5, cursor: staged.size ? "pointer" : "not-allowed" }}
              >
                🟢 {bn(staged.size)} জন কমিটি-সংযোজন করুন
              </button>
            </div>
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

/* ---------- inline styles ---------- */
const linkBtn: React.CSSProperties = { display: "inline-block", margin: "0 0 12px", fontSize: 12.5, color: C.green, cursor: "pointer", fontWeight: 700, background: "none", border: "none" };
const dangerBtn: React.CSSProperties = { background: C.danger, color: "#fff", border: "none", borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700, fontFamily: "inherit" };
const addBtn: React.CSSProperties = { background: C.green, color: "#fff", border: "none", borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const fwdBtn: React.CSSProperties = { background: C.greenDark, color: "#fff", border: "none", borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const nukeBtn: React.CSSProperties = { background: "#fff", color: C.danger, border: `1px solid ${C.danger}`, borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const ghostBtn: React.CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, color: C.muted, borderRadius: 10, padding: "10px 16px", fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const applyBtn: React.CSSProperties = { border: "none", borderRadius: 10, padding: "11px 22px", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", background: C.yellow };
const auditBtn: React.CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, color: C.green, borderRadius: 10, padding: "7px 13px", fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const textarea: React.CSSProperties = { width: "100%", minHeight: 80, border: `1px solid ${C.line}`, borderRadius: 8, padding: "9px 10px", fontSize: 13, fontFamily: "inherit", outline: "none", resize: "vertical" };
const countBox: React.CSSProperties = { display: "flex", gap: 18, flexWrap: "wrap", background: "#fbfcfb", border: `1px solid ${C.line}`, borderRadius: 10, padding: "10px 14px", fontSize: 13 };
const toastStyle: React.CSSProperties = { position: "fixed", right: 18, bottom: 18, zIndex: 90, background: "#1c2b27", color: "#fff", borderRadius: 10, padding: "10px 14px", fontSize: 12.5, boxShadow: "0 8px 24px rgba(0,0,0,.25)", maxWidth: 360 };
const banner = (bg: string, border: string, color: string): React.CSSProperties => ({ margin: "0 0 14px", padding: "10px 16px", background: bg, border: `1px solid ${border}`, borderRadius: 10, fontSize: 13, color, fontWeight: 700 });
