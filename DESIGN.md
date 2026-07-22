# DESIGN.md — 미니 노션 (Mini Notion) 디자인 시스템

> Notion을 닮은, 여백이 넉넉한 **웜 뉴트럴 + 블루 액센트** 문서 UI.
> 이 문서는 실제 소스에서 추출한 **단일 진실 공급원(single source of truth)** 입니다.

---

## 1. 개요 (Overview)

미니 노션은 개인용 글 정리 도구로, **웜 그레이(warm gray) 램프 위에 Notion 블루를 액센트로** 얹은 절제된 문서 UI입니다. 넓은 여백, 미묘한 그림자, 빠른 마이크로 인터랙션으로 "가볍지만 정돈된" 느낌을 만듭니다.

이 문서의 목적은 **코드를 리팩터링·재생성·프레임워크 이전하더라도 지금의 시각 정체성(look & feel)이 유실되지 않도록** 값을 고정하는 것입니다. 색·간격·그림자·컴포넌트 스펙을 실제 구현물에서 그대로 뽑았으며, 이 문서만 보면 현재 화면을 픽셀 단위로 복원할 수 있어야 합니다.

- **디자인 토큰의 진실은 `app/globals.css`의 `:root`** 입니다. 값이 바뀌면 이 문서도 함께 갱신합니다.
- 모든 컴포넌트는 **인라인 스타일 + CSS 변수** 로 토큰을 참조합니다(별도 CSS 프레임워크 없음).
- 언어/서체는 한국어 UI에 최적화된 **Pretendard Variable** 단일 브랜드 서체입니다.

> **사용법:** 새 색·간격·컴포넌트가 필요하면 먼저 이 문서와 `:root` 토큰을 확인해 **기존 토큰을 재사용**합니다. 부득이하게 값을 추가하면 `globals.css`와 이 문서를 같은 커밋에서 갱신합니다.

_출처: `app/globals.css`, `app/layout.tsx`_

---

## 2. 디자인 원칙 (Principles)

구현에서 실제로 드러나는 원칙 4가지입니다. 각 원칙은 토큰/코드로 뒷받침됩니다.

| 원칙 | 설명 | 근거 (토큰/코드) |
| --- | --- | --- |
| **절제된 색** | 무채색 웜 그레이가 화면의 90%를 차지하고, 컬러는 액센트(블루)와 상태색(빨강/초록/노랑)에만 최소로 사용. | 뉴트럴 램프 `--nt-black`…`--nt-surface`, 액센트 `--accent`(단 하나) |
| **넉넉한 여백** | 본문은 최대 720px 폭에 넓은 패딩. 화면 중앙 정렬로 시선을 콘텐츠에 집중. | 홈/문서 `maxWidth: 720`, `padding: 56px 40px` / `44px 40px 80px` |
| **미묘한 그림자** | 카드·모달은 진한 테두리 대신 얕은 그림자로 층위만 살짝 구분. | `--shadow-xs`, `--shadow-sm`, `--shadow-menu` |
| **빠른 마이크로 인터랙션** | hover·press·포커스 반응이 120–200ms로 짧고, 표준 이징으로 절제되게 움직임. | `--dur-fast: 120ms`, `--dur-med: 200ms`, `--ease-standard`, 버튼 `active` 시 `scale(0.98)` |

_출처: `app/globals.css`, `components/ds/Button.tsx`, `app/(workspace)/page.tsx`, `app/(workspace)/doc/[id]/page.tsx`_

---

## 3. 컬러 (Color)

### 3.1 원시 토큰 (Raw tokens)

#### 뉴트럴 — 웜 그레이 램프 (Notion 시그니처)

| 토큰 | Hex | 용도 |
| --- | --- | --- |
| `--nt-black` | `#191919` | 가장 진한 잉크 — 제목 텍스트 |
| `--nt-ink` | `#37352f` | 기본 본문 텍스트, 브랜드 마크(N) 배경, 토스트 배경 |
| `--nt-gray-700` | `#5a5852` | 진한 회색 (보조) |
| `--nt-gray-600` | `#787774` | 뮤트 텍스트 (설명·캡션) |
| `--nt-gray-500` | `#9b9a97` | 페인트 텍스트 (플레이스홀더·메타) |
| `--nt-gray-400` | `#b9b9b7` | 가장 옅은 회색 텍스트 |
| `--nt-line` | `#ededec` | 기본 구분선·테두리 |
| `--nt-line-strong` | `#e0e0de` | 강한 테두리 (입력창·secondary 버튼) |
| `--nt-hover` | `#efefef` | hover 배경 |
| `--nt-active` | `#e6e6e4` | active(눌림) 배경 |
| `--nt-subtle` | `#f7f7f5` | 은은한 패널 배경 (사이드바·로그인 바탕) |
| `--nt-surface` | `#ffffff` | 페이지·카드 표면 |

