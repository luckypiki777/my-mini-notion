# 프롬프트 — 기존 디자인 에셋으로부터 `DESIGN.md` 생성

이 프로젝트에 이미 구축되어 있는 디자인 에셋(디자인 토큰 · 디자인 시스템 컴포넌트 ·
페이지 레벨 스타일 · 폰트 · 레퍼런스 시안)을 **하나의 문서로 고정**하기 위한 지시서입니다.
아래 지시에 따라 프로젝트 루트에 `DESIGN.md` 파일을 만들어 주세요.

> 목적: 코드를 리팩터링 · 재생성 · 프레임워크 이전하더라도 **지금의 시각 정체성(look & feel)이
> 유실되지 않도록**, 실제 구현물에서 추출한 "단일 진실 공급원(single source of truth)"을 남긴다.

===

## 1. 이 문서(`DESIGN.md`)가 왜 필요한가

- 디자인 값이 `globals.css`, 각 컴포넌트의 인라인 스타일, 페이지 파일에 **흩어져 있어**
  전체 디자인 언어를 한눈에 볼 수 없다.
- 컴포넌트를 다시 만들거나 코드를 정리할 때, 참조할 **기준 문서가 없으면 색·간격·그림자 값이
  조금씩 어긋나며 정체성이 흐려진다.**
- 따라서 실제 소스에서 값을 **그대로 뽑아** 사람이 읽고 AI가 재현할 수 있는 스펙으로 남긴다.
  이 문서만 보면 화면을 픽셀 단위로 동일하게 복원할 수 있어야 한다.

## 2. 진실 공급원 — 반드시 아래 실제 파일을 읽고 추출할 것

값을 **상상하지 말고**, 아래 파일에 실제로 존재하는 값만 옮긴다. 각 항목의 출처 파일을 명시한다.

| 대상 | 파일 | 담긴 것 |
| --- | --- | --- |
| 디자인 토큰 | `app/globals.css` (`:root`) | 뉴트럴(웜 그레이 램프)·액센트(Notion 블루)·시맨틱 상태색, 타이포 스케일/굵기, radius, shadow, 레이아웃 변수(`--sidebar-w`, `--topbar-h`), 모션(`--ease-standard`, `--dur-*`), 시맨틱 별칭(`--text-*`, `--surface-*`, `--border-*`, `--accent`) |
| 페이지 레벨 클래스 | `app/globals.css` | `.mn-title-in`, `.mn-body-in`, `.mn-slash`, `.mn-nick`, `.mn-recent`, `.mn-eyebrow` 및 키프레임 `mn-toast-in` / `mn-fade` / `mn-pop` |
| DS 컴포넌트 | `components/ds/Button.tsx` | variant(`primary`/`secondary`/`ghost`/`danger`) · size(`sm`/`md`/`lg`) · hover/active/disabled 상태 · props |
| DS 컴포넌트 | `components/ds/Input.tsx` | size(`sm`/`md`/`lg`) · 상태 · props |
| DS 컴포넌트 | `components/ds/Avatar.tsx` | 크기·모양·기본(이니셜) 처리 · props |
| DS 컴포넌트 | `components/ds/SidebarItem.tsx` | 활성/hover 상태 · props |
| 합성 패턴 | `components/Sidebar.tsx`, `components/Toast.tsx`, `components/ConfirmDialog.tsx` | 사이드바 셸 · 토스트 · 확인 모달 구조 |
| 레이아웃 셸 | `app/layout.tsx`, `app/(workspace)/layout.tsx` | 루트/워크스페이스 2단 레이아웃, 사이드바 폭·본문 영역 |
| 화면 구성 | 로그인/마이/워크스페이스 홈/글 상세 페이지 파일 | 각 화면의 실제 조합 방식 |
| 타이포그래피 | `public/fonts/PretendardVariable.woff2`, `globals.css` `@font-face` | Pretendard Variable(가변 굵기 45–920) 단일 브랜드 서체 |
| 브랜드 마크 | `app/icon.svg` | 앱 아이콘(`N` 마크, `#37352f` 라운드 스퀘어) |
| 레퍼런스 시안 | `03-reference-design.png` | 원본 레이아웃·여백·카드형 UI의 의도 |

