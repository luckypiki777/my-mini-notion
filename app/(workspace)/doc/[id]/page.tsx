"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ds/Button";
import { CharCounter } from "@/components/CharCounter";
import { CoverImage } from "@/components/CoverImage";
import { BodyEditor } from "@/components/BodyEditor";
import { countChars } from "@/lib/count";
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

  if (!page) return null;

  const count = countChars(page.content);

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
            {/* 항상 보이는 사용법 안내 (빈 본문 placeholder와 별개) */}
            <div
              style={{
                fontSize: "var(--fs-caption)",
                color: "var(--text-faint)",
                marginTop: -2,
              }}
            >
              💡 줄 맨 앞에 -- 를 입력하면 체크박스가 생겨요
            </div>
            <BodyEditor
              content={page.content}
              onChange={(c) => updatePage(page.id, { content: c })}
            />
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
