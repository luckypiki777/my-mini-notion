"use client";

import { parseBlocks, type Block } from "@/lib/markdown";

interface BodyViewProps {
  /** 본문 마크다운 원문 */
  content: string;
  /** 체크박스 클릭 시 해당 줄 인덱스를 통지 */
  onToggle: (line: number) => void;
}

const bodyText: React.CSSProperties = {
  font: "400 15px/1.7 var(--font-sans)",
  color: "var(--text-body)",
  whiteSpace: "pre-wrap",
  wordBreak: "break-word",
};

function Checkbox({
  block,
  onToggle,
}: {
  block: Extract<Block, { kind: "checkbox" }>;
  onToggle: (line: number) => void;
}) {
  const { checked, text, line } = block;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onToggle(line)}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 8,
        width: "100%",
        padding: "2px 0",
        border: "none",
        background: "transparent",
        textAlign: "left",
        cursor: "pointer",
        font: "inherit",
      }}
    >
      <span
        aria-hidden
        style={{
          flex: "none",
          width: 18,
          height: 18,
          marginTop: 3,
          borderRadius: "var(--radius-xs)",
          border: `1.5px solid ${checked ? "var(--accent)" : "var(--border-strong)"}`,
          background: checked ? "var(--accent)" : "transparent",
          color: "var(--text-on-accent)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 12,
          lineHeight: 1,
          transition: "background var(--dur-fast) var(--ease-standard)",
        }}
      >
        {checked ? "✓" : ""}
      </span>
      <span
        style={{
          ...bodyText,
          color: checked ? "var(--text-faint)" : "var(--text-body)",
          textDecoration: checked ? "line-through" : "none",
        }}
      >
        {text}
      </span>
    </button>
  );
}

/** 보기 모드 렌더러 — 본문을 블록으로 해석해 표시하고 체크박스 토글을 통지한다. */
export function BodyView({ content, onToggle }: BodyViewProps) {
  const blocks = parseBlocks(content);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {blocks.map((block) => {
        if (block.kind === "checkbox") {
          return (
            <Checkbox key={block.line} block={block} onToggle={onToggle} />
          );
        }
        if (block.kind === "blank") {
          return <div key={block.line} style={{ height: 10 }} />;
        }
        // heading·bullet·paragraph: US2에서 서식을 세분화. 지금은 문단 텍스트로.
        return (
          <div key={block.line} style={bodyText}>
            {block.text}
          </div>
        );
      })}
    </div>
  );
}
