"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

type Size = "sm" | "md" | "lg";

export interface InputProps {
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  size?: Size;
  disabled?: boolean;
  invalid?: boolean;
  leadingIcon?: ReactNode;
  type?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  style?: CSSProperties;
}

export function Input({
  value,
  defaultValue,
  placeholder,
  size = "md",
  disabled = false,
  invalid = false,
  leadingIcon = null,
  type = "text",
  onChange,
  style = {},
}: InputProps) {
  const [focus, setFocus] = useState(false);
  const height = size === "sm" ? 30 : size === "lg" ? 40 : 34;
  const fs = size === "sm" ? "var(--fs-xs)" : "var(--fs-sm)";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        height,
        padding: "0 10px",
        background: disabled ? "var(--surface-panel)" : "var(--surface-page)",
        border: `1px solid ${
          invalid
            ? "var(--nt-red)"
            : focus
              ? "var(--accent)"
              : "var(--border-strong)"
        }`,
        borderRadius: "var(--radius-sm)",
        boxShadow: focus ? "0 0 0 3px var(--focus-ring)" : "none",
        transition: "border-color var(--dur-fast), box-shadow var(--dur-fast)",
        opacity: disabled ? 0.6 : 1,
        ...style,
      }}
    >
      {leadingIcon}
      <input
        type={type}
        value={value}
        defaultValue={defaultValue}
        placeholder={placeholder}
        disabled={disabled}
        onChange={onChange}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{
          flex: 1,
          minWidth: 0,
          border: "none",
          outline: "none",
          background: "transparent",
          fontFamily: "var(--font-sans)",
          fontSize: fs,
          color: "var(--text-body)",
        }}
      />
    </div>
  );
}
