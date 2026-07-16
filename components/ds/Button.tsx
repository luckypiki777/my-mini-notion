"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const sizes: Record<Size, { height: number; padding: string; font: string }> = {
  sm: { height: 26, padding: "0 8px", font: "var(--fs-xs)" },
  md: { height: 32, padding: "0 12px", font: "var(--fs-sm)" },
  lg: { height: 38, padding: "0 16px", font: "var(--fs-body)" },
};

const variants: Record<Variant, CSSProperties> = {
  primary: {
    background: "var(--accent)",
    color: "var(--text-on-accent)",
    border: "1px solid transparent",
    fontWeight: "var(--fw-medium)" as unknown as number,
  },
  secondary: {
    background: "var(--surface-page)",
    color: "var(--text-body)",
    border: "1px solid var(--border-strong)",
    fontWeight: "var(--fw-medium)" as unknown as number,
    boxShadow: "var(--shadow-xs)",
  },
  ghost: {
    background: "transparent",
    color: "var(--text-body)",
    border: "1px solid transparent",
    fontWeight: "var(--fw-regular)" as unknown as number,
  },
  danger: {
    background: "var(--nt-red)",
    color: "#fff",
    border: "1px solid transparent",
    fontWeight: "var(--fw-medium)" as unknown as number,
  },
};

const hoverBg: Record<Variant, string> = {
  primary: "var(--accent-hover)",
  secondary: "var(--surface-hover)",
  ghost: "var(--surface-hover)",
  danger: "#d84a4a",
};

export interface ButtonProps {
  children?: ReactNode;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  fullWidth?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  onClick?: () => void;
  style?: CSSProperties;
  title?: string;
  "aria-pressed"?: boolean;
  "aria-label"?: string;
}

export function Button({
  children,
  variant = "secondary",
  size = "md",
  disabled = false,
  fullWidth = false,
  leadingIcon = null,
  trailingIcon = null,
  onClick,
  style = {},
  title,
  "aria-pressed": ariaPressed,
  "aria-label": ariaLabel,
}: ButtonProps) {
  const s = sizes[size] || sizes.md;
  const v = variants[variant] || variants.secondary;
  const [hover, setHover] = useState(false);
  const [active, setActive] = useState(false);

  return (
    <button
      type="button"
      title={title}
      aria-pressed={ariaPressed}
      aria-label={ariaLabel}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        setActive(false);
      }}
      onMouseDown={() => setActive(true)}
      onMouseUp={() => setActive(false)}
      disabled={disabled}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        height: s.height,
        padding: s.padding,
        width: fullWidth ? "100%" : "auto",
        fontFamily: "var(--font-sans)",
        fontSize: s.font,
        lineHeight: 1,
        borderRadius: "var(--radius-sm)",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.45 : 1,
        transition:
          "background var(--dur-fast) var(--ease-standard), transform var(--dur-fast) var(--ease-standard)",
        transform: active && !disabled ? "scale(0.98)" : "scale(1)",
        whiteSpace: "nowrap",
        ...v,
        ...(hover && !disabled ? { background: hoverBg[variant] } : {}),
        ...style,
      }}
    >
      {leadingIcon}
      {children}
      {trailingIcon}
    </button>
  );
}
