import { describe, it, expect } from "vitest";
import { parseBlocks, toggleTaskLine } from "./markdown";

// contracts/markdown-parser.md — parseBlocks 시나리오. 각 테스트는 한 가지 동작만 검증한다.

describe("parseBlocks — 체크박스", () => {
  it("미완료 체크박스를 checked:false로 파싱하고 텍스트를 추출한다", () => {
    expect(parseBlocks("- [ ] 보고서")).toEqual([
      { kind: "checkbox", line: 0, checked: false, text: "보고서" },
    ]);
  });

  it("완료 체크박스(소문자 x)를 checked:true로 파싱한다", () => {
    expect(parseBlocks("- [x] 완료함")).toEqual([
      { kind: "checkbox", line: 0, checked: true, text: "완료함" },
    ]);
  });

  it("대문자 X 체크박스도 완료로 읽는다", () => {
    expect(parseBlocks("- [X] 완료함")).toEqual([
      { kind: "checkbox", line: 0, checked: true, text: "완료함" },
    ]);
  });

  it("텍스트 없는 '- [ ]'를 빈 텍스트 체크박스로 파싱한다", () => {
    expect(parseBlocks("- [ ]")).toEqual([
      { kind: "checkbox", line: 0, checked: false, text: "" },
    ]);
  });
});

describe("parseBlocks — 헤딩", () => {
  it("'#'를 level 1 헤딩으로 파싱한다", () => {
    expect(parseBlocks("# 회의 준비")).toEqual([
      { kind: "heading", line: 0, level: 1, text: "회의 준비" },
    ]);
  });

  it("'##'를 level 2 헤딩으로 파싱한다", () => {
    expect(parseBlocks("## 세부")).toEqual([
      { kind: "heading", line: 0, level: 2, text: "세부" },
    ]);
  });

  it("'###' 이상은 헤딩이 아니라 문단으로 파싱한다", () => {
    expect(parseBlocks("### 더깊게")).toEqual([
      { kind: "paragraph", line: 0, text: "### 더깊게" },
    ]);
  });
});

describe("parseBlocks — 불릿과 우선순위", () => {
  it("'- 항목'을 불릿으로 파싱한다", () => {
    expect(parseBlocks("- 준비물")).toEqual([
      { kind: "bullet", line: 0, text: "준비물" },
    ]);
  });

  it("'- [ ] …'은 불릿이 아니라 체크박스로 파싱한다(우선순위)", () => {
    expect(parseBlocks("- [ ] 할 일")[0].kind).toBe("checkbox");
  });
});

describe("parseBlocks — FR-008 불완전 체크박스는 할 일이 아니다", () => {
  it("'- []'는 체크박스가 아니라 불릿으로 파싱한다", () => {
    expect(parseBlocks("- []")).toEqual([
      { kind: "bullet", line: 0, text: "[]" },
    ]);
  });

  it("'- [ x ]'는 체크박스가 아니라 불릿으로 파싱한다", () => {
    expect(parseBlocks("- [ x ] 오타")).toEqual([
      { kind: "bullet", line: 0, text: "[ x ] 오타" },
    ]);
  });

  it("'-[ ]'(대시 뒤 공백 없음)는 문단으로 파싱한다", () => {
    expect(parseBlocks("-[ ]")).toEqual([
      { kind: "paragraph", line: 0, text: "-[ ]" },
    ]);
  });
});

describe("parseBlocks — 문단·빈 줄·인덱스", () => {
  it("평문 한 줄을 문단으로 파싱한다", () => {
    expect(parseBlocks("그냥 문장")).toEqual([
      { kind: "paragraph", line: 0, text: "그냥 문장" },
    ]);
  });

  it("빈 문자열을 line 0 blank 하나로 파싱한다", () => {
    expect(parseBlocks("")).toEqual([{ kind: "blank", line: 0 }]);
  });

  it("빈 줄을 blank로 파싱한다", () => {
    const blocks = parseBlocks("첫 줄\n\n셋째 줄");
    expect(blocks[1]).toEqual({ kind: "blank", line: 1 });
  });

  it("여러 줄의 순서·내용을 보존하며 line을 0..N-1로 매긴다 (FR-009)", () => {
    const content = "# 제목\n- [ ] 일\n- 항목\n평문";
    const blocks = parseBlocks(content);
    expect(blocks.map((b) => b.line)).toEqual([0, 1, 2, 3]);
    expect(blocks.map((b) => b.kind)).toEqual([
      "heading",
      "checkbox",
      "bullet",
      "paragraph",
    ]);
  });

  it("반환 배열 길이는 split('\\n') 길이와 같다", () => {
    const content = "a\nb\nc\n\n";
    expect(parseBlocks(content).length).toBe(content.split("\n").length);
  });
});

describe("toggleTaskLine — 상태 전이", () => {
  it("미완료 줄을 토글하면 그 줄이 '- [x]'가 된다", () => {
    expect(toggleTaskLine("- [ ] 보고서", 0)).toBe("- [x] 보고서");
  });

  it("완료 줄을 토글하면 그 줄이 '- [ ]'가 된다", () => {
    expect(toggleTaskLine("- [x] 보고서", 0)).toBe("- [ ] 보고서");
  });

  it("대문자 '- [X]'도 토글하면 '- [ ]'가 된다", () => {
    expect(toggleTaskLine("- [X] 보고서", 0)).toBe("- [ ] 보고서");
  });

  it("지정한 줄만 바꾸고 다른 줄은 그대로 둔다", () => {
    const before = "- [ ] 하나\n- [ ] 둘\n평문";
    expect(toggleTaskLine(before, 1)).toBe("- [ ] 하나\n- [x] 둘\n평문");
  });

  it("동일 문구 체크박스가 여러 줄이어도 지정한 line만 바꾼다 (FR-007)", () => {
    const before = "- [ ] 같은 일\n- [ ] 같은 일";
    expect(toggleTaskLine(before, 0)).toBe("- [x] 같은 일\n- [ ] 같은 일");
  });

  it("체크박스가 아닌 줄을 토글하면 원문 그대로다 (no-op)", () => {
    const before = "# 제목\n평문";
    expect(toggleTaskLine(before, 0)).toBe(before);
    expect(toggleTaskLine(before, 1)).toBe(before);
  });

  it("범위를 벗어난 인덱스는 원문 그대로다 (no-op)", () => {
    const before = "- [ ] 하나";
    expect(toggleTaskLine(before, 5)).toBe(before);
    expect(toggleTaskLine(before, -1)).toBe(before);
  });

  it("토글 후 줄 수(split 길이)가 보존된다", () => {
    const before = "- [ ] 하나\n\n- [x] 둘\n평문";
    expect(toggleTaskLine(before, 0).split("\n").length).toBe(
      before.split("\n").length,
    );
  });
});
