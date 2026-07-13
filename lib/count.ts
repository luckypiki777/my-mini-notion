/**
 * Count the number of Unicode code points in `text`.
 *
 * Uses the string iterator (`Array.from`), which walks code points — so a
 * non-BMP emoji (surrogate pair) counts as 1, while a ZWJ-joined emoji counts
 * as its component code points. This is the counting unit required by the
 * character-counter feature (FR-010): NOT `text.length` (UTF-16 units) and
 * NOT grapheme segmentation.
 */
export function countChars(text: string): number {
  return Array.from(text).length;
}
