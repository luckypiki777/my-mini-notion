"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ds/Button";
import { relTime } from "@/lib/time";

export default function HomePage() {
  const { pages, nickname, createPage, showToast } = useStore();
  const router = useRouter();
  const [slash, setSlash] = useState("");

  const recent = useMemo(
    () =>
      pages
        .slice()
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 4),
    [pages],
  );

  const make = async (title: string) => {
    const id = await createPage(title);
    if (!id) return; // 저장 실패 — 토스트는 스토어가 띄우고 입력은 유지
    setSlash("");
    router.push(`/doc/${id}`);
  };

  const createFromSlash = () => {
    const v = slash.trim();
    if (v.toLowerCase().startsWith("/page")) {
      void make(v.slice(5));
    } else if (v === "") {
      showToast("/page 라고 입력해 주세요");
    } else {
      showToast("새 글은 /page 로 시작해요");
    }
  };

  const onSlashKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      createFromSlash();
    }
  };

  return (
    <div
      style={{
        maxWidth: 720,
        width: "100%",
        margin: "0 auto",
        padding: "56px 40px",
        display: "flex",
        flexDirection: "column",
        gap: 22,
      }}
    >
      <div
        style={{
          font: "700 30px var(--font-sans)",
          letterSpacing: "-0.02em",
          color: "var(--text-title)",
        }}
      >
        좋은 오후예요, {nickname} 👋
      </div>

      {/* slash input */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            className="mn-slash"
            value={slash}
            onChange={(e) => setSlash(e.target.value)}
            onKeyDown={onSlashKey}
            placeholder="/page 를 입력해 새 글을 만들어 보세요…"
          />
          <Button variant="primary" onClick={createFromSlash}>
            만들기
          </Button>
        </div>
        <div style={{ fontSize: 12.5, color: "var(--text-faint)" }}>
          <b style={{ color: "var(--text-muted)" }}>/page</b> 라고 입력하고 Enter — 또는
          뒤에 제목을 붙여도 돼요 (예:{" "}
          <b style={{ color: "var(--text-muted)" }}>/page 주간 회고</b>)
        </div>
      </div>

      {pages.length > 0 ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
            marginTop: 8,
          }}
        >
          <div className="mn-eyebrow">최근 글</div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
            }}
          >
            {recent.map((r) => (
              <button
                key={r.id}
                className="mn-recent"
                onClick={() => router.push(`/doc/${r.id}`)}
              >
                <div style={{ fontSize: 20, marginBottom: 8 }}>{r.icon}</div>
                <div
                  style={{
                    font: "600 15px var(--font-sans)",
                    color: "var(--text-title)",
                    marginBottom: 4,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {r.title}
                </div>
                <div
                  style={{
                    fontSize: 13,
                    color: "var(--text-muted)",
                    lineHeight: 1.45,
                    height: 38,
                    overflow: "hidden",
                  }}
                >
                  {r.content.replace(/\n/g, " ").trim() || "내용이 아직 없어요"}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: "var(--text-faint)",
                    marginTop: 8,
                  }}
                >
                  {relTime(r.updatedAt)}
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          style={{
            marginTop: 24,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
            textAlign: "center",
            padding: 40,
            border: "1px dashed var(--border-strong)",
            borderRadius: "var(--radius-lg)",
            background: "var(--surface-panel)",
          }}
        >
          <div style={{ fontSize: 34 }}>📄</div>
          <div
            style={{
              font: "600 18px var(--font-sans)",
              color: "var(--text-title)",
            }}
          >
            아직 글이 없어요
          </div>
          <div
            style={{
              fontSize: 14,
              color: "var(--text-muted)",
              marginTop: -6,
            }}
          >
            위 입력창에 <b style={{ color: "var(--text-body)" }}>/page</b> 를 입력해 첫
            글을 만들어 보세요.
          </div>
        </div>
      )}
    </div>
  );
}
