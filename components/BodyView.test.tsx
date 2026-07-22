import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BodyView } from "./BodyView";

// contracts/body-view-ui.md — BodyView 계약. 한 테스트당 한 동작.

describe("BodyView 체크박스 (US1)", () => {
  it("미완료 체크박스를 aria-checked=false로 렌더한다", () => {
    render(<BodyView content="- [ ] 보고서" onToggle={() => {}} />);
    expect(screen.getByRole("checkbox", { name: "보고서" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("완료 체크박스를 aria-checked=true로 렌더하고 라벨에 취소선을 적용한다 (FR-006)", () => {
    render(<BodyView content="- [x] 완료함" onToggle={() => {}} />);
    expect(screen.getByRole("checkbox", { name: "완료함" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByText("완료함")).toHaveStyle({
      textDecoration: "line-through",
    });
  });

  it("체크박스를 클릭하면 그 줄 인덱스로 onToggle을 한 번 호출한다 (FR-004)", async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    render(<BodyView content="- [ ] 보고서" onToggle={onToggle} />);
    await user.click(screen.getByRole("checkbox", { name: "보고서" }));
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith(0);
  });

  it("동일 문구 체크박스가 둘일 때 각 클릭이 서로 다른 line으로 통지한다 (FR-007)", async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    render(
      <BodyView content={"- [ ] 같은 일\n- [ ] 같은 일"} onToggle={onToggle} />,
    );
    const boxes = screen.getAllByRole("checkbox", { name: "같은 일" });
    await user.click(boxes[0]);
    await user.click(boxes[1]);
    expect(onToggle.mock.calls).toEqual([[0], [1]]);
  });
});

describe("BodyView 구조화 보기 (US2)", () => {
  it("'#'를 level 1 제목으로 렌더한다", () => {
    render(<BodyView content="# 큰 제목" onToggle={() => {}} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "큰 제목" }),
    ).toBeInTheDocument();
  });

  it("'##'를 level 2 제목으로 렌더한다", () => {
    render(<BodyView content="## 작은 제목" onToggle={() => {}} />);
    expect(
      screen.getByRole("heading", { level: 2, name: "작은 제목" }),
    ).toBeInTheDocument();
  });

  it("'- 항목'을 불릿 마커와 함께 렌더한다", () => {
    render(<BodyView content="- 항목" onToggle={() => {}} />);
    expect(screen.getByText("항목")).toBeInTheDocument();
    expect(screen.getByText("•")).toBeInTheDocument();
  });

  it("평문은 제목·불릿이 아닌 문단으로 렌더한다", () => {
    render(<BodyView content="평문 문장" onToggle={() => {}} />);
    expect(screen.getByText("평문 문장")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByText("•")).not.toBeInTheDocument();
  });
});
