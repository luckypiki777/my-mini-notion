# 미니 노션 (Mini Notion)

개인 업무 관리를 위한 가벼운 노션형 웹 서비스. Claude Design 프로토타입
(`미니 노션 프로토타입.dc.html`)을 **Next.js (App Router + TypeScript)** 로 옮겨,
로그인 · 워크스페이스 · 글 상세 · 마이 페이지를 **하나의 서비스로 결합**했습니다.

## 실행

```bash
npm install
npm run dev      # http://localhost:3000
```

프로덕션 빌드:

```bash
npm run build && npm start
```

## 페이지 구성 (하나의 서비스로 결합)

모든 페이지가 하나의 클라이언트 스토어(`lib/store.tsx`, `localStorage` 키 `mininotion.v2`)를
공유합니다. 로그인 여부에 따라 라우트 가드가 동작합니다.

| 경로 | 화면 | 설명 |
| --- | --- | --- |
| `/login` | 로그인 | "구글로 계속하기" (데모 · 클릭 시 로그인) |
| `/` | 워크스페이스 홈 | 인사말 · `/page` 슬래시 입력 · 최근 글 그리드 |
| `/doc/[id]` | 글 상세 | 제목/내용 편집(자동 저장) · 삭제 |
| `/my` | 마이 페이지 | 별명 변경 · 프로필 이미지(데모) · 로그아웃 |

- 좌측 사이드바(글 목록·검색·새 페이지·프로필)는 워크스페이스 라우트에서 공유됩니다.
- 글 생성: 입력창에 `/page` 또는 `/page 제목` 입력 후 Enter → 새 글 생성 & 상세 이동.
- 삭제: 상세 화면 우측 상단 `🗑 삭제` → 확인 모달 → 삭제. 토스트로 결과 안내.

## 기술 스택

- **Next.js 15** (App Router), **React 19**, **TypeScript**
- 상태/영속화: React Context + `localStorage` (백엔드 없이 개인용으로 즉시 동작)
- 스타일: Claude Design "Mini Notion" 디자인 토큰(색상·타이포·레이아웃)을 그대로 이식
- 폰트: Pretendard Variable (`public/fonts/`)

## 디렉터리

```
app/
  layout.tsx              # 루트 레이아웃 · 스토어 · 토스트 · 삭제 모달
  globals.css             # 디자인 토큰 + 페이지 레벨 스타일
  login/page.tsx          # 로그인
  my/page.tsx             # 마이 페이지
  (workspace)/
    layout.tsx            # 인증 가드 + 사이드바 셸
    page.tsx             # 워크스페이스 홈
    doc/[id]/page.tsx     # 글 상세/편집
components/
  ds/                     # 디자인 시스템 컴포넌트 (Button, Avatar, Input, SidebarItem)
  Sidebar.tsx, Toast.tsx, ConfirmDialog.tsx
lib/
  store.tsx, types.ts, time.ts
```

> 데모 버전입니다. 구글 로그인·프로필 이미지 업로드는 실제 백엔드 없이 목업으로 동작하며,
> 모든 데이터는 브라우저 `localStorage`에 저장됩니다.