#### 액센트 — Notion 블루

| 토큰 | Hex / 값 | 용도 |
| --- | --- | --- |
| `--nt-blue` | `#2383e2` | 액센트 (primary 버튼, 링크, 선택 상태 텍스트) |
| `--nt-blue-hover` | `#0b6fcc` | 액센트 hover |
| `--nt-blue-soft` | `#e7f1fb` | 선택된 항목 배경 (사이드바 선택) |
| `--nt-blue-ring` | `rgba(35, 131, 226, 0.28)` | 포커스 링 |

#### 시맨틱 상태색 (Status)

| 토큰 | Hex | 용도 |
| --- | --- | --- |
| `--nt-red` | `#eb5757` | 위험(danger) — 삭제 버튼, invalid 입력 테두리 |
| `--nt-red-soft` | `#fbe9e9` | 위험 연한 배경 |
| `--nt-green` | `#4a9d6a` | 성공 — "저장됨 ✓" 표시 |
| `--nt-green-soft` | `#e7f3ec` | 성공 연한 배경 |
| `--nt-yellow` | `#cb912f` | 주의 |
| `--nt-yellow-soft` | `#faf3e2` | 주의 연한 배경 |

> `danger` 버튼의 hover 배경 `#d84a4a` 는 토큰이 아닌 컴포넌트 하드코딩 값입니다(`Button.tsx`).

### 3.2 시맨틱 별칭 (Semantic aliases)

컴포넌트는 원시 토큰이 아닌 **아래 별칭을 우선 참조**합니다.

| 별칭 | 매핑 | 용도 |
| --- | --- | --- |
| `--text-title` | `--nt-black` | 제목 텍스트 |
| `--text-body` | `--nt-ink` | 본문 텍스트 (기본) |
| `--text-muted` | `--nt-gray-600` | 보조 설명 텍스트 |
| `--text-faint` | `--nt-gray-500` | 메타·플레이스홀더 텍스트 |
| `--text-on-accent` | `#ffffff` | 액센트 위 텍스트 |
| `--text-link` | `--nt-blue` | 링크 텍스트 |
| `--surface-page` | `--nt-surface` | 페이지 배경 |
| `--surface-panel` | `--nt-subtle` | 패널 배경 (사이드바·로그인·마이) |
| `--surface-card` | `--nt-surface` | 카드 표면 |
| `--surface-hover` | `--nt-hover` | hover 배경 |
| `--surface-active` | `--nt-active` | active 배경 |
| `--surface-selected` | `--nt-blue-soft` | 선택 배경 |
| `--border-default` | `--nt-line` | 기본 테두리 |
| `--border-strong` | `--nt-line-strong` | 강한 테두리 |
| `--accent` | `--nt-blue` | 액센트 |
| `--accent-hover` | `--nt-blue-hover` | 액센트 hover |
| `--focus-ring` | `--nt-blue-ring` | 포커스 링 |
| `--text-selected` | `--nt-blue` | 선택 상태 텍스트 (사이드바 선택 항목 — 다크에서 밝은 파랑으로 분리) |

### 3.3 다크 테마 팔레트 (Dark theme)

`html[data-theme="dark"]`에서 **시맨틱 별칭만** 아래 값으로 오버라이드합니다(원시 `--nt-*` 램프·상태색·
그림자·모션·타이포는 라이트 정의 그대로). 테마 전환은 003-dark-mode 기능(사이드바 ThemeToggle)이
`<html data-theme>` 속성으로 제어합니다. 모든 텍스트/배경 조합은 WCAG AA(≥4.5:1) 검증을 마쳤습니다.

| 별칭 | 라이트 | 다크 | 다크 대비(주 배경) |
| --- | --- | --- | --- |
| `--text-title` | `#191919` | `#ffffff` | 17.6 (page) |
| `--text-body` | `#37352f` | `#d4d4d0` | 11.8 (page) |
| `--text-muted` | `#787774` | `#9f9e9b` | 6.6 (page) |
| `--text-faint` | `#9b9a97` | `#92918d` | 5.6 (page) · 5.0 (card) |
| `--text-link` | `#2383e2` | `#529cea` | 6.1 (page) |
| `--text-selected` | `#2383e2` | `#6cb0f5` | 5.8 (selected) |
| `--surface-page` | `#ffffff` | `#191919` | — |
| `--surface-panel` | `#f7f7f5` | `#202020` | — |
| `--surface-card` | `#ffffff` | `#232323` | — |
| `--surface-hover` | `#efefef` | `#2c2c2b` | — |
| `--surface-active` | `#e6e6e4` | `#373736` | — |
| `--surface-selected` | `#e7f1fb` | `#1c3049` | — |
| `--border-default` | `#ededec` | `#2f2f2e` | — |
| `--border-strong` | `#e0e0de` | `#3f3f3d` | — |

