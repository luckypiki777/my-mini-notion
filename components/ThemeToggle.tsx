"use client";

import { useSyncExternalStore } from "react";
import { Button } from "./ds/Button";
import { applyTheme, type Theme } from "@/lib/theme";

// html[data-theme]가 테마의 단일 진실이다 — DOM 속성을 외부 스토어로 구독해
// 로컬 상태 복제(및 effect 내 setState) 없이 항상 실제 값과 일치시킨다.
function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function getSnapshot(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

// SSR은 클라이언트 선호를 알 수 없으므로 라이트 기준으로 렌더한다
// (하이드레이션 직후 실제 스냅숏으로 자동 재동기화).
function getServerSnapshot(): Theme {
  return "light";
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const dark = theme === "dark";
  const next: Theme = dark ? "light" : "dark";

  return (
    <Button
      variant="ghost"
      size="sm"
      fullWidth
      aria-pressed={dark}
      aria-label={dark ? "라이트모드로 전환" : "다크모드로 전환"}
      onClick={() => applyTheme(next)}
    >
      <span
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          width: "100%",
        }}
      >
        {dark ? "☀️ 라이트모드" : "🌙 다크모드"}
      </span>
    </Button>
  );
}
