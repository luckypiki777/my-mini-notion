interface CharCounterProps {
  /** Number of characters (Unicode code points) to display. */
  count: number;
}

/**
 * Presentational counter that renders the current character count as "N자".
 *
 * Styled as a subtle badge using existing design tokens only (Constitution II):
 * faint text, page surface, default border, extra-small shadow. Placement
 * (bottom-right, scroll-persistent) is owned by the doc page.
 */
export function CharCounter({ count }: CharCounterProps) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "3px 10px",
        fontSize: "var(--fs-caption)",
        lineHeight: 1.4,
        color: "var(--text-faint)",
        background: "var(--surface-page)",
        border: "1px solid var(--border-default)",
        borderRadius: "var(--radius-full)",
        boxShadow: "var(--shadow-xs)",
        whiteSpace: "nowrap",
        userSelect: "none",
      }}
    >
      {count}자
    </span>
  );
}
