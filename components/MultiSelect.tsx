"use client";
// System-style multiselect dropdown: chips-in-input + searchable checkbox panel.
// Holds PENDING selection; the parent owns "Apply". AND semantics are applied by the parent.
import React, { useEffect, useRef, useState } from "react";
import { LBL, type TagKey } from "@/lib/data";
import { C } from "@/lib/theme";

interface Props {
  label: string;
  keys: TagKey[];
  value: TagKey[]; // pending selection
  onChange: (next: TagKey[]) => void;
  chipKind: "sel" | "pref";
  placeholder?: string;
}

export default function MultiSelect({ label, keys, value, onChange, chipKind, placeholder }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  const toggle = (k: TagKey) => {
    const i = value.indexOf(k);
    if (i < 0) onChange([...value, k]);
    else onChange(value.filter((x) => x !== k));
  };

  const chipBg = chipKind === "pref" ? C.chipPrefBg : C.chipSelBg;
  const chipTx = chipKind === "pref" ? C.chipPrefTx : C.chipSelTx;
  const chipBorder = chipKind === "pref" ? "#c8d4f8" : "#bfe3d0";
  const q = search.trim().toLowerCase();
  const opts = keys.filter((k) => !q || LBL[k].toLowerCase().includes(q));

  return (
    <div style={{ flex: 1, minWidth: 230 }}>
      <label style={{ display: "block", fontSize: 12, color: C.muted, marginBottom: 6, fontWeight: 600 }}>
        {label}
      </label>
      <div ref={ref} style={{ position: "relative" }}>
        <div
          onClick={() => {
            setOpen((o) => !o);
            setSearch("");
          }}
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 6,
            background: "#fff",
            border: `2px solid ${C.green}`,
            borderRadius: 10,
            minHeight: 44,
            padding: "6px 36px 6px 8px",
            cursor: "pointer",
            userSelect: "none",
          }}
        >
          {value.length ? (
            value.map((k) => (
              <span
                key={k}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  borderRadius: 999,
                  fontSize: 12.5,
                  padding: "4px 10px",
                  whiteSpace: "nowrap",
                  background: chipBg,
                  color: chipTx,
                  border: `1px solid ${chipBorder}`,
                }}
              >
                {LBL[k]}
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(k);
                  }}
                  style={{ cursor: "pointer", fontWeight: 700, opacity: 0.7, lineHeight: 1 }}
                  title="বাদ দিন"
                >
                  ✕
                </span>
              </span>
            ))
          ) : (
            <span style={{ color: C.muted, fontSize: 12.5 }}>{placeholder ?? "+ ট্যাগ যোগ করুন"}</span>
          )}
          <span
            style={{
              position: "absolute",
              right: 12,
              top: "50%",
              transform: `translateY(-50%) ${open ? "rotate(180deg)" : ""}`,
              color: C.green,
              fontSize: 13,
              pointerEvents: "none",
              transition: "transform .15s",
            }}
          >
            ▾
          </span>
        </div>
        {open && (
          <div
            style={{
              position: "absolute",
              top: "calc(100% + 4px)",
              left: 0,
              minWidth: "100%",
              background: "#fff",
              borderRadius: 12,
              boxShadow: "0 12px 32px rgba(0,0,0,.16)",
              zIndex: 25,
              overflow: "hidden",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 10px", borderBottom: `1px solid ${C.line}` }}>
              <span style={{ color: C.muted, fontSize: 13 }}>🔍</span>
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                placeholder="ট্যাগ খুঁজুন..."
                style={{
                  flex: 1,
                  border: `1px solid ${C.line}`,
                  borderRadius: 8,
                  padding: "6px 8px",
                  fontSize: 12.5,
                  fontFamily: "inherit",
                  outline: "none",
                }}
              />
            </div>
            {opts.length ? (
              opts.map((k) => {
                const on = value.includes(k);
                return (
                  <div
                    key={k}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggle(k);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 9,
                      padding: "10px 12px",
                      cursor: "pointer",
                      fontSize: 13,
                      background: on ? "#e8f5ee" : undefined,
                    }}
                  >
                    <input type="checkbox" readOnly checked={on} tabIndex={-1} style={{ width: 16, height: 16, accentColor: C.green }} />
                    <span>{LBL[k]}</span>
                  </div>
                );
              })
            ) : (
              <div style={{ padding: 12, fontSize: 12, color: C.muted, textAlign: "center" }}>কোনো ট্যাগ মেলেনি</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
