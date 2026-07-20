/** 자기소개 최대 길이 — 유니코드 코드 포인트 기준 (FR-006). */
export const INTRO_MAX_LENGTH = 500;

/**
 * Clamp `raw` to at most INTRO_MAX_LENGTH Unicode code points.
 *
 * Uses code points (not UTF-16 units) so a surrogate-pair emoji counts as 1
 * and is never split in half — the same counting unit as `countChars`.
 */
export function clampIntro(raw: string): string {
  return Array.from(raw).slice(0, INTRO_MAX_LENGTH).join("");
}

/**
 * Normalize an introduction for persistence: trim outer whitespace and map
 * an effectively-empty value to null ("unregistered", FR-007). Interior
 * whitespace and newlines are preserved.
 */
export function normalizeIntro(raw: string): string | null {
  const trimmed = raw.trim();
  return trimmed === "" ? null : trimmed;
}