> `--accent`·`--accent-hover`·`--focus-ring`·`--text-on-accent`는 두 테마 공통입니다.
> 진한 배경 위 고정 흰 글자(N 마크·토스트·danger 버튼·아바타)는 두 테마 모두 성립하므로 유지합니다.

### 3.4 아바타 팔레트 (별도)

아바타는 이름 문자열을 해시해 아래 **웜 팔레트 8색** 중 하나를 결정적으로 선택합니다(위 토큰과 별개, `Avatar.tsx` 하드코딩).

`#eb5757` · `#cc782f` · `#c29343` · `#548164` · `#487ca5` · `#8a67ab` · `#b35488` · `#976d57`

_출처: `app/globals.css` (`:root`), `components/ds/Avatar.tsx`, `components/ds/Button.tsx`_

---

## 4. 타이포그래피 (Typography)

### 4.1 서체 (Font family)

| 토큰 | 값 |
| --- | --- |
| `--font-sans` | `"Pretendard Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif` |
| `--font-mono` | `ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace` |

- **Pretendard Variable** 이 단일 브랜드 서체입니다. 가변 굵기 범위 **45–920** (`@font-face`의 `font-weight: 45 920`).
- 로딩: `font-display: swap`, `src: url("/fonts/PretendardVariable.woff2") format("woff2-variations")`.

### 4.2 굵기 (Weights) — 4단계

| 토큰 | 값 | 용도 |
| --- | --- | --- |
| `--fw-regular` | `400` | 본문 기본 |
| `--fw-medium` | `500` | 버튼·선택된 항목 |
| `--fw-semibold` | `600` | 카드 제목·eyebrow·아바타 이니셜 |
| `--fw-bold` | `700` | 제목·브랜드 마크 |

### 4.3 폰트 스케일 (Scale)

| 토큰 | px | 용도 |
| --- | --- | --- |
| `--fs-display` | `40px` | 최대 디스플레이 |
| `--fs-h1` | `30px` | 홈 인사말 등 대제목 |
| `--fs-h2` | `24px` | H2 |
| `--fs-h3` | `19px` | H3 |
| `--fs-lg` | `16px` | 큰 본문 |
| `--fs-body` | `15px` | 기본 본문 · lg 버튼 |
| `--fs-sm` | `14px` | md 버튼 · 입력 |
| `--fs-xs` | `13px` | sm 버튼/입력 · 메타 |
| `--fs-caption` | `12px` | 캡션 · eyebrow |

> 페이지 레벨 클래스(`.mn-title-in` 32px, `.mn-body-in`/`.mn-slash`/`.mn-nick` 15px)는 스케일 토큰을 직접 쓰지 않고 **px를 하드코딩**합니다(§7 참조).

_출처: `app/globals.css` (`:root`, `@font-face`), `public/fonts/PretendardVariable.woff2`_

---

## 5. 간격·모서리·그림자·모션 (Spacing · Radius · Shadow · Motion)

### 5.1 모서리 (Radius)

| 토큰 | 값 | 용도 |
| --- | --- | --- |
| `--radius-xs` | `3px` | 사이드바 항목 |
| `--radius-sm` | `5px` | 버튼·입력·아바타(square) |
| `--radius-md` | `6px` | 최근 글 카드·토스트 |
| `--radius-lg` | `10px` | 모달·로그인/마이 카드 |
| `--radius-full` | `999px` | 완전 둥근 (필/아바타 circle는 별도 `50%`) |

### 5.2 그림자 (Shadow)

| 토큰 | 값 | 용도 |
| --- | --- | --- |
| `--shadow-xs` | `0 1px 2px rgba(15, 15, 15, 0.06)` | secondary 버튼·카드 hover·로그인/마이 카드 |
| `--shadow-sm` | `rgba(15,15,15,0.05) 0 0 0 1px, rgba(15,15,15,0.1) 0 3px 6px, rgba(15,15,15,0.2) 0 9px 24px` | 토스트 |
| `--shadow-menu` | (`--shadow-sm`과 동일 값) | 확인 모달 |

### 5.3 레이아웃 치수 (Layout)

| 토큰 | 값 | 용도 |
| --- | --- | --- |
| `--sidebar-w` | `240px` | 사이드바 폭 |
| `--topbar-h` | `45px` | 상단바 높이 (토큰으로 정의됨) |
| `--cover-h` | `200px` | 문서 커버 이미지 배너 높이 (글 상세 상단) |

> 본문 최대 폭 `720px`, 카드 폭(로그인 340 / 마이 380 / 모달 340)은 컴포넌트에 하드코딩됩니다.

