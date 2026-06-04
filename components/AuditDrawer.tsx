"use client";
// Per-bundle audit log drawer (right slide-in). Viewable on every review screen.
import React from "react";
import { bn } from "@/lib/data";
import { C } from "@/lib/theme";
import { STAGE_LABEL } from "@/lib/store";
import type { Bundle } from "@/lib/types";

export default function AuditDrawer({ bundle, open, onClose }: { bundle: Bundle; open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 70, display: "flex", justifyContent: "flex-end" }}
    >
      <div style={{ width: 420, maxWidth: "100%", background: "#fff", height: "100%", overflow: "auto", boxShadow: "-12px 0 32px rgba(0,0,0,.2)" }}>
        <div style={{ padding: "14px 18px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15 }}>📜 অডিট লগ — {bundle.name}</h3>
            <div style={{ fontSize: 11.5, color: C.muted, marginTop: 2 }}>প্রতিটি ক্রিয়া ক্রমিকসহ সংরক্ষিত</div>
          </div>
          <button onClick={onClose} style={{ border: "none", background: "none", fontSize: 18, cursor: "pointer", color: C.muted }}>
            ✕
          </button>
        </div>
        <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
          {bundle.audit.map((e) => (
            <div key={e.seq} style={{ borderLeft: `3px solid ${C.green}`, background: "#fbfcfb", borderRadius: "0 8px 8px 0", padding: "8px 12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontWeight: 700, fontSize: 12.5 }}>
                  #{bn(e.seq)} · {STAGE_LABEL[e.stage]}
                </span>
                <span style={{ fontSize: 11, color: C.muted }}>{e.date}</span>
              </div>
              <div style={{ fontSize: 13, marginTop: 3 }}>{e.action}</div>
              <div style={{ fontSize: 11.5, color: C.muted, marginTop: 2 }}>প্রভাবিত: {bn(e.count)} জন</div>
              {e.remarks && <div style={{ fontSize: 11.5, color: C.amber, marginTop: 3, fontStyle: "italic" }}>📝 {e.remarks}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
