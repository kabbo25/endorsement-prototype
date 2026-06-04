"use client";
// Role-picker landing.
import React from "react";
import Link from "next/link";
import { C } from "@/lib/theme";

const CARDS: { href: string; emoji: string; title: string; desc: string }[] = [
  { href: "/sp", emoji: "🧑‍💼", title: "সার্ভিস প্রোভাইডার", desc: "বান্ডেল তৈরি ও সম্পাদনা — ফিল্টার, সেগমেন্ট, সাবমিট" },
  { href: "/cg", emoji: "🏛", title: "CG কমিটি", desc: "সাবমিটেড বান্ডেল রিভিউ — প্রত্যাখ্যান, আরও যোগ, ফরোয়ার্ড" },
  { href: "/wing/ucc", emoji: "🏢", title: "UCC", desc: "রিভিউ — প্রত্যাখ্যান, ফরোয়ার্ড, CG-তে ফেরত" },
  { href: "/wing/mis", emoji: "🗄", title: "MIS", desc: "রিভিউ — প্রত্যাখ্যান, ফরোয়ার্ড, CG-তে ফেরত" },
  { href: "/wing/mnt", emoji: "🛠", title: "MNT উইং", desc: "রিভিউ — প্রত্যাখ্যান, ফরোয়ার্ড, CG-তে ফেরত" },
  { href: "/pmu", emoji: "✅", title: "PMU", desc: "চূড়ান্ত অনুমোদন — সদস্যরা সম্ভাব্য উপকারভোগী হয়" },
  { href: "/beneficiaries", emoji: "📋", title: "সম্ভাব্য উপকারভোগী তালিকা", desc: "PMU অনুমোদনের পর তৈরি — খোঁজ ও প্রিন্ট" },
  { href: "/admin/tags", emoji: "🏷", title: "অ্যাডমিন (ট্যাগ)", desc: "ট্যাগ ও নিয়ম — 'অন্ধ' ট্যাগ এডিট সিমুলেশন" },
];

export default function Landing() {
  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: 24 }}>
      <div style={{ marginBottom: 18 }}>
        <h2 style={{ fontSize: 20, margin: "0 0 6px", color: C.text }}>ভূমিকা নির্বাচন করুন</h2>
        <p style={{ fontSize: 13, color: C.muted, margin: 0 }}>
          এনডোর্সমেন্ট চেইন: সার্ভিস প্রোভাইডার → CG কমিটি → UCC → MIS → MNT উইং → PMU। প্রতিটি ভূমিকা থেকে প্রবাহটি দেখুন। (থ্রোঅ্যাওয়ে প্রোটোটাইপ — রিফ্রেশে স্টেট রিসেট হয়।)
        </p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
        {CARDS.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            style={{
              textDecoration: "none",
              background: C.card,
              border: `1px solid ${C.line}`,
              borderRadius: 12,
              padding: 18,
              display: "block",
              color: C.text,
            }}
          >
            <div style={{ fontSize: 26, marginBottom: 8 }}>{c.emoji}</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{c.title}</div>
            <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.5 }}>{c.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
