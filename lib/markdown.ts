// 글 본문(page.content)을 표시용 블록으로 해석하는 순수 파서.
// 지원 문법은 마크다운 최소 부분집합(체크박스·헤딩 2단·불릿)뿐이다(spec 004).
// 저장 형식은 그대로 텍스트이며, 이 모듈은 부작용이 없다.

export type Block =
  | { kind: "checkbox"; line: number; checked: boolean; text: string }
  | { kind: "heading"; line: number; level: 1 | 2; text: string }
  | { kind: "bullet"; line: number; text: string }
  | { kind: "paragraph"; line: number; text: string }
  | { kind: "blank"; line: number };

// 정확한 형태만 할 일로 인식한다(FR-008). 상태는 공백/x/X, 텍스트는 선택.
const CHECKBOX = /^- \[( |x|X)\](?: (.*))?$/;
// '#' 1~2개 + 공백 + 비어있지 않은 텍스트. '###' 이상·빈 헤딩은 매칭 안 됨.
const HEADING = /^(#{1,2}) (.+)$/;
// 대시+공백+텍스트. 반드시 CHECKBOX 검사 이후에 적용한다.
const BULLET = /^- (.+)$/;
const BLANK = /^\s*$/;

function parseLine(raw: string, line: number): Block {
  const cb = CHECKBOX.exec(raw);
  if (cb) {
    return {
      kind: "checkbox",
      line,
      checked: cb[1] === "x" || cb[1] === "X",
      text: cb[2] ?? "",
    };
  }
  const h = HEADING.exec(raw);
  if (h) {
    return { kind: "heading", line, level: h[1].length as 1 | 2, text: h[2] };
  }
  const b = BULLET.exec(raw);
  if (b) {
    return { kind: "bullet", line, text: b[1] };
  }
  if (BLANK.test(raw)) {
    return { kind: "blank", line };
  }
  return { kind: "paragraph", line, text: raw };
}

/** 본문을 줄 단위 Block 배열로 변환한다. 길이는 split("\n") 길이와 같다. */
export function parseBlocks(content: string): Block[] {
  return content.split("\n").map((raw, line) => parseLine(raw, line));
}

/**
 * `line` 인덱스의 체크박스 상태만 뒤집은 새 본문을 반환한다.
 * 체크박스가 아니거나 범위 밖이면 원문 그대로(no-op). 완료 표기는 항상 소문자 `[x]`.
 * parseBlocks와 동일한 CHECKBOX 매칭을 써서 두 함수의 "체크박스" 정의를 일치시킨다(FR-007).
 */
export function toggleTaskLine(content: string, line: number): string {
  const lines = content.split("\n");
  if (line < 0 || line >= lines.length) return content;
  const m = CHECKBOX.exec(lines[line]);
  if (!m) return content;
  const checked = m[1] === "x" || m[1] === "X";
  const box = checked ? "- [ ]" : "- [x]";
  const rest = m[2];
  lines[line] = rest === undefined ? box : `${box} ${rest}`;
  return lines.join("\n");
}
