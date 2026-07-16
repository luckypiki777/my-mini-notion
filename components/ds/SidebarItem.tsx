"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

export interface SidebarItemProps {
  label: string;
  icon?: ReactNode;
  emoji?: string;
  selected?: boolean;
  depth?: number;
  trailing?: ReactNode;
  count?: number | null;
  onClick?: () => void;
  style?: CSSProperties;
}

export function SidebarItem({
  label,
  icon,
  emoji,
  selected = false,
  depth = 0,
  trailing,
  count = null,
  onClick,
  style = {},
}: SidebarItemProps) {
  const [hover, setHover] = useState(false);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        height: 28,
        paddingLeft: 8 + depth * 16,
        paddingRight: 6,
        borderRadius: "var(--radius-xs)",
        background: selected
          ? "var(--surface-selected)"
          : hover
            ? "var(--surface-hover)"
            : "transparent",
        color: selected ? "var(--text-selected)" : "var(--text-body)",
        cursor: "pointer",
        fontFamily: "var(--font-sans)",
        fontSize: "var(--fs-sm)",
        fontWeight: (selected
          ? "var(--fw-medium)"
          : "var(--fw-regular)") as unknown as number,
        userSelect: "none",
        ...style,
      }}
    >
      <span
        style={{
          display: "inline-flex",
          width: 18,
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {emoji ? <span style={{ fontSize: 15 }}>{emoji}</span> : icon ?? null}
      </span>
      <span
        style={{
          flex: 1,
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>
      {count != null && (
        <span
          style={{
            fontSize: "var(--fs-xs)",
            color: "var(--text-faint)",
            paddingRight: 2,
          }}
        >
          {count}
        </span>
      )}
      {trailing}
    </div>
  );
}