### 5.4 모션 (Motion)

| 토큰 | 값 | 용도 |
| --- | --- | --- |
| `--ease-standard` | `cubic-bezier(0.2, 0.7, 0.2, 1)` | 표준 이징 (버튼·토스트·팝) |
| `--dur-fast` | `120ms` | hover/포커스/press 전환 |
| `--dur-med` | `200ms` | 토스트/로그인 등장 |
| `--dur-slow` | `1200ms` | 스켈레톤 펄스 지속 (커버 로딩) |

**키프레임** (`globals.css`)

| 이름 | 동작 |
| --- | --- |
| `mn-toast-in` | `opacity 0→1`, `translate(-50%, 8px) → (-50%, 0)` |
| `mn-fade` | `opacity 0→1` |
| `mn-pop` | `opacity 0→1`, `scale(0.97) → scale(1)` |
| `mn-skeleton` | `opacity 1→0.55→1` 펄스 (커버 스켈레톤, `--dur-slow` 반복) |

_출처: `app/globals.css` (`:root`, `@keyframes`)_

---

## 6. 컴포넌트 (Components)

디자인 시스템(DS) 컴포넌트는 `components/ds/`에 있습니다. 모두 인라인 스타일 + CSS 변수를 사용합니다.

### 6.1 Button — `components/ds/Button.tsx`

문서·워크스페이스 전반의 액션 버튼.

**Props**

| prop | 타입 | 기본값 |
| --- | --- | --- |
| `children` | `ReactNode` | — |
| `variant` | `"primary" \| "secondary" \| "ghost" \| "danger"` | `"secondary"` |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` |
| `disabled` | `boolean` | `false` |
| `fullWidth` | `boolean` | `false` |
| `leadingIcon` | `ReactNode` | `null` |
| `trailingIcon` | `ReactNode` | `null` |
| `onClick` | `() => void` | — |
| `style` | `CSSProperties` | `{}` |
| `title` | `string` | — |
| `aria-pressed` | `boolean` | — (토글형 버튼의 눌림 상태) |
| `aria-label` | `string` | — (접근 이름 재정의) |

**Variant**

| variant | 배경 | 텍스트 | 테두리 | 굵기 | 기타 |
| --- | --- | --- | --- | --- | --- |
| `primary` | `--accent` | `--text-on-accent` | transparent | medium | — |
| `secondary` | `--surface-page` | `--text-body` | `--border-strong` | medium | `--shadow-xs` |
| `ghost` | transparent | `--text-body` | transparent | regular | — |
| `danger` | `--nt-red` | `#fff` | transparent | medium | — |

**Size**

| size | height | padding | font |
| --- | --- | --- | --- |
| `sm` | `26px` | `0 8px` | `--fs-xs` (13px) |
| `md` | `32px` | `0 12px` | `--fs-sm` (14px) |
| `lg` | `38px` | `0 16px` | `--fs-body` (15px) |

**상태**

| 상태 | 처리 |
| --- | --- |
| hover | 배경 → primary `--accent-hover` / secondary·ghost `--surface-hover` / danger `#d84a4a` |
| active (press) | `transform: scale(0.98)` |
| disabled | `opacity: 0.45`, `cursor: not-allowed`, `onClick` 무시 |
| focus | (미확인) 별도 포커스 스타일 없음 — 브라우저 기본 |

**공통:** `border-radius: --radius-sm`, `gap: 6`, `line-height: 1`, `transition: background/transform --dur-fast --ease-standard`, `white-space: nowrap`, `display: inline-flex` 중앙 정렬.

**사용 예시**

```tsx
<Button variant="primary" onClick={createFromSlash}>만들기</Button>
<Button variant="danger" size="sm" onClick={() => askDelete(page.id)}>🗑 삭제</Button>
<Button variant="ghost" size="sm" fullWidth onClick={newPage}>＋ 새 페이지</Button>
```

---

### 6.2 Input — `components/ds/Input.tsx`

leadingIcon 슬롯을 가진 래퍼 + 내부 `<input>` 구조.

**Props**

