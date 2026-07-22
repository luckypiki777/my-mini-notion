"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ds/Button";
import { CharCounter } from "@/components/CharCounter";
import { CoverImage } from "@/components/CoverImage";
import { BodyView } from "@/components/BodyView";
import { countChars } from "@/lib/count";
import { toggleTaskLine } from "@/lib/markdown";
import { relTime } from "@/lib/time";

export default function DocPage() {
  const { pages, saving, updatePage, askDelete } = useStore();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const page = pages.find((p) => p.id === id);

  // Page was deleted or the id is unknown → back to the workspace home.
  useEffect(() => {
    if (!page) router.replace("/");
  }, [page, router]);

  // 본문 표시 모드. 문서를 처음 열 때(또는 다른 문서로 바뀔 때) 기본을 정한다(FR-014):
  // 본문이 비어 있으면 편집, 아니면 보기. 같은 문서의 내용 변경으로는 재설정하지 않는다
  // (렌더 중 상태 조정 — prop 변화에 따른 상태 리셋의 표준 패턴).
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [modeInitedFor, setModeInitedFor] = useState<string | null>(null);
  if (page && modeInitedFor !== page.id) {
    setModeInitedFor(page.id);
    setMode(page.content.trim() === "" ? "edit" : "view");
  }

  if (!page) return null;

  const count = countChars(page.content);
  const toggleTask = (line: number) =>
    updatePage(page.id, { content: toggleTaskLine(page.content, line) });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        position: "relative",
      }}
    >
      {/* breadcrumb / actions bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 24px",
          borderBottom: "1px solid var(--border-default)",
          flex: "none",
        }}
      >
        <div
          style={{
            fontSize: 13,
            color: "var(--text-muted)",
            display: "flex",
            alignItems: "center",
            gap: 6,
            minWidth: 0,
          }}
        >
          <span style={{ cursor: "pointer" }} onClick={() => router.push("/")}>
            내 글
          </span>
          <span style={{ color: "var(--text-faint)" }}>/</span>
          <span
            style={{
              color: "var(--text-body)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              maxWidth: 320,
            }}
          >
            {page.title}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            flex: "none",
          }}
        >
          {/* 보기/편집 토글 — 편집 모드일 때 aria-pressed=true (ThemeToggle 관례) */}
          <Button
            variant="secondary"
            size="sm"
            aria-pressed={mode === "edit"}
            aria-label={mode === "view" ? "편집 모드로 전환" : "보기 모드로 전환"}
            onClick={() => setMode(mode === "view" ? "edit" : "view")}
          >
            {mode === "view" ? "✏️ 편집" : "👁 보기"}
          </Button>
          {/* 자동 저장 상태 — 진행 중이면 muted, 완료면 green (기존 토큰 재사용) */}
          <span
            style={{
              fontSize: 12.5,
              color: saving ? "var(--text-muted)" : "var(--nt-green)",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            {saving ? "저장 중…" : "저장됨 ✓"}
          </span>
          <Button variant="danger" size="sm" onClick={() => askDelete(page.id)}>
            🗑 삭제
          </Button>
        </div>
      </div>

      {/* editor */}
      <div style={{ flex: 1, overflow: "auto" }}>
        {/* cover banner — full-bleed, above the title (FR-001). Fetched once per
            document (keyed by page id); refetches only when switching docs, so
            the cover stays fixed while editing. */}
        <CoverImage refreshKey={page.id} />
        <div
          style={{
            maxWidth: 720,
            width: "100%",
            margin: "0 auto",
            padding: "44px 40px 80px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div style={{ fontSize: 46, lineHeight: 1 }}>{page.icon}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <div className="mn-eyebrow">제목</div>
            <input
              className="mn-title-in"
              value={page.title}
              onChange={(e) => updatePage(page.id, { title: e.target.value })}
              placeholder="제목 없음"
            />
          </div>
          {/* page 테이블에는 수정 시각이 없다 — updatedAt은 생성 시각(created_at) */}
          <div style={{ fontSize: 12.5, color: "var(--text-faint)" }}>
            만든 날짜 · {relTime(page.updatedAt)}
          </div>
          <div
            style={{
              borderTop: "1px solid var(--border-default)",
              margin: "6px 0 2px",
            }}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              flex: 1,
            }}
          >
            <div className="mn-eyebrow">내용</div>
            {mode === "edit" ? (
              <textarea
                className="mn-body-in"
                value={page.content}
                onChange={(e) =>
                  updatePage(page.id, { content: e.target.value })
                }
                placeholder="내용을 입력하세요…"
              />
            ) : (
              <BodyView content={page.content} onToggle={toggleTask} />
            )}
          </div>
        </div>
      </div>

      {/* character counter — pinned to the editor's bottom-right, OUTSIDE the
          scroll area so it stays visible while the body scrolls (FR-003). */}
      <div
        style={{
          position: "absolute",
          right: 24,
          bottom: 18,
          pointerEvents: "none",
        }}
      >
        <CharCounter count={count} />
      </div>
    </div>
  );
}
