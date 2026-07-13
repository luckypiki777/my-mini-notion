# Phase 1 Data Model: Document Cover Image

**Feature**: 002-cover-image | **Date**: 2026-07-13

이 기능은 영구 데이터 스키마를 바꾸지 않는다. 커버는 컴포넌트 로컬의 **일시적(ephemeral) UI 상태**다.
`lib/types.ts`의 `Page`/`PersistedState`, `localStorage`(`mininotion.v2`)는 변경하지 않는다.

## Entity: Cover Image (ephemeral, component-local)

문서 상단 배너로 표시되는 장식용 이미지 리소스. 저장되지 않으며 리렌더·재시도로 갱신된다.

| Field | Type | 설명 |
|-------|------|------|
| `status` | `"loading" \| "loaded" \| "error"` | 현재 로드 상태. UI 렌더 분기의 근거. |
| `nonce` | `number` | 캐시버스팅 카운터. 조회마다 증가해 URL을 고유화(새 고양이·`onLoad` 재발화). |
| `src` | `string` (파생) | 요청 URL = `${endpoint}?n=${nonce}`. `endpoint` 기본값 `https://cataas.com/cat/cute`. |
| `refreshKey` | `string` (입력 prop) | 재조회 신호. `page.id`에서 파생. 변경(문서 전환) 시 새 로드 시작. 같은 문서 편집 중에는 불변 → 커버 고정. |

### Derived / Input (컴포넌트 계약)

- **입력 prop** `refreshKey`: 문서 페이지가 `page.id`로 전달. 이 값이 바뀌면(=다른 문서로 전환)
  `nonce`를 올리고 `status='loading'`으로 재조회한다. 같은 문서 편집 중에는 바뀌지 않아 커버가 고정된다.
- **입력 prop(선택)** `endpoint` (기본 cataas 큐트 엔드포인트), `timeoutMs`(기본 `5000`) — 테스트 주입용.
- **파생** `src`: `endpoint` + `?n=nonce`. 상태에 별도 저장하지 않고 렌더 시 계산.

## State Transitions

```text
              mount / refreshKey 변경 / "다시 시도" 클릭
                         │  (nonce += 1)
                         ▼
                    ┌──────────┐
        onLoad ─────│ loading  │───── onError ──────┐
          │         └────┬─────┘                    │
          │              │ 5s 경과(timeout)          │
          ▼              ▼                           ▼
     ┌──────────┐   ┌──────────┐                ┌──────────┐
     │  loaded  │   │  error   │◀───────────────│  error   │
     └────┬─────┘   └────┬─────┘                └──────────┘
          │              │ "다시 시도" 클릭(nonce += 1)
          │              ▼
          │           loading (재요청)
          │
          └── refreshKey 변경(문서 전환) ── loading (재조회)
```

- **loading 진입 시**: 5초 타이머 시작. 표시물 = `.mn-skeleton` 블록(스피너 아님).
- **loaded**: `<img>` 표시(영역 채움, 넘침 잘림). 타이머 해제.
- **error**: `onError` 또는 5초 타임아웃. 중립 배경 + "다시 시도" 버튼. 타이머 해제.
- **어느 상태든** 컨테이너 높이는 `--cover-h`로 고정(레이아웃 시프트 0).
- **언마운트**: 진행 중 타이머 해제(누수·act 경고 방지).

## Validation Rules (요구사항 → 상태 반영)

| 규칙 | 근거 |
|------|------|
| loading에서는 스피너를 렌더하지 않는다(스켈레톤만). | FR-003 |
| loaded 전환 시 컨테이너 높이 불변 → 아래 요소 위치 이동 0. | FR-004, SC-002 |
| 이미지는 영역을 채우고 비율 무관하게 커버 높이 고정. | FR-005 |
| `refreshKey`(=page.id) 변경 시에만 재조회 — 문서당 1회 고정, 전환 시 새 이미지. | FR-006 |
| 5초 내 미도착 또는 onError → error(중립 배경 + 재시도). 깨진 이미지 아이콘·무한 로딩 없음. | FR-007 |
| "다시 시도"는 nonce 증가 후 재요청, 로딩 중 스켈레톤 재표시. | FR-008 |
| `<img alt="">` (장식용, 스크린리더 건너뜀). | FR-009 |

## Persistence

- 없음. 커버 상태는 페이지 언마운트 시 소멸한다. `Page`/`PersistedState` 스키마·`localStorage` 무변경.
- 이는 Assumptions("문서별 영구 저장·고정하지 않음")와 일치.