| prop | 타입 | 기본값 |
| --- | --- | --- |
| `value` | `string` | — |
| `defaultValue` | `string` | — |
| `placeholder` | `string` | — |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` |
| `disabled` | `boolean` | `false` |
| `invalid` | `boolean` | `false` |
| `leadingIcon` | `ReactNode` | `null` |
| `type` | `string` | `"text"` |
| `onChange` | `(e: ChangeEvent<HTMLInputElement>) => void` | — |
| `style` | `CSSProperties` | `{}` |

**Size**

| size | height | font |
| --- | --- | --- |
| `sm` | `30px` | `--fs-xs` (13px) |
| `md` | `34px` | `--fs-sm` (14px) |
| `lg` | `40px` | `--fs-sm` (14px) |

**상태**

| 상태 | 처리 |
| --- | --- |
| 기본 | 테두리 `--border-strong`, 배경 `--surface-page` |
| focus | 테두리 `--accent` + `box-shadow: 0 0 0 3px --focus-ring` |
| invalid | 테두리 `--nt-red` |
| disabled | 배경 `--surface-panel`, `opacity: 0.6` |

**공통:** `padding: 0 10px`, `gap: 6`, `border-radius: --radius-sm`, `transition: border-color/box-shadow --dur-fast`.

**사용 예시**

```tsx
<Input size="sm" placeholder="검색" value={search}
       onChange={(e) => setSearch(e.target.value)} style={{ width: "100%" }} />
```

---

### 6.3 Avatar — `components/ds/Avatar.tsx`

이름 이니셜 또는 이미지. 이름 해시로 배경색을 결정적으로 선택.

**Props**

| prop | 타입 | 기본값 |
| --- | --- | --- |
| `name` | `string` | `""` |
| `src` | `string` | — |
| `size` | `number` (px) | `28` |
| `shape` | `"circle" \| "square"` | `"circle"` |
| `color` | `string` | — (지정 시 해시 대신 이 색 사용) |
| `style` | `CSSProperties` | `{}` |

**동작**

- **이니셜:** 이름을 공백으로 나눠 앞 2단어의 첫 글자를 대문자로. 비어 있으면 `"?"`.
- **모양:** `circle` → `border-radius: 50%`, `square` → `--radius-sm`.
- **배경:** `src` 있으면 이미지, 없으면 `color` 또는 이름 해시 팔레트(§3.4).
- **글자:** `color: #fff`, `font-size: round(size × 0.42)`, `font-weight: semibold`.

**사용 예시**

```tsx
<Avatar name={nickname} size={24} />   // 사이드바 푸터
<Avatar name={nickname} size={64} />   // 마이 페이지
```

---

### 6.4 SidebarItem — `components/ds/SidebarItem.tsx`

사이드바의 페이지 목록 한 줄.

**Props**

| prop | 타입 | 기본값 |
| --- | --- | --- |
| `label` | `string` | — |
| `icon` | `ReactNode` | — |
| `emoji` | `string` | — |
| `selected` | `boolean` | `false` |
| `depth` | `number` | `0` |
| `trailing` | `ReactNode` | — |
| `count` | `number \| null` | `null` |
| `onClick` | `() => void` | — |
| `style` | `CSSProperties` | `{}` |

**상태 / 레이아웃**

| 항목 | 값 |
| --- | --- |
| 높이 | `28px` |
| 좌측 패딩 | `8 + depth × 16` (들여쓰기) / 우측 `6` |
| 모서리 | `--radius-xs` |
| 배경 | selected `--surface-selected` / hover `--surface-hover` / 기본 transparent |
| 텍스트색 | selected `--text-selected` / 기본 `--text-body` |
| 굵기 | selected medium / 기본 regular |
| 글자 크기 | `--fs-sm` |
| 아이콘 슬롯 | 폭 `18`, emoji `font-size: 15` |
| count | `--fs-xs`, `--text-faint` |

**사용 예시**

```tsx
<SidebarItem label={p.title} emoji={p.icon}
             selected={pathname === `/doc/${p.id}`}
             onClick={() => openPage(p.id)} />
```

---

### 6.5 합성 컴포넌트 (Composite)

