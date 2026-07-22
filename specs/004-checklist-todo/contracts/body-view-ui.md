# Contract: 보기 모드 & 모드 토글 UI

**Feature**: 004-checklist-todo

`components/BodyView.tsx`(신규)와 `app/(workspace)/doc/[id]/page.tsx`(수정)의 UI 계약이다.
RTL 컴포넌트 테스트의 기준.

## `BodyView` 컴포넌트

### Props

```ts
interface BodyViewProps {
  content: string;                 // 본문 마크다운 원문
  onToggle: (line: number) => void; // 체크박스 클릭 시 해당 줄 인덱스 통지
}
```

### 렌더 계약

- `parseBlocks(content)` 결과를 순서대로 렌더한다.
- **체크박스**: 클릭 가능한 컨트롤 + 라벨 텍스트. `role="checkbox"` 및 `aria-checked`로 상태 노출.
  클릭하면 `onToggle(block.line)` 호출. 완료 항목의 라벨은 `line-through` + `--text-faint`로 구분(FR-006).
- **헤딩**: level 1 → `--fs-h2`, level 2 → `--fs-h3`, 색 `--text-title`, semibold 이상.
- **불릿**: 앞에 불릿 마커 + 텍스트(`--text-body`).
- **문단**: 텍스트(`--text-body`, 15px/1.7). 빈 줄(`blank`)은 수직 여백만.
- 스타일은 기존 디자인 토큰만 사용(신규 토큰 없음). 인라인 스타일 + CSS 변수.
- 빈 본문(`""`) → 눈에 보이는 할 일/텍스트 없음(빈 표시). (빈 글은 기본이 편집 모드라 실제로는 거의 안 보임)

### 테스트 시나리오(BodyView)

1. 미완료 체크박스 블록이 `aria-checked=false`인 체크박스로 렌더된다.
2. 완료 체크박스는 `aria-checked=true`이고 라벨에 `line-through` 스타일이 적용된다.
3. 체크박스를 클릭하면 정확한 `line` 인덱스로 `onToggle`이 한 번 호출된다.
4. `#`/`##`가 서로 다른 크기의 제목으로, `- 항목`이 불릿으로, 평문이 문단으로 렌더된다.
5. 같은 문구 체크박스가 둘일 때 각각의 클릭이 서로 다른 `line`으로 `onToggle`을 부른다(FR-007).

## 글 상세(DocPage) 모드 통합

### 계약

- 상단 액션 바에 **보기/편집 토글 버튼**(DS `Button`, sm). 접근 이름은 전환 대상("편집"/"보기"),
  `aria-pressed`로 현재 편집 모드 여부 노출(ThemeToggle 관례).
- **편집 모드**: 기존 `textarea`(placeholder `내용을 입력하세요…`, `.mn-body-in`)를 렌더 —
  기존 편집·자동 저장 동작 그대로(FR-002).
- **보기 모드**: `BodyView`를 렌더. `onToggle(line)`은
  `updatePage(page.id, { content: toggleTaskLine(page.content, line) })`를 호출(FR-004·FR-005) →
  기존 자동 저장 경로로 반영.
- **기본 모드(FR-014)**: 글이 로드되면 `content.trim()===""`이면 편집, 아니면 보기로 초기화.
  초기화는 글 id별 1회(문서 전환 시 재초기화).
- **공통 요소(모드 무관)**: 커버 배너·아이콘·제목 입력·"만든 날짜" 메타·글자 수 카운터·저장 표시·
  삭제 버튼은 두 모드 모두 그대로. 카운터는 `countChars(page.content)` 원문 기준(FR-012).

### 테스트 시나리오(DocPage 통합)

1. 저장된(비어 있지 않은) 글을 열면 **보기 모드**로 시작한다(textarea 없음, BodyView의 렌더 결과 존재).
2. 본문이 빈 글을 열면 **편집 모드**로 시작한다(textarea 존재).
3. 보기 모드에서 토글 버튼을 누르면 편집 모드가 되어 textarea가 나타난다(그 반대도).
4. 보기 모드에서 체크박스를 클릭하면 본문이 토글되어 저장 경로로 반영되고(주입 fake repo의 `updatePage` 호출), 다시 렌더 시 완료 상태가 반영된다(SC-002).
5. 글자 수 카운터는 보기 모드에서도 원문 길이를 표시하고, 스크롤 영역 밖에 위치한다(기존 계약 유지).
6. 커버 배너·"만든 날짜" 라벨은 두 모드 공통으로 존재한다(기존 테스트 유지).

## 기존 테스트 조정(마이그레이션)

`doc/[id]/page.test.tsx`에서 본문 textarea에 입력/조회하던 테스트(글자 수 US1/US2, 자동 저장,
"본인 글 렌더")는 **편집 모드 진입 후** textarea에 접근하도록 조정한다. 커버·메타 라벨 테스트는
공통 요소라 변경하지 않는다. (근거: research.md R8)
