import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BodyEditor } from "./BodyEditor";

const HINT = "체크박스를 만들려면 -- 를 눌러주세요";

// 제어 컴포넌트를 실제처럼 구동하기 위한 상태 보유 하네스.
function Harness({ initial }: { initial: string }) {
  const [c, setC] = useState(initial);
  return <BodyEditor content={c} onChange={setC} />;
}

describe("BodyEditor 안내·렌더", () => {
  it("빈 본문이면 체크박스 만드는 법 안내를 보여준다", () => {
    render(<BodyEditor content="" onChange={() => {}} />);
    expect(screen.getByPlaceholderText(HINT)).toBeInTheDocument();
  });

  it("기존 체크박스 본문을 클릭 가능한 체크박스로 렌더한다", () => {
    render(<BodyEditor content={"- [ ] 우유\n- [x] 운동"} onChange={() => {}} />);
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(2);
    expect(boxes[0]).toHaveAttribute("aria-checked", "false");
    expect(boxes[1]).toHaveAttribute("aria-checked", "true");
  });
});

describe("BodyEditor 편집 상태에서 바로 체크", () => {
  it("체크박스를 클릭하면 토글된 content로 onChange한다", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<BodyEditor content="- [ ] 우유" onChange={onChange} />);
    await user.click(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledWith("- [x] 우유");
  });

  it("클릭하면 완료 상태(aria-checked)가 즉시 반영된다", async () => {
    const user = userEvent.setup();
    render(<Harness initial="- [ ] 우유" />);
    await user.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
  });
});

describe("BodyEditor -- 로 체크박스 생성 (맨 앞에서만)", () => {
  it("빈 줄 맨 앞에서 --를 입력하면 체크박스가 생긴다", async () => {
    const user = userEvent.setup();
    render(<Harness initial="" />);
    await user.type(screen.getByPlaceholderText(HINT), "--");
    expect(screen.getByRole("checkbox")).toBeInTheDocument();
  });

  it("-- 로 만든 뒤 이어서 입력하면 그 텍스트가 할 일 내용이 된다", async () => {
    const user = userEvent.setup();
    render(<Harness initial="" />);
    await user.type(screen.getByPlaceholderText(HINT), "--");
    await user.type(screen.getByRole("textbox"), "우유사기");
    expect(screen.getByDisplayValue("우유사기")).toBeInTheDocument();
  });

  it("문장 중간의 --는 체크박스로 바꾸지 않는다", async () => {
    const user = userEvent.setup();
    render(<Harness initial="메모" />);
    await user.type(screen.getByDisplayValue("메모"), "--");
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });
});

describe("BodyEditor 줄 추가", () => {
  it("체크박스 줄에서 Enter를 누르면 다음 체크박스 줄이 생긴다", async () => {
    const user = userEvent.setup();
    render(<Harness initial="- [ ] 우유" />);
    screen.getByDisplayValue("우유").focus();
    await user.keyboard("{Enter}");
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
  });
});

describe("BodyEditor 한글 IME 조합", () => {
  it("조합 중 Enter는 줄을 추가하지 않는다 (마지막 글자 다음 줄 중복 방지)", () => {
    const onChange = vi.fn();
    render(<BodyEditor content="- [ ] 우유" onChange={onChange} />);
    const label = screen.getByDisplayValue("우유");
    fireEvent.compositionStart(label);
    fireEvent.keyDown(label, { key: "Enter" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("조합이 끝난 뒤 Enter는 정상적으로 줄을 추가한다", () => {
    const onChange = vi.fn();
    render(<BodyEditor content="- [ ] 우유" onChange={onChange} />);
    const label = screen.getByDisplayValue("우유");
    fireEvent.compositionStart(label);
    fireEvent.compositionEnd(label);
    fireEvent.keyDown(label, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("- [ ] 우유\n- [ ] ");
  });
});
