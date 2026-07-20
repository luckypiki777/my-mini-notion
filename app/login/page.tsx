"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ds/Button";

export default function LoginPage() {
  const { hydrated, authed, login } = useStore();
  const router = useRouter();

  // Already signed in → go straight to the workspace.
  useEffect(() => {
    if (hydrated && authed) router.replace("/");
  }, [hydrated, authed, router]);

  // Kicks off the Google OAuth redirect; we land back here with a session.
  const onLogin = () => login();

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--surface-panel)",
      }}
    >
      <div
        style={{
          width: 340,
          padding: "40px 34px",
          background: "var(--surface-card)",
          border: "1px solid var(--border-default)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "var(--shadow-xs)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          animation: "mn-pop 200ms var(--ease-standard)",
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 12,
            background: "var(--nt-ink)",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            font: "700 28px var(--font-sans)",
          }}
        >
          N
        </div>
        <div
          style={{
            font: "700 26px var(--font-sans)",
            letterSpacing: "-0.02em",
            color: "var(--text-title)",
          }}
        >
          미니 노션
        </div>
        <div
          style={{
            fontSize: 14,
            color: "var(--text-muted)",
            textAlign: "center",
            marginTop: -8,
          }}
        >
          나만의 가벼운 업무 정리 공간
        </div>
        <div style={{ width: "100%", marginTop: 8 }}>
          <Button variant="secondary" size="lg" fullWidth onClick={onLogin}>
            <span
              style={{ display: "inline-flex", alignItems: "center", gap: 9 }}
            >
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  border: "1.5px solid var(--border-strong)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  font: "700 11px var(--font-sans)",
                  color: "var(--text-muted)",
                }}
              >
                G
              </span>
              구글로 계속하기
            </span>
          </Button>
        </div>
        <div style={{ fontSize: 12, color: "var(--text-faint)" }}>
          로그인하면 바로 시작할 수 있어요
        </div>
      </div>
    </div>
  );
}
