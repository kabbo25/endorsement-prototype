"use client";
// Summary status-pill bar (system pattern): All (n) + per-status counts, active pill green.
import React from "react";
import { bn } from "@/lib/data";
import { C } from "@/lib/theme";

export interface Pill {
  key: string;
  label: string;
  count: number;
}

export default function SummaryPills({
  pills,
  active,
  onSelect,
}: {
  pills: Pill[];
  active: string;
  onSelect: (key: string) => void;
}) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "12px 14px", borderBottom: `1px solid ${C.line}` }}>
      {pills.map((p) => {
        const on = p.key === active;
        return (
          <button
            key={p.key}
            onClick={() => onSelect(p.key)}
            style={{
              border: on ? `1px solid ${C.green}` : `1px solid ${C.line}`,
              background: on ? C.green : "#fff",
              color: on ? "#fff" : C.text,
              borderRadius: 999,
              padding: "6px 14px",
              fontSize: 12.5,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            {p.label} ({bn(p.count)})
          </button>
        );
      })}
    </div>
  );
}
