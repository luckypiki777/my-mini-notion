# Research: Dark Mode Toggle

**Feature**: 003-dark-mode | **Date**: 2026-07-16

Technical Context에 NEEDS CLARIFICATION은 없었고, 기술 선택지가 갈리는 지점을 조사해 결정을 고정한다.

## R1. 테마 전환 메커니즘

- **Decision**: `<html data-theme="dark">` 속성 셀렉터 + `app/globals.css`의 **시맨틱 별칭 오버라이드**.
  `html[data-theme="dark"] { --text-body: …; --surface-page: …; }` 블록 하나로 전 화면 전환.
- **Rationale**: 이 코드베이스의 모든 컴포넌트는 이미 CSS 변수(대부분 시맨틱 별칭)를 인라인 스타일로
  참조한다(DESIGN.md §3.2). 별칭 값만 바꾸면 React 리렌더 없이 전 화면이 즉시 전환된다 —
  SC-001(0.1초 이내)을 구조적으로 보장. 라이트 값은 `:root`에 그대로 남아 기존 화면에 영향이 없다.
- **Alternatives considered**:
  - CSS 클래스(`.dark`): data-속성과 동등하나, 상태를 나타내는 값에는 data-속성이 관례적으로 더 명확.
  - `prefers-color-scheme` 미디어쿼리 단독: 사용자의 명시적 토글(FR-002)·저장(FR-004)을 표현할 수 없어 탈락.
  - React Context로 색상 객체 주입: 전체 트리 리렌더 + 모든 컴포넌트 수정 필요. 과도한 변경으로 탈락.

## R2. 다크 팔레트 값 (시맨틱 별칭 오버라이드 대상)

- **Decision**: 다크 블록에서 **별칭에 직접 리터럴 다크 값**을 할당한다(1회 사용 원시 토큰 12여 개를
  이중으로 만들지 않음). 값 표는 DESIGN.md §3에 같은 커밋으로 추가. 제안 값(Notion 다크 모드 계열,
  구현 시 대비 검증 후 확정):

  | 별칭 | 라이트 (현행) | 다크 (제안) |
  | --- | --- | --- |
  | `--text-title` | `#191919` | `#ffffff` |
  | `--text-body` | `#37352f` | `#d4d4d0` |
  | `--text-muted` | `#787774` | `#9f9e9b` |
  | `--text-faint` | `#9b9a97` | `#7d7c78` |
  | `--text-link` | `#2383e2` | `#529cea` |
  | `--surface-page` | `#ffffff` | `#191919` |
  | `--surface-panel` | `#f7f7f5` | `#202020` |
  | `--surface-card` | `#ffffff` | `#232323` |
  | `--surface-hover` | `#efefef` | `#2c2c2b` |
  | `--surface-active` | `#e6e6e4` | `#373736` |
  | `--surface-selected` | `#e7f1fb` | `#1c3049` |
  | `--border-default` | `#ededec` | `#2f2f2e` |
  | `--border-strong` | `#e0e0de` | `#3f3f3d` |
  | `--accent` / `--accent-hover` / `--focus-ring` | 유지 | 유지 (`#2383e2` 흰 텍스트 대비 동일) |

  상태색(`--nt-red/green/yellow`)·그림자·모션 토큰은 v1에서 변경하지 않는다(다크 배경 위 대비 충분,
  그림자는 다크에서 시각 효과가 약할 뿐 해롭지 않음).
- **Rationale**: 컴포넌트가 바라보는 계약은 별칭이다(DESIGN.md §10 "시맨틱 별칭 우선"). 별칭만
  오버라이드하면 원시 웜 그레이 램프(`--nt-*`)는 "라이트 팔레트 정의"로서 그대로 보존된다.
  `--nt-ink`를 직접 쓰는 곳(N 마크, 토스트 배경)은 다크에서도 진한 배경+흰 글자로 성립하므로 유지.
