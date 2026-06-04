"use client";
// SP BUILD / EDIT screen — ported from bundle-build + bundle-edit prototypes.
// Filter dropdowns (AND) + apply, status-aware chronological grid, summary pills, staging +
// add-to-bundle, segment tray (focus = union view, stale handling), display-only progress,
// save draft, submit (stale acknowledge modal), recall.
import React, { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import {
  PEOPLE,
  LBL,
  SEL_KEYS,
  PREF_KEYS,
  bn,
  segKeyOf,
  segLabelOf,
  type SelKey,
  type PrefKey,
  type TagKey,
  type Person,
  type PersonStatus,
} from "@/lib/data";
import { C } from "@/lib/theme";
import MultiSelect from "@/components/MultiSelect";
import PeopleTable, { type Row } from "@/components/PeopleTable";
import SegmentTray from "@/components/SegmentTray";
import SummaryPills, { type Pill } from "@/components/SummaryPills";
import AuditDrawer from "@/components/AuditDrawer";
import Modal from "@/components/Modal";
import { StatusBadge } from "@/components/StatusChip";

const PEOPLE_SORTED = [...PEOPLE].sort((a, b) => b.date.localeCompare(a.date));

// lifecycle status -> grid badge
function lifecycleBadge(st: PersonStatus, inThisBundle: boolean) {
  if (inThisBundle) return <StatusBadge kind="draft" label="🟡 ড্রাফট — এই বান্ডেলে" />;
  switch (st) {
    case "banned":
      return <StatusBadge kind="banned" label="🔴 প্রত্যাখ্যাত (ব্যান)" />;
    case "potentialBeneficiary":
      return <StatusBadge kind="potentialBeneficiary" label="🟢 সম্ভাব্য উপকারভোগী" />;
    case "locked":
      return <StatusBadge kind="otherBundle" label="🟢 অন্য বান্ডেলে" />;
    default:
      return <span style={{ color: C.muted, fontSize: 11 }}>মুক্ত (ফ্রি)</span>;
  }
}

export default function SpEdit() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { state, dispatch, bundle, personStatus } = useStore();
  const b = bundle(id);

  // pending vs applied filters
  const [pendSel, setPendSel] = useState<SelKey[]>([]);
  const [pendPref, setPendPref] = useState<PrefKey[]>([]);
  const [appliedSel, setAppliedSel] = useState<SelKey[]>([]);
  const [appliedPref, setAppliedPref] = useState<PrefKey[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [staged, setStaged] = useState<Set<string>>(new Set());
  const [focusSegKey, setFocusSegKey] = useState<string | null>(null);
  const [staleOnly, setStaleOnly] = useState<string | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [submitModal, setSubmitModal] = useState(false);
  const [remarkModal, setRemarkModal] = useState<{ segKey: string; value: string } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const blEdited = state.tagSim.blEdited;
  const isDraft = b?.status === "Draft";
  const readOnly = !isDraft;

  // stale ids: when BL edited, BL-segment members lacking L1 fail the new (age) rule.
  const staleIdsBySeg = useMemo(() => {
    const out: Record<string, string[]> = {};
    if (!b || !blEdited) return out;
    for (const seg of b.segments) {
      if (!seg.sel.includes("BL")) continue;
      const ids = b.members
        .filter((m) => m.segKey === seg.key)
        .map((m) => m.personId)
        .filter((pid) => {
          const p = PEOPLE.find((x) => x.id === pid);
          return p && !p.sel.includes("L1");
        });
      if (ids.length) out[seg.key] = ids;
    }
    return out;
  }, [b, blEdited]);
  const allStaleIds = useMemo(() => new Set(Object.values(staleIdsBySeg).flat()), [staleIdsBySeg]);

  const memberIds = useMemo(() => new Set((b?.members ?? []).map((m) => m.personId)), [b]);

  const toast = (m: string) => {
    setToastMsg(m);
    window.setTimeout(() => setToastMsg(null), 3500);
  };

  if (!b) {
    return (
      <div style={{ maxWidth: 800, margin: "40px auto", padding: 24, color: C.muted }}>
        বান্ডেল পাওয়া যায়নি। <button onClick={() => router.push("/sp")} style={linkBtn}>← তালিকায় ফিরুন</button>
      </div>
    );
  }

  const matches = (p: Person) =>
    appliedSel.every((k) => p.sel.includes(k)) && appliedPref.every((k) => p.pref.includes(k));
  const statusMatch = (p: Person) => {
    if (statusFilter === "all") return true;
    const st = memberIds.has(p.id) ? "draft" : personStatus(p.id);
    if (statusFilter === "free") return st === "free";
    if (statusFilter === "draft") return st === "draft";
    return st === statusFilter;
  };

  // visible rows (stale-only > segment focus union > tag+pill)
  let visible: Person[];
  if (staleOnly) {
    const ids = staleIdsBySeg[staleOnly] ?? [];
    visible = PEOPLE_SORTED.filter((p) => ids.includes(p.id));
  } else if (focusSegKey) {
    const segMemberIds = new Set(b.members.filter((m) => m.segKey === focusSegKey).map((m) => m.personId));
    visible = PEOPLE_SORTED.filter((p) => (matches(p) && statusMatch(p)) || segMemberIds.has(p.id));
  } else {
    visible = PEOPLE_SORTED.filter((p) => matches(p) && statusMatch(p));
  }

  const applyFilters = () => {
    setAppliedSel([...pendSel]);
    setAppliedPref([...pendPref]);
    setFocusSegKey(null);
    setStaleOnly(null);
    if (memberIds.size && (pendSel.length || pendPref.length)) {
      toast("🔒 ফিল্টার শুধু ভিউ বদলায় — বান্ডেলের সেগমেন্ট অপরিবর্তিত");
    }
  };
  const clearFilters = () => {
    setPendSel([]);
    setPendPref([]);
    setAppliedSel([]);
    setAppliedPref([]);
    setFocusSegKey(null);
    setStaleOnly(null);
  };

  const focusSegment = (segKey: string, sel: SelKey[], pref: PrefKey[]) => {
    setPendSel([...sel]);
    setPendPref([...pref]);
    setAppliedSel([...sel]);
    setAppliedPref([...pref]);
    setStaleOnly(null);
    setFocusSegKey(segKey);
    toast("🔁 সেগমেন্টের ট্যাগ-সেট প্রি-সিলেক্টেড — সদস্যরা সবসময় দৃশ্যমান (ইউনিয়ন ভিউ)");
  };

  const addToBundle = () => {
    if (!staged.size) return;
    dispatch({ type: "ADD_SEGMENT_MEMBERS", bundleId: b.id, sel: appliedSel, pref: appliedPref, personIds: [...staged] });
    const label = segLabelOf(appliedSel, appliedPref);
    toast(`✅ ${bn(staged.size)} জন যোগ হলো: ${label}`);
    setStaged(new Set());
  };

  const toggleStage = (pid: string, checked: boolean) => {
    setStaged((prev) => {
      const next = new Set(prev);
      if (checked) next.add(pid);
      else next.delete(pid);
      return next;
    });
  };

  const onSubmit = () => {
    const staleMembers = b.members.filter((m) => allStaleIds.has(m.personId));
    if (staleMembers.length) {
      setSubmitModal(true);
    } else {
      dispatch({ type: "SUBMIT_BUNDLE", bundleId: b.id });
      toast("📤 CG-তে সাবমিট হলো (ফটোকপি সংরক্ষিত)");
    }
  };
  const confirmSubmit = () => {
    dispatch({ type: "SUBMIT_BUNDLE", bundleId: b.id });
    setSubmitModal(false);
    toast("📤 সাবমিট হলো — স্টেল সদস্যদের স্বীকৃতিসহ");
  };

  // pills
  const pillCount = (k: string) =>
    PEOPLE.filter((p) => {
      const st = memberIds.has(p.id) ? "draft" : personStatus(p.id);
      if (k === "all") return true;
      if (k === "free") return st === "free";
      return st === k;
    }).length;
  const pills: Pill[] = [
    { key: "all", label: "সব", count: pillCount("all") },
    { key: "draft", label: "ড্রাফট", count: pillCount("draft") },
    { key: "banned", label: "প্রত্যাখ্যাত", count: pillCount("banned") },
    { key: "locked", label: "অন্য বান্ডেলে", count: pillCount("locked") },
    { key: "potentialBeneficiary", label: "সম্ভাব্য উপকারভোগী", count: pillCount("potentialBeneficiary") },
    { key: "free", label: "মুক্ত", count: pillCount("free") },
  ];

  const appliedTags: TagKey[] = [...appliedSel, ...appliedPref];

  const rows: Row[] = visible.map((p) => {
    const inB = memberIds.has(p.id);
    const st = personStatus(p.id);
    const isStale = blEdited && allStaleIds.has(p.id);
    // blocked from staging: locked elsewhere / banned / PB (not in this bundle)
    const blocked = !inB && (st === "banned" || st === "locked" || st === "potentialBeneficiary");
    const stagedHere = staged.has(p.id);
    let statusCell: React.ReactNode = lifecycleBadge(st, inB);
    if (inB) {
      const seg = b.segments.find((s) => s.key === b.members.find((m) => m.personId === p.id)?.segKey);
      const segLbl = seg ? (seg.key === "CGADD" ? "কমিটি সংযোজন" : segLabelOf(seg.sel, seg.pref)) : "";
      statusCell = (
        <span>
          {lifecycleBadge(st, true)}
          {segLbl && <span style={{ display: "block", fontSize: 10.5, color: C.muted, marginTop: 2 }}>{segLbl}</span>}
          {isStale && <span style={{ display: "block", marginTop: 4 }}><StatusBadge kind="staged" label="⚠ নতুন নিয়মে আর মেলে না" /></span>}
          {isDraft && (
            <button onClick={() => dispatch({ type: "REMOVE_MEMBER", bundleId: b.id, personId: p.id })} style={rowX} title="বান্ডেল থেকে বাদ">
              ✕
            </button>
          )}
        </span>
      );
    } else if (stagedHere) {
      statusCell = (
        <span>
          <StatusBadge kind="staged" label="⏳ স্টেজ করা" /> {lifecycleBadge(st, false)}
        </span>
      );
    }
    return {
      person: p,
      checked: inB || stagedHere,
      disabled: readOnly || inB || blocked,
      disabledTitle: inB ? "বান্ডেলে আছে — ডানে ✕ দিয়ে বাদ দিন" : blocked ? "লকড/ব্যান/সম্ভাব্য উপকারভোগী — যোগ করা যাবে না" : "পঠনযোগ্য",
      rowTint: inB ? "cgAdded" : isStale ? "stale" : stagedHere ? "staged" : blocked ? "disabled" : "none",
      statusCell,
    };
  });

  const canRecall = b.status === "SubmittedToCG" && !b.cgActed;

  return (
    <div style={{ padding: 16, maxWidth: 1480, margin: "0 auto" }}>
      <button onClick={() => router.push("/sp")} style={linkBtn}>
        ← বান্ডেল তালিকা
      </button>

      {readOnly && (
        <div style={banner("#eef2f1", "#cdd6d2", "#41514c")}>
          🔒 সাবমিট করা হয়েছে — সার্ভিস প্রোভাইডারের কাছে পঠনযোগ্য।
          {canRecall && (
            <button
              onClick={() => {
                dispatch({ type: "RECALL_BUNDLE", bundleId: b.id });
                toast("↩ রিকল হলো — আবার ড্রাফট");
              }}
              style={{ ...smallBtn, marginLeft: 10, background: C.yellow }}
            >
              ↩ রিকল করুন (ড্রাফটে ফেরত)
            </button>
          )}
          <button onClick={() => setAuditOpen(true)} style={{ ...smallBtn, marginLeft: 8 }}>
            📜 অডিট লগ
          </button>
        </div>
      )}

      {blEdited && (
        <div style={banner("#fff7df", "#ecd28a", "#7c5b00")}>
          🛠 অ্যাডমিন &apos;অন্ধ&apos; ট্যাগের নিয়ম বদলেছে। ড্রাফট স্বয়ংক্রিয়ভাবে বদলায় না — অমিল সদস্যরা ⚠ ফ্ল্যাগসহ থাকে; আপনি হাতে মীমাংসা করুন। সাবমিট আটকানো হয় না।
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 330px", gap: 16 }}>
        <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden" }}>
          {/* filter bar */}
          <div style={{ display: "flex", gap: 14, alignItems: "flex-end", padding: 14, flexWrap: "wrap" }}>
            <MultiSelect label="প্রেফারেন্স" keys={PREF_KEYS} value={pendPref as TagKey[]} onChange={(n) => setPendPref(n as PrefKey[])} chipKind="pref" />
            <MultiSelect label="সিলেকশন" keys={SEL_KEYS} value={pendSel as TagKey[]} onChange={(n) => setPendSel(n as SelKey[])} chipKind="sel" />
            <button onClick={applyFilters} disabled={readOnly} style={{ ...applyBtn, opacity: readOnly ? 0.5 : 1 }}>
              এপ্লাই করুন
            </button>
            <button onClick={clearFilters} disabled={readOnly} style={ghostBtn} title="ফিল্টার মুছুন">
              ⟳
            </button>
          </div>
          <div style={{ fontSize: 11.5, color: C.muted, padding: "0 14px 10px" }}>
            {appliedTags.length ? (
              <>
                প্রযোজ্য ফিল্টার (AND): <b style={{ color: C.green }}>{appliedTags.map((k) => LBL[k]).join(" + ")}</b> — এটাই নতুন সেগমেন্টের ট্যাগ-সেট
              </>
            ) : (
              <>কোনো ফিল্টার প্রযোজ্য নয় — এখন যোগ করলে যাবে <b>&quot;ম্যানুয়াল নির্বাচন&quot;</b> সেগমেন্টে</>
            )}
          </div>

          <SummaryPills pills={pills} active={statusFilter} onSelect={(k) => { setStatusFilter(k); setFocusSegKey(null); setStaleOnly(null); }} />

          {/* stage bar */}
          {isDraft && staged.size > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "10px 14px", padding: "10px 14px", background: C.staged, border: "1px solid #ecd28a", borderRadius: 10 }}>
              <span>
                স্টেজ করা: <b>{bn(staged.size)}</b> জন
              </span>
              <button onClick={addToBundle} style={{ ...smallBtn, background: C.green, color: "#fff" }}>
                ➕ বান্ডেলে যোগ করুন
              </button>
              <span onClick={() => setStaged(new Set())} style={{ marginLeft: "auto", fontSize: 12, color: C.muted, cursor: "pointer", textDecoration: "underline" }}>
                স্টেজিং বাতিল
              </span>
            </div>
          )}

          {/* stale-only strip */}
          {staleOnly && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 14px 8px", padding: "9px 12px", background: "#fef3c7", border: "1px solid #d97706", borderLeftWidth: 3, borderRadius: 9, fontSize: 12.5, color: "#b45309", fontWeight: 700 }}>
              ⚠ কেবল অমিল সদস্যরা — সেগমেন্ট: <b>{segLabelOf((b.segments.find((s) => s.key === staleOnly)?.sel ?? []) as TagKey[], (b.segments.find((s) => s.key === staleOnly)?.pref ?? []) as TagKey[])}</b>
              <span onClick={() => setStaleOnly(null)} style={{ marginLeft: "auto", cursor: "pointer", textDecoration: "underline", color: "#92400e" }}>
                ✕ সব দেখুন
              </span>
            </div>
          )}

          <PeopleTable
            rows={rows}
            showDate
            onToggle={toggleStage}
            onToggleAll={(checked) => {
              if (!isDraft) return;
              setStaged((prev) => {
                const next = new Set(prev);
                if (checked) visible.filter((p) => !memberIds.has(p.id) && personStatus(p.id) === "free").forEach((p) => next.add(p.id));
                else visible.forEach((p) => next.delete(p.id));
                return next;
              });
            }}
            allChecked={false}
            emptyText="কোনো মিল নেই — AND ফিল্টার: সব নির্বাচিত ট্যাগ একসাথে আছে এমন ব্যক্তিই দেখায়"
          />
        </div>

        {/* tray */}
        <aside style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, alignSelf: "start", position: "sticky", top: 120 }}>
          <div style={{ padding: 14, borderBottom: `1px solid ${C.line}` }}>
            <h3 style={{ margin: "0 0 2px", fontSize: 15 }}>
              📦 {b.name}{" "}
              <span style={{ fontSize: 10, ...statusPillInline(b.status) }}>{b.status === "Draft" ? "ড্রাফট" : "সাবমিটেড"}</span>
            </h3>
            <div style={{ fontSize: 11.5, color: C.muted }}>রামগতি উপজেলা — ২০২৬ সাইকেল</div>
          </div>

          <SegmentTray
            bundle={b}
            activeSegKey={focusSegKey ?? segKeyOf(appliedSel, appliedPref)}
            staleIdsBySeg={staleIdsBySeg}
            blEdited={blEdited}
            onFocusSegment={focusSegment}
            onRemoveSegment={(segKey) => isDraft && dispatch({ type: "REMOVE_SEGMENT", bundleId: b.id, segKey })}
            onEditRemark={(segKey) => {
              const seg = b.segments.find((s) => s.key === segKey);
              setRemarkModal({ segKey, value: seg?.remark ?? "" });
            }}
            onShowStaleOnly={(segKey) => { setStaleOnly(segKey); setFocusSegKey(null); }}
          />

          <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 8 }}>
            {isDraft ? (
              <>
                <button onClick={() => { dispatch({ type: "SAVE_DRAFT", bundleId: b.id }); toast("💾 ড্রাফট সংরক্ষিত (সিমুলেশন)"); }} style={{ ...saveBtn }}>
                  তালিকা সংরক্ষণ করুন (ড্রাফট)
                </button>
                <button onClick={onSubmit} style={{ ...smallBtn, background: C.green, color: "#fff", width: "100%", padding: "11px" }}>
                  CG-তে সাবমিট করুন
                </button>
              </>
            ) : (
              <button onClick={() => setAuditOpen(true)} style={{ ...smallBtn, background: "#fff", border: `1px solid ${C.line}`, color: C.muted, width: "100%" }}>
                📜 অডিট লগ দেখুন
              </button>
            )}
            <button onClick={() => setAuditOpen(true)} style={{ fontSize: 11.5, color: C.green, background: "none", border: "none", cursor: "pointer", textDecoration: "underline" }}>
              📜 অডিট লগ
            </button>
          </div>
        </aside>
      </div>

      {/* submit stale-acknowledge modal */}
      {submitModal && (
        <Modal title="⚠ স্টেল সদস্যসহ সাবমিট করছেন" onClose={() => setSubmitModal(false)}>
          <div style={{ fontSize: 13, marginBottom: 12, lineHeight: 1.5 }}>
            আপনি এমন <b>{bn(b.members.filter((m) => allStaleIds.has(m.personId)).length)} জন</b>কে সাবমিট করতে যাচ্ছেন যারা পরিবর্তিত ট্যাগ-নিয়মে আর মেলে না:
          </div>
          <div style={{ maxHeight: 200, overflow: "auto", margin: "10px 0 12px", display: "flex", flexDirection: "column", gap: 6 }}>
            {b.members
              .filter((m) => allStaleIds.has(m.personId))
              .map((m) => {
                const p = PEOPLE.find((x) => x.id === m.personId)!;
                const seg = b.segments.find((s) => s.key === m.segKey);
                return (
                  <div key={m.personId} style={{ borderLeft: `3px solid ${C.danger}`, background: "#fdf2f2", borderRadius: "0 8px 8px 0", padding: "7px 10px" }}>
                    <b style={{ display: "block", fontSize: 13 }}>{p.name}</b>
                    <span style={{ display: "block", fontSize: 11, color: C.muted }}>{seg ? segLabelOf(seg.sel, seg.pref) : "—"}</span>
                  </div>
                );
              })}
          </div>
          <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 12 }}>সাবমিট আটকানো হয় না — কিন্তু এই স্বীকৃতি অডিট লগে থাকবে। অনুমোদন কমিটিও একই ⚠ ফ্ল্যাগ দেখবে।</div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button onClick={() => setSubmitModal(false)} style={ghostBtn}>ফিরে যান</button>
            <button onClick={confirmSubmit} style={{ ...smallBtn, background: "#b45309", color: "#fff" }}>তবুও সাবমিট করুন</button>
          </div>
        </Modal>
      )}

      {/* remark modal */}
      {remarkModal && (
        <Modal title="সেগমেন্ট মন্তব্য (ঐচ্ছিক)" onClose={() => setRemarkModal(null)}>
          <textarea
            value={remarkModal.value}
            onChange={(e) => setRemarkModal({ ...remarkModal, value: e.target.value })}
            placeholder="মন্তব্য লিখুন..."
            style={textarea}
          />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
            <button onClick={() => setRemarkModal(null)} style={ghostBtn}>বাতিল</button>
            <button
              onClick={() => {
                dispatch({ type: "SET_SEGMENT_REMARK", bundleId: b.id, segKey: remarkModal.segKey, remark: remarkModal.value.trim() });
                setRemarkModal(null);
              }}
              style={{ ...smallBtn, background: C.green, color: "#fff" }}
            >
              সংরক্ষণ
            </button>
          </div>
        </Modal>
      )}

      <AuditDrawer bundle={b} open={auditOpen} onClose={() => setAuditOpen(false)} />

      {toastMsg && (
        <div style={toastStyle} dangerouslySetInnerHTML={{ __html: toastMsg }} />
      )}
    </div>
  );
}