## 3. `DESIGN.md`가 담아야 할 구조

아래 순서와 섹션을 따르되, 각 섹션 끝에 **출처 파일 경로**를 명시한다.

1. **개요 (Overview)** — 이 디자인의 한 줄 성격("Notion을 닮은, 여백이 넉넉한 웜 뉴트럴 + 블루 액센트
   문서 UI")과 이 문서의 사용법(수정 시 코드와 함께 갱신).
2. **디자인 원칙 (Principles)** — 구현에서 드러나는 원칙 3~5개(예: 절제된 색, 넉넉한 여백,
   미묘한 그림자, 빠른 마이크로 인터랙션). 각 원칙을 실제 토큰/코드로 뒷받침.
3. **컬러 (Color)** — 원시 토큰(hex 포함 표)과 시맨틱 별칭을 분리해 표로. 각 색의 용도 한 줄.
4. **타이포그래피 (Typography)** — 서체(Pretendard Variable), 굵기 4단계, 폰트 스케일
   (`--fs-display` … `--fs-caption`)을 실제 px 값과 용도로 표기.
5. **간격·모서리·그림자·모션 (Spacing · Radius · Shadow · Motion)** — radius/shadow/duration/easing
   토큰과 레이아웃 치수(`--sidebar-w`, `--topbar-h`).
6. **컴포넌트 (Components)** — DS 컴포넌트별로 표기:
   - 목적 / props(타입) / variant·size 표 / 상태(hover·active·disabled·focus) / 사용 예시 코드.
7. **페이지 레벨 패턴 (Page Patterns)** — `.mn-*` 클래스와 그 쓰임(제목·본문 에디터, `/page`
   슬래시 입력, 최근 글 카드, eyebrow 라벨).
8. **레이아웃 & 화면 구성 (Layout)** — 2단 셸(사이드바 + 본문), 각 화면(로그인/홈/글 상세/마이)의
   조합. `03-reference-design.png`의 의도를 반영.
9. **에셋 인벤토리 (Assets)** — 폰트 파일 경로, 아이콘, 이미지 등 물리적 에셋 목록과 위치.
10. **유지 규칙 (Maintenance)** — "코드가 진실이다: 값 변경 시 이 문서를 함께 갱신한다", 새 색/
    컴포넌트는 기존 토큰을 재사용한다 등.

## 4. 작성 규칙 (반드시 지킬 것)

- **실측만 기록한다.** 코드에 없는 색·값·컴포넌트를 지어내지 않는다. 확인 못 한 항목은
  `(미확인)`으로 표시한다.
- **모든 값은 추적 가능해야 한다.** 각 섹션·표에 출처 파일(가능하면 토큰/변수명)을 남긴다.
- 색상은 표에 **hex 실값**과 시맨틱 별칭을 함께 적어 눈으로 매핑되게 한다.
- 컴포넌트는 실제 `props` 타입과 `variant`/`size` 목록을 코드에서 그대로 옮긴다.
- 문서 언어는 **한국어**, 기존 `02-prd.md`의 스타일(`##` 섹션, 표, `>` 인용 노트, `---` 구분선)을 따른다.
- `DESIGN.md`는 **프로젝트 루트**에 생성한다. 기존 파일을 덮어쓰지 말고 새로 만든다.

## 5. 완료 기준 (Acceptance)

- [ ] `globals.css`의 모든 `:root` 토큰이 컬러/타이포/간격·그림자·모션 섹션에 누락 없이 반영됨.
- [ ] `.mn-*` 페이지 클래스 6종이 "페이지 레벨 패턴"에 설명됨.
- [ ] DS 컴포넌트 4종(Button/Input/Avatar/SidebarItem)이 variant·size·상태·props와 함께 문서화됨.
- [ ] 폰트(Pretendard Variable)·아이콘·레퍼런스 시안 등 에셋이 인벤토리에 열거됨.
- [ ] 문서만 보고도 지금의 화면을 동일하게 재현할 수 있고, 각 값의 출처를 되짚을 수 있음.