- **Alternatives considered**:
  - 원시 다크 토큰(`--ntd-*`) 신설 후 별칭 재매핑: 토큰 어휘가 2배로 늘고 각 토큰이 정확히 1곳에서만
    쓰임 — YAGNI(원칙 IV)로 탈락. 다크 변형이 늘어나면 그때 토큰화 재검토(DESIGN.md §10과 일치).
  - 원시 토큰(`--nt-*`) 자체를 다크에서 재정의: `--nt-ink`처럼 "어두운 잉크" 의미로 배경에 쓰인 토큰이
    반전되어 토스트·N 마크가 깨짐 — 탈락.

## R3. 하드코딩 표면색 토큰화 (다크 전환 전제 조건)

- **Decision**: 카드형 표면의 `background: "#fff"` 하드코딩을 `var(--surface-card)`로 치환:
  `globals.css`의 `.mn-slash`·`.mn-nick`·`.mn-recent`, `components/ConfirmDialog.tsx`,
  `app/my/page.tsx`, `app/login/page.tsx`. **유지**: 진한/유색 배경 위 흰 글자
  (`Sidebar` N 마크, `Toast`, `Button` danger, `Avatar`, 로그인 N 마크의 `color:#fff`)와
  `--text-on-accent` — 두 테마 모두에서 성립.
- **Rationale**: 별칭 오버라이드가 효과를 내려면 표면이 별칭을 참조해야 한다. DESIGN.md §10
  "하드코딩 최소화 — 확장 시 토큰화 우선 검토"의 첫 적용 사례.
- **Alternatives considered**: 다크 블록에서 클래스별 개별 오버라이드 추가 — 중복 정의가 늘고
  디자인 시스템 원칙(별칭 참조) 위반으로 탈락.

## R4. 깜빡임 없는 초기 테마 적용 (FR-007)

- **Decision**: `app/layout.tsx`의 `<html>` 안 최상단에 **렌더링 차단 인라인 `<script>`**
  (`dangerouslySetInnerHTML`)를 넣어 첫 페인트 전에 `document.documentElement.dataset.theme`을
  설정한다. 로직: `localStorage["mininotion.theme"]`이 `"light"|"dark"`면 그 값, 아니면
  `matchMedia("(prefers-color-scheme: dark)")` 결과 (모두 try/catch — 저장 불가 환경은 시스템
  기본값으로 동작, 스펙 Edge Case). 서버 HTML에는 `data-theme`이 없으므로
  `<html suppressHydrationWarning>`을 지정한다. 스크립트 문자열은 `lib/theme.ts`에서 상수로 관리해
  단위 테스트가 가능하게 한다.
- **Rationale**: SSR은 클라이언트 선호를 모르므로 서버 렌더만으로는 깜빡임을 못 막는다. 첫 페인트
  전에 동기 실행되는 인라인 스크립트가 업계 표준 해법(next-themes도 동일 기법). SC-005(깜빡임 0회) 충족.
- **Alternatives considered**:
  - `useEffect`에서 적용: 페인트 후 실행 → 라이트가 번쩍인 뒤 다크 전환. FR-007 위반으로 탈락.
  - 쿠키 + 서버 렌더 분기: 첫 방문(쿠키 없음)에 시스템 설정을 서버가 알 수 없고, 정적 렌더를 동적으로
    바꾸는 비용 발생 — 탈락.
  - `next-themes` 라이브러리: 동일 기법의 범용 구현. 신규 의존성 + 3-상태 등 불필요 기능 — YAGNI 탈락.

## R5. 테마 상태 관리와 토글 컴포넌트

- **Decision** (구현 중 갱신 2026-07-16): 전역 상태 없이 **DOM(`html[data-theme]`)을 단일 진실**로
  삼는다. `components/ThemeToggle.tsx`는 `useSyncExternalStore`로 DOM 속성을 구독하고
  (MutationObserver, 서버 스냅숏은 `"light"`), 클릭 시 `lib/theme.ts`의 `applyTheme(next)`
  (DOM 속성 + localStorage 기록)만 호출한다 — 로컬 상태 복제가 없어 하이드레이션도 안전하다.
  당초 mounted-gate(`useEffect` + `useState`) 안은 `react-hooks/set-state-in-effect` 린트 규칙에
  걸려(신규 코드에 예외 불가, 헌법 III) React 권장 패턴으로 대체했다.
