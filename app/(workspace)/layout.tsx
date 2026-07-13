"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Sidebar } from "@/components/Sidebar";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { hydrated, authed } = useStore();
  const router = useRouter();

  // Auth guard: not signed in → login.
  useEffect(() => {
    if (hydrated && !authed) router.replace("/login");
  }, [hydrated, authed, router]);

  if (!hydrated || !authed) return null;

  return (
    <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
      <Sidebar />
      <main
        style={{
          flex: 1,
          minWidth: 0,
          background: "var(--surface-page)",
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {children}
      </main>
    </div>
  );
}