| 컴포넌트 | 구조 | 핵심 스타일 |
| --- | --- | --- |
| **Sidebar** (`components/Sidebar.tsx`) | `aside` (폭 `--sidebar-w`, 배경 `--surface-panel`, 우측 테두리) → 워크스페이스 헤더(N 마크 22×22, `--nt-ink` + 우측 끝 **접기 버튼** `«`) + 검색(Input sm) + `＋ 새 페이지`(ghost) + eyebrow `내 글 · N` + 페이지 목록(SidebarItem) + 푸터(Avatar 24 — 프로필 이미지가 있으면 사진 표시 → 마이페이지). **접힘 상태**에서는 `aside` 전체 대신 좌상단 고정(`position: fixed; top/left: 10`) **펼치기 버튼** `»` 하나만 렌더. 토글 버튼 공통: 24×24 네이티브 `button`, 테두리 없음, `--radius-sm`, 색 `--text-muted`, hover `--surface-hover`, 전환 `--dur-fast --ease-standard`, `aria-label` "사이드바 접기"/"사이드바 펼치기" | `padding: 10px 8px`, `gap: 6` |
| **Toast** (`components/Toast.tsx`) | 화면 하단 중앙 고정 알림 | `bottom: 28`, 배경 `--nt-ink`, `#fff`, `padding: 10px 18px`, `--radius-md`, `--shadow-sm`, `z: 60`, `mn-toast-in 200ms` |
| **ConfirmDialog** (`components/ConfirmDialog.tsx`) | 오버레이(`rgba(15,15,15,.35)`, `mn-fade 120ms`) + 카드(폭 340, `#fff`, `--radius-lg`, `--shadow-menu`, `padding: 22`, `mn-pop 150ms`). 제목 700 17px + 본문 14px muted + `취소`(secondary)/`삭제`(danger) | 삭제 확인용 모달 |
| **CharCounter** (`components/CharCounter.tsx`) | 내용 글자 수 배지 `"N자"`. 편집 페인 우측 하단에 고정(스크롤 영역 밖). 시각 표시 전용 — 자동 낭독(`aria-live`) 미사용. | 텍스트 `--text-faint`, `font-size: --fs-caption`, 배경 `--surface-page`, 테두리 `--border-default`, `--radius-full`, `--shadow-xs`, `padding: 3px 10px`; 배치는 페이지가 `position: absolute; right: 24; bottom: 18; pointer-events: none`로 담당 |
| **ThemeToggle** (`components/ThemeToggle.tsx`) | 사이드바 푸터(마이페이지 행 위)의 테마 토글. DS Button(ghost·sm·fullWidth) 재사용, 라이트=`🌙 다크모드`/다크=`☀️ 라이트모드` 이모지+라벨. `aria-pressed`(다크=true) + `aria-label`(`다크모드로 전환`/`라이트모드로 전환`). 클릭 시 `lib/theme.ts`의 `applyTheme`으로 `html[data-theme]`(단일 진실)과 localStorage(`mininotion.theme`) 갱신 — 색은 §3.3 다크 팔레트가 CSS로 처리. 표시 상태는 `useSyncExternalStore`로 DOM 속성을 구독해 결정(서버 스냅숏 라이트 → 하이드레이션 안전) | 컨테이너 `padding: 0 4px` (사이드바 버튼 관례) |
| **CoverImage** (`components/CoverImage.tsx`) | 글 상세 상단 커버 배너(제목 위). 고정 높이(`--cover-h`) 컨테이너에 고양이 사진 `<img>`(장식용 빈 `alt`) + 로딩 중 `.mn-skeleton` 오버레이 + 실패 시 "다시 시도"(Button secondary sm). `refreshKey`(=`${page.id}:${page.updatedAt}`) 변경마다 재조회, `?n=` nonce로 캐시버스팅, 5초 타임아웃 안전망. 이미지 소스: `https://cataas.com/cat/cute`. | `position: relative`, `overflow: hidden`, `object-fit: cover`; loading/loaded/error 어느 상태든 높이 `--cover-h` 고정(레이아웃 시프트 0), `data-status`로 상태 노출 |
| **BodyView** (`components/BodyView.tsx`) | 글 상세 **보기 모드** 본문 렌더러(004). `lib/markdown.ts`의 `parseBlocks`로 본문을 블록(체크박스·헤딩·불릿·문단·빈 줄)으로 해석해 표시한다. 체크박스는 `role="checkbox"`+`aria-checked` 버튼으로, 클릭 시 `onToggle(line)`으로 해당 줄을 통지(글 상세가 `toggleTaskLine`으로 본문 원문을 갱신 → 기존 자동 저장). 완료 항목은 `--text-faint`+취소선으로 구분. **신규 토큰 없음** — 기존 토큰만 인라인으로 사용. | 체크박스 박스 18×18, 테두리 `--border-strong`/체크 시 배경·테두리 `--accent`, `--radius-xs`, 체크 표시 `✓`(`--text-on-accent`); 헤딩 level1 `--fs-h2`·level2 `--fs-h3`(`--text-title`, 600); 불릿 `•` 마커(`--text-faint`); 문단 `400 15px/1.7`(`--text-body`) |

_출처: `components/ds/*.tsx`, `components/Sidebar.tsx`, `components/Toast.tsx`, `components/ConfirmDialog.tsx`, `components/CharCounter.tsx`, `components/CoverImage.tsx`, `components/BodyView.tsx`_

---

## 7. 페이지 레벨 패턴 (Page Patterns)

`globals.css`에 정의된 `.mn-*` 클래스 8종 — 에디터·입력 등 페이지 전용 스타일입니다.