/* ---------- inline style helpers ---------- */
const linkBtn: React.CSSProperties = { display: "inline-block", margin: "0 0 12px", fontSize: 12.5, color: C.green, cursor: "pointer", fontWeight: 700, background: "none", border: "none" };
const applyBtn: React.CSSProperties = { border: "none", borderRadius: 10, padding: "11px 22px", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", background: C.yellow };
const ghostBtn: React.CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, color: C.muted, borderRadius: 10, padding: "10px 14px", fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const smallBtn: React.CSSProperties = { border: "none", borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const saveBtn: React.CSSProperties = { width: "100%", background: C.greenDark, color: "#fff", border: "none", borderRadius: 10, padding: "11px", fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const rowX: React.CSSProperties = { border: "none", background: "none", color: C.danger, cursor: "pointer", fontSize: 13, fontWeight: 700, padding: "2px 6px", marginLeft: 4 };
const textarea: React.CSSProperties = { width: "100%", minHeight: 78, border: `1px solid ${C.line}`, borderRadius: 8, padding: "9px 10px", fontSize: 13, fontFamily: "inherit", outline: "none", resize: "vertical" };
const toastStyle: React.CSSProperties = { position: "fixed", right: 18, bottom: 18, zIndex: 90, background: "#1c2b27", color: "#fff", borderRadius: 10, padding: "10px 14px", fontSize: 12.5, boxShadow: "0 8px 24px rgba(0,0,0,.25)", maxWidth: 360 };
const banner = (bg: string, border: string, color: string): React.CSSProperties => ({ margin: "0 0 14px", padding: "10px 16px", background: bg, border: `1px solid ${border}`, borderRadius: 10, fontSize: 13, color, fontWeight: 700 });
function statusPillInline(status: string): React.CSSProperties {
  return status === "Draft"
    ? { background: "#fff0bf", color: "#7c5b00", border: "1px solid #eedfae", borderRadius: 999, padding: "2px 8px" }
    : { background: "#e6f6ec", color: "#15803d", border: "1px solid #bfe3d0", borderRadius: 999, padding: "2px 8px" };
}
