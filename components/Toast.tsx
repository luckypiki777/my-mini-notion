"use client";

import { useStore } from "@/lib/store";

export function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div
      style={{
        position: "fixed",
        left: "50%",
        bottom: 28,
        transform: "translateX(-50%)",
        background: "var(--nt-ink)",
        color: "#fff",
        padding: "10px 18px",
        borderRadius: "var(--radius-md)",
        fontSize: 14,
        boxShadow: "var(--shadow-sm)",
        zIndex: 60,
        animation: "mn-toast-in 200ms var(--ease-standard)",
      }}
    >
      {toast}
    </div>
  );
}