| 클래스 | 쓰임 | 핵심 스타일 |
| --- | --- | --- |
| `.mn-title-in` | 문서 제목 입력 (글 상세) | `font: 700 32px/1.2`, `letter-spacing: -0.02em`, `--text-title`, 테두리·배경 없음 |
| `.mn-body-in` | 문서 본문 에디터 (textarea) | `font: 400 15px/1.7`, `--text-body`, `min-height: 300px`, `resize: none`, 테두리 없음 |
| `.mn-slash` | 홈의 `/page` 슬래시 입력 | `padding: 10px 13px`, 테두리 `--border-strong`, `--radius-sm`, `font: 400 15px`; **focus** 시 테두리 `--accent` + `0 0 0 3px --focus-ring` |
| `.mn-nick` | 마이 페이지 별명 입력 | `padding: 9px 12px`, 테두리 `--border-strong`, `--radius-sm`, `font: 400 15px`; focus 처리는 `.mn-slash`와 동일 |
| `.mn-intro` | 마이 페이지 자기소개 입력 (textarea) | `padding: 9px 12px`, 테두리 `--border-strong`, `--radius-sm`, `font: 400 15px/1.6`, `min-height: 96px`, `resize: vertical`; focus 처리는 `.mn-slash`와 동일 |
| `.mn-recent` | 홈의 최근 글 카드 (button) | 테두리 `--border-default`, `--radius-md`, `#fff`, `padding: 14px`; **hover** 시 테두리 `--border-strong` + `--shadow-xs` |
| `.mn-eyebrow` | 섹션 소제목 라벨 | `font: 600 12px`, `letter-spacing: 0.06em`, `text-transform: uppercase`, `--text-faint` |
| `.mn-skeleton` | 로딩 자리표시자 (커버 이미지 로딩 중) | `background: --surface-hover`, `animation: mn-skeleton --dur-slow --ease-standard infinite`; `prefers-reduced-motion: reduce`에서 애니메이션 없음 |

> `.mn-slash`·`.mn-recent`는 `transition: ... 120ms`로 focus/hover가 부드럽게 전환됩니다.

_출처: `app/globals.css` (`.mn-*`), `app/(workspace)/page.tsx`, `app/(workspace)/doc/[id]/page.tsx`, `app/my/page.tsx`_

---

## 8. 레이아웃 & 화면 구성 (Layout)

### 8.1 셸 (Shell)

- **루트** (`app/layout.tsx`): `<html lang="ko">` → 전체 높이 `flex-column`, `overflow: hidden`. 하위에 `<Toast>`·`<ConfirmDialog>` 전역 배치. 메타데이터 title `"미니 노션"`.
- **워크스페이스** (`app/(workspace)/layout.tsx`): 인증 가드(미로그인 → `/login`). **2단 셸** = `<Sidebar>`(좌, `--sidebar-w`) + `<main>`(우, `--surface-page`, `overflow: auto`). 사이드바를 접으면 `aside`가 사라지고 `main(flex: 1)`이 전체 폭을 차지하며, 좌상단 펼치기 버튼(§6.5)으로 복원한다(레이아웃 코드는 무변경 — 분기는 Sidebar 내부).

### 8.2 화면별 구성

| 화면 | 파일 | 구성 |
| --- | --- | --- |
| **로그인** | `app/login/page.tsx` | `--surface-panel` 바탕 중앙에 카드(폭 340, `padding: 40px 34px`, `--radius-lg`, `--shadow-xs`, `mn-pop 200ms`). N 마크 56×56(radius 12) + `미니 노션` 700 26px + 설명 + `구글로 계속하기`(secondary lg fullWidth). |
| **워크스페이스 홈** | `app/(workspace)/page.tsx` | 본문 `maxWidth: 720`, `padding: 56px 40px`. 인사말 `좋은 오후예요, {nickname} 👋`(700 30px) + `.mn-slash` 슬래시 입력 + `만들기`(primary) + `최근 글` 2열 그리드(`.mn-recent` 카드) 또는 빈 상태(점선 테두리). |
| **글 상세** | `app/(workspace)/doc/[id]/page.tsx` | 상단 브레드크럼 바(`내 글 / {제목}` + **보기/편집 토글**(Button secondary sm, `aria-pressed`=편집 여부; 라벨 `✏️ 편집`/`👁 보기`) + 자동 저장 상태 `저장 중…`(`--text-muted`)/`저장됨 ✓`(`--nt-green`) + `🗑 삭제`(danger sm)). 메타 라벨은 `만든 날짜 ·`(수정 시각 컬럼이 없어 생성 시각 표기). 스크롤 영역 최상단에 **커버 배너**(CoverImage, 풀블리드 고정 높이 `--cover-h`)가 제목 위에 놓인다(§6.5). 에디터 `maxWidth: 720`, `padding: 44px 40px 80px`: 아이콘 46px → `.mn-title-in` → 메타 → 구분선 → 본문. **본문(004)**: `보기` 모드는 BodyView(마크다운 최소 문법 렌더 + 체크박스 토글, §6.5), `편집` 모드는 `.mn-body-in` textarea. 기본은 보기이며 본문이 빈 글은 편집으로 시작(FR-014). 편집 페인 루트(`position: relative`) 우측 하단에 **글자 수 카운터**(CharCounter 배지)를 스크롤 영역 밖에 절대 배치해 두 모드 모두 본문 원문 기준으로 항상 표시(§6.5, FR-012). |
| **마이 페이지** | `app/my/page.tsx` | `--surface-panel` 바탕. `← 업무로 돌아가기`(ghost) + 카드(폭 380, `--radius-lg`, `--shadow-xs`, `padding: 28`): Avatar 64(업로드한 프로필 이미지가 있으면 사진, 없으면 이니셜) + `📷 이미지 변경`(secondary sm — 숨김 파일 입력을 열어 Supabase `profile-image` 버킷에 uuid 파일명으로 업로드, 진행 중 `업로드 중…` 비활성. URL은 앞부분 `NEXT_PUBLIC_PROFILE_IMAGE_BASE_URL` + 뒷부분 `profile.image_path` 합성 — `lib/profileImage.ts`) + `.mn-nick` 별명 + `.mn-intro` 자기소개(여러 줄, 우측 하단 `N/500` 카운터 — `--text-faint`·`--fs-caption`) + 이메일(읽기전용) + `저장`(primary, 별명·자기소개 통합 저장) + `로그아웃`(ghost). |

