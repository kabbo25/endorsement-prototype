"use client";
// Persistent top nav: EIMS logo, crumb, role switcher, PROTOTYPE badge.
import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { C } from "@/lib/theme";

const ROLES: { href: string; label: string }[] = [
  { href: "/sp", label: "সার্ভিস প্রোভাইডার" },
  { href: "/cg", label: "CG কমিটি" },
  { href: "/wing/ucc", label: "UCC" },
  { href: "/wing/mis", label: "MIS" },
  { href: "/wing/mnt", label: "MNT উইং" },
  { href: "/pmu", label: "PMU" },
  { href: "/beneficiaries", label: "সম্ভাব্য উপকারভোগী" },
  { href: "/admin/tags", label: "অ্যাডমিন (ট্যাগ)" },
];

export default function RoleNav() {
  const path = usePathname();
  return (
    <header
      style={{
        background: C.card,
        borderBottom: `1px solid ${C.line}`,
        padding: "10px 20px",
        position: "sticky",
        top: 0,
        zIndex: 30,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, maxWidth: 1480, margin: "0 auto" }}>
        <Link href="/" style={{ textDecoration: "none" }}>
          <span style={{ background: C.greenDark, color: "#fff", fontWeight: 700, borderRadius: 8, padding: "6px 10px", fontSize: 13 }}>
            EIMS
          </span>
        </Link>
        <div>
          <div style={{ color: C.muted, fontSize: 12 }}>EARN EIMS › Beneficiary Selection › Endorsement</div>
          <h1 style={{ fontSize: 16, margin: 0, fontWeight: 700, color: C.text }}>🪪 উপকারভোগী এনডোর্সমেন্ট</h1>
        </div>
        <div
          style={{
            marginLeft: "auto",
            background: "#fde8e8",
            color: "#b03030",
            border: "1px dashed #b03030",
            fontSize: 11,
            padding: "4px 8px",
            borderRadius: 6,
            fontWeight: 700,
            letterSpacing: ".4px",
          }}
        >
          PROTOTYPE — THROWAWAY
        </div>
      </div>
      <nav style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10, maxWidth: 1480, marginLeft: "auto", marginRight: "auto" }}>
        {ROLES.map((r) => {
          const active = path === r.href || path.startsWith(r.href + "/");
          return (
            <Link
              key={r.href}
              href={r.href}
              style={{
                textDecoration: "none",
                fontSize: 12.5,
                fontWeight: 700,
                padding: "5px 11px",
                borderRadius: 999,
                border: active ? `1px solid ${C.green}` : `1px solid ${C.line}`,
                background: active ? C.green : "#fff",
                color: active ? "#fff" : C.muted,
              }}
            >
              {r.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