- **Rationale**: 테마를 읽는 유일한 React 소비자가 토글 버튼 하나다(화면 색은 CSS가 처리).
  Context/스토어 확장은 불필요한 결합(원칙 IV). `lib/store.tsx`는 문서 데이터 저장소로 관심사가 다르다.
- **Alternatives considered**:
  - `StoreProvider`에 theme 추가: 문서 저장 페이로드(`mininotion.v2`)와 뒤섞이고 전 트리 리렌더 유발 — 탈락.
  - `useSyncExternalStore`: 구독할 외부 변경원(다른 탭 동기화)이 스펙 범위 외라 과설계 — 탈락.

## R6. 토글 버튼 UI·접근성 (FR-003, FR-008)

- **Decision**: 사이드바 푸터(마이페이지 행 위)에 기존 DS `Button`(ghost, sm, fullWidth) 재사용.
  아이콘은 이모지 — 라이트일 때 `🌙`(클릭 시 다크로), 다크일 때 `☀️`(클릭 시 라이트로) + 텍스트 라벨
  `다크모드`/`라이트모드`. 접근성: `<button>` + `aria-pressed`(다크=true) + 상태를 설명하는
  `aria-label`. 키보드는 네이티브 버튼 동작(Tab/Enter/Space)으로 충족.
- **Rationale**: 스펙 Clarification "해/달 아이콘 버튼" 확정. 이 코드베이스는 이모지 아이콘이 관례
  (`🗑 삭제`, `＋ 새 페이지`)라 SVG 신규 도입보다 일관적. 기존 Button 재사용으로 hover/press/focus
  상태를 공짜로 얻음(디자인 시스템 충실).
- **Alternatives considered**:
  - `role="switch"` + `aria-checked`: 유효하나 보조기술 지원 편차가 있고, 이 앱의 다른 컨트롤과
    일관성이 떨어짐 — `aria-pressed` 토글 버튼 선택.
  - 인라인 SVG 해/달: 시각적 통제는 좋으나 코드베이스 관례(이모지)와 어긋나고 추가 코드 — 탈락.

## R7. 저장 키·검증

- **Decision**: `localStorage` 키 `mininotion.theme`, 값은 `"light" | "dark"` 문자열 그대로
  (JSON 아님). 읽을 때 두 값 이외는 "저장 없음"으로 취급.
- **Rationale**: 기존 `mininotion.v2` 네임스페이스 관례 준수. 단일 열거값이라 JSON 직렬화 불필요.
  잘못된 값 방어는 FR-005 기본값 규칙으로 자연 처리.
- **Alternatives considered**: `mininotion.v2` 페이로드에 포함 — 문서 데이터와 수명주기가 달라
  (테마는 로그인 화면에서도 필요) 탈락.

## R8. 테스트 전략 (원칙 I 모킹 정책 적용)

- **Decision**:
  - `resolveInitialTheme(stored: string | null, systemDark: boolean)` 순수 함수로 분리 →
    `matchMedia`/`localStorage`를 모킹하지 않고 입력 주입으로 단위 테스트.
  - `applyTheme`은 jsdom의 **실제** `document.documentElement`·`localStorage`로 검증(모킹 없음).
  - `ThemeToggle`은 RTL로 클릭 → `html[data-theme]`·localStorage·아이콘/aria 변화를 관찰.
  - 인라인 스크립트 문자열은 `new Function`으로 jsdom에서 실행해 동작 검증.
- **Rationale**: 실제 동작 검증 우선, 모킹 최소화 — 헌법 원칙 I의 모킹 정책 그대로.
- **Alternatives considered**: `window.matchMedia` 전역 모킹 — jsdom 미구현 API라 모킹이 불가피해
  보이지만, 순수 함수 분리로 모킹 자체를 제거하는 쪽이 정책에 부합.