### 8.3 레퍼런스 시안 의도 (`03-reference-design.png`)

원본 시안은 **좌측 사이드바 + 넓은 본문**의 2단 레이아웃에, 본문 중앙의 큰 인사말(`유아이볼님, 무엇을 도와드릴까요?`)과 그 아래 **카드형 UI**(오늘의 일정·할 일 등)를 배치합니다. 미니 노션은 이 의도를 **넉넉한 여백·중앙 정렬 인사말·카드 그리드**로 계승하되, 채팅 도구가 아닌 **개인 글 정리 도구**로 단순화했습니다(슬래시 입력 + 최근 글 카드).

_출처: `app/layout.tsx`, `app/(workspace)/layout.tsx`, `app/login/page.tsx`, `app/(workspace)/page.tsx`, `app/(workspace)/doc/[id]/page.tsx`, `app/my/page.tsx`, `03-reference-design.png`_

---

## 9. 에셋 인벤토리 (Assets)

| 에셋 | 경로 | 설명 |
| --- | --- | --- |
| 브랜드 서체 | `public/fonts/PretendardVariable.woff2` | Pretendard Variable, 가변 굵기 45–920. `@font-face`가 `/fonts/…`로 로드. |
| 서체 (사본) | `PretendardVariable.woff2` (루트) | 동일 파일의 루트 사본 (참고). |
| 앱 아이콘 | `app/icon.svg` | 32×32, `rx: 7`, 배경 `#37352f`(=`--nt-ink`), 흰색 `N` 마크(700). |
| 레퍼런스 시안 | `03-reference-design.png` | 원본 레이아웃·여백·카드형 UI 의도. |
| 인라인 N 마크 | (코드) | 사이드바 22×22(radius 5) / 로그인 56×56(radius 12) — SVG가 아닌 인라인 div, 배경 `--nt-ink`. |

_출처: `public/fonts/`, `app/icon.svg`, `app/globals.css` (`@font-face`), 프로젝트 루트_

---

## 10. 유지 규칙 (Maintenance)

- **코드가 진실이다.** `app/globals.css`의 `:root` 토큰이 최종 기준입니다. 값을 바꾸면 **이 문서를 같은 커밋에서 갱신**합니다.
- **기존 토큰 재사용.** 새 색·간격·컴포넌트는 먼저 §3–§5의 토큰에서 찾고, 없을 때만 신규 토큰을 추가합니다(원시 토큰 → 시맨틱 별칭 순서 유지).
- **시맨틱 별칭 우선.** 컴포넌트에서는 원시 토큰(`--nt-*`)보다 별칭(`--text-*`·`--surface-*`·`--border-*`·`--accent`)을 참조합니다.
- **하드코딩 최소화.** 현재 남아 있는 하드코딩(예: danger hover `#d84a4a`, 카드 폭 340/380, `.mn-*`의 px)은 확장 시 토큰화를 우선 검토합니다.
- **실측만 기록.** 이 문서에는 코드에 실재하는 값만 적습니다. 확인되지 않은 항목은 `(미확인)`으로 표기합니다(현재: 버튼 `:focus` 전용 스타일 없음).

> **완료 기준 체크:** `:root` 토큰(컬러/타이포/간격·그림자·모션) 전량 반영 ✓ · `.mn-*` 6종 문서화 ✓ · DS 4종(Button/Input/Avatar/SidebarItem) variant·size·상태·props 문서화 ✓ · 폰트·아이콘·시안 인벤토리 ✓.
