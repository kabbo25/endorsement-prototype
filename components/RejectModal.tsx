"use client";
// Required-reason rejection modal (per-person ban). Confirm disabled until reason entered.
import React, { useState } from "react";
import { bn } from "@/lib/data";
import { C } from "@/lib/theme";
import { useStore } from "@/lib/store";
import Modal from "./Modal";

export default function RejectModal({
  personIds,
  onConfirm,
  onClose,
}: {
  personIds: string[];
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const { people } = useStore();
  const [reason, setReason] = useState("");

  return (
    <Modal title="প্রত্যাখ্যানের কারণ" titleKind="danger" onClose={onClose}>
      <div style={{ fontSize: 13, marginBottom: 12, lineHeight: 1.5 }}>
        নিচের <b>{bn(personIds.length)} জন</b>কে প্রত্যাখ্যান করতে যাচ্ছেন। প্রত্যাখ্যান <b>স্থায়ী (permanent ban)</b> — কারণ বাধ্যতামূলক <span style={{ color: C.danger }}>*</span>
      </div>
      <textarea
        autoFocus
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="প্রত্যাখ্যানের কারণ লিখুন..."
        style={{ width: "100%", minHeight: 78, border: `1px solid ${C.line}`, borderRadius: 8, padding: "9px 10px", fontSize: 13, fontFamily: "inherit", outline: "none", resize: "vertical" }}
      />
      <div style={{ maxHeight: 200, overflow: "auto", margin: "10px 0 12px", display: "flex", flexDirection: "column", gap: 6 }}>
        {personIds.map((id) => {
          const p = people.find((x) => x.id === id)!;
          return (
            <div key={id} style={{ borderLeft: `3px solid ${C.danger}`, background: "#fdf2f2", borderRadius: "0 8px 8px 0", padding: "7px 10px" }}>
              <b style={{ display: "block", fontSize: 13 }}>{p.name}</b>
              <span style={{ display: "block", fontSize: 11, color: C.muted }}>{p.id} · {p.g}</span>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <button onClick={onClose} style={ghostBtn}>বাতিল</button>
        <button
          disabled={!reason.trim()}
          onClick={() => onConfirm(reason.trim())}
          style={{ ...dangerBtn, opacity: reason.trim() ? 1 : 0.5, cursor: reason.trim() ? "pointer" : "not-allowed" }}
        >
          প্রত্যাখ্যান নিশ্চিত করুন
        </button>
      </div>
    </Modal>
  );
}

const ghostBtn: React.CSSProperties = { background: "#fff", border: `1px solid ${C.line}`, color: C.muted, borderRadius: 10, padding: "10px 18px", fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
const dangerBtn: React.CSSProperties = { background: C.danger, color: "#fff", border: "none", borderRadius: 10, padding: "10px 18px", fontSize: 13.5, fontWeight: 700, fontFamily: "inherit" };
