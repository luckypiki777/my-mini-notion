export interface Page {
  id: string;
  icon: string; // DB에 컬럼 없음 — 항상 고정 기본값 "📄"
  title: string;
  content: string;
  updatedAt: number; // page.created_at(생성 시각) — 테이블에 수정 시각 컬럼 없음
}

// public.page 테이블의 행 그대로. 테이블 구조는 변경 금지(스펙 FR-007).
export interface PageRow {
  id: string;
  created_at: string;
  title: string | null;
  content: string | null;
  user_id: string;
}
