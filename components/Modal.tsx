"use client";
// Reusable modal: backdrop + Escape/backdrop close.
import React, { useEffect } from "react";
import { C } from "@/lib/theme";

interface Props {
  title: string;
  titleKind?: "danger" | "fwd" | "default";
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: number;
}

export default function Modal({ title, titleKind = "default", onClose, children, maxWidth = 540 }: Props) {
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [onClose]);

  const titleColor = titleKind === "danger" ? C.danger : titleKind === "fwd" ? C.greenDark : C.text;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,.45)",
        zIndex: 80,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          background: "#fff",
          borderRadius: 14,
          maxWidth,
          width: "100%",
          padding: 20,
          boxShadow: "0 20px 60px rgba(0,0,0,.35)",
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 700, margin: "0 0 10px", color: titleColor }}>{title}</div>
        {children}
      </div>
    </div>
  );
}
