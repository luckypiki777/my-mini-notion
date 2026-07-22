"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { parseBlocks, toggleTaskLine } from "@/lib/markdown";

const HINT = "체크박스를 만들려면 -- 를 눌러주세요";

interface BodyEditorProps {
  /** 본문 마크다운 원문 */
  content: string;
  /** 편집·토글로 본문이 바뀔 때 새 원문을 통지 (호출부가 자동 저장) */
  onChange: (content: string) => void;
}

const inputBase: React.CSSProperties = {
  flex: 1,
  minWidth: 0,
  border: "none",
  outline: "none",
  background: "transparent",
  font: "400 15px/1.7 var(--font-sans)",
  color: "var(--text-body)",
  padding: 0,
};

/**
 * 통합 인터랙티브 본문 에디터(004). 보기/편집 모드 구분 없이 한 화면에서:
 * - 체크박스는 클릭해 그 자리에서 완료 토글
 * - 줄 맨 앞에서 `--`를 입력하면 체크박스로 즉시 전환
 * - Enter로 다음 줄(체크박스 줄이면 이어감), 빈 줄 Backspace로 줄 삭제
 * 저장은 여전히 `- [ ]` 마크다운 원문(content)으로, 자동 저장은 호출부가 담당한다.
 */
export function BodyEditor({ content, onChange }: BodyEditorProps) {
  const lines = content.split("\n");
  const blocks = parseBlocks(content);
  const isEmpty = content === "";

  // 구조 변경(줄 추가·삭제·`--` 전환) 후 포커스를 옮길 줄 인덱스.
  const focusLine = useRef<number | null>(null);
  const inputs = useRef<Map<number, HTMLInputElement>>(new Map());
  // 한글 등 IME 조합 중 여부 — 조합 중 Enter/Backspace는 무시해야 마지막 글자가
  // 다음 줄로 중복 입력되지 않는다.
  const composing = useRef(false);

  useEffect(() => {
    if (focusLine.current === null) return;
    const el = inputs.current.get(focusLine.current);
    focusLine.current = null;
    if (el) {
      el.focus();
      const end = el.value.length;
      el.setSelectionRange(end, end);
    }
  });

  const commit = (next: string[]) => onChange(next.join("\n"));

  const setLine = (i: number, text: string) => {
    const next = [...lines];
    next[i] = text;
    commit(next);
  };

  const handlePlainChange = (i: number, value: string) => {
    // 줄 맨 앞의 `--` → 체크박스로 전환 (나머지는 할 일 내용)
    if (value.startsWith("--")) {
      focusLine.current = i;
      setLine(i, "- [ ] " + value.slice(2));
    } else {
      setLine(i, value);
    }
  };

  const handleLabelChange = (i: number, label: string, checked: boolean) =>
    setLine(i, `- [${checked ? "x" : " "}] ${label}`);

  const addLineAfter = (i: number, asCheckbox: boolean) => {
    const next = [...lines];
    next.splice(i + 1, 0, asCheckbox ? "- [ ] " : "");
    focusLine.current = i + 1;
    commit(next);
  };

  const removeLine = (i: number) => {
    const next = [...lines];
    next.splice(i, 1);
    focusLine.current = Math.max(0, i - 1);
    commit(next.length ? next : [""]);
  };

  const onKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    i: number,
    isCheckbox: boolean,
    value: string,
  ) => {
    // IME 조합 중이면 Enter/Backspace를 처리하지 않는다(조합 확정만 되게).
    if (composing.current || e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    if (e.key === "Enter") {
      e.preventDefault();
      // 빈 체크박스에서 Enter → 목록에서 빠져나와 일반 빈 줄로
      if (isCheckbox && value.trim() === "") {
        setLine(i, "");
        return;
      }
      addLineAfter(i, isCheckbox);
    } else if (
      e.key === "Backspace" &&
      el.selectionStart === 0 &&
      el.selectionEnd === 0
    ) {
      if (isCheckbox) {
        // 체크박스 맨 앞 Backspace → 체크박스 해제(라벨만 남긴 일반 줄)
        e.preventDefault();
        focusLine.current = i;
        setLine(i, value);
      } else if (value === "" && lines.length > 1) {
        e.preventDefault();
        removeLine(i);
      }
    }
  };

  const bind = (i: number) => (el: HTMLInputElement | null) => {
    if (el) inputs.current.set(i, el);
    else inputs.current.delete(i);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {blocks.map((b) => {
        const i = b.line;
        if (b.kind === "checkbox") {
          return (
            <div
              key={i}
              style={{ display: "flex", alignItems: "center", gap: 8 }}
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={b.checked}
                aria-label={b.text || "할 일"}
                onClick={() => onChange(toggleTaskLine(content, i))}
                style={{
                  flex: "none",
                  width: 18,
                  height: 18,
                  padding: 0,
                  borderRadius: "var(--radius-xs)",
                  border: `1.5px solid ${b.checked ? "var(--accent)" : "var(--border-strong)"}`,
                  background: b.checked ? "var(--accent)" : "transparent",
                  color: "var(--text-on-accent)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  lineHeight: 1,
                  cursor: "pointer",
                  transition: "background var(--dur-fast) var(--ease-standard)",
                }}
              >
                {b.checked ? "✓" : ""}
              </button>
              <input
                ref={bind(i)}
                value={b.text}
                onChange={(e) => handleLabelChange(i, e.target.value, b.checked)}
                onKeyDown={(e) => onKeyDown(e, i, true, b.text)}
                onCompositionStart={() => (composing.current = true)}
                onCompositionEnd={() => (composing.current = false)}
                style={{
                  ...inputBase,
                  color: b.checked ? "var(--text-faint)" : "var(--text-body)",
                  textDecoration: b.checked ? "line-through" : "none",
                }}
              />
            </div>
          );
        }
        // heading·bullet·paragraph·blank → 원문 텍스트 입력 (헤딩은 크기로 구분)
        const headingStyle =
          b.kind === "heading"
            ? {
                fontSize:
                  b.level === 1 ? "var(--fs-h2)" : "var(--fs-h3)",
                fontWeight: 600,
                color: "var(--text-title)",
                lineHeight: 1.3,
              }
            : null;
        return (
          <input
            key={i}
            ref={bind(i)}
            value={lines[i]}
            placeholder={isEmpty ? HINT : ""}
            onChange={(e) => handlePlainChange(i, e.target.value)}
            onKeyDown={(e) => onKeyDown(e, i, false, lines[i])}
            onCompositionStart={() => (composing.current = true)}
            onCompositionEnd={() => (composing.current = false)}
            style={{ ...inputBase, ...headingStyle }}
          />
        );
      })}
    </div>
  );
}
