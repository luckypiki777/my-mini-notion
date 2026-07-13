/** Relative time string in Korean — ported from the prototype's relTime(). */
export function relTime(ts: number): string {
  const d = Date.now() - ts;
  const m = Math.floor(d / 60000);
  if (m < 1) return "방금";
  if (m < 60) return m + "분 전";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "시간 전";
  const days = Math.floor(h / 24);
  if (days < 7) return days + "일 전";
  return new Date(ts).toLocaleDateString("ko-KR");
}
