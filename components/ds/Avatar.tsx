"use client";

import type { CSSProperties } from "react";

/* Deterministic warm palette pick from a name/string. */
const avatarColors = [
  "#eb5757",
  "#cc782f",
  "#c29343",
  "#548164",
  "#487ca5",
  "#8a67ab",
  "#b35488",
  "#976d57",
];

function pick(seed: string): string {
  let h = 0;
  const str = String(seed);
  for (let i = 0; i < str.length; i++) h = ((h * 31 + str.charCodeAt(i)) >>> 0);
  return avatarColors[h % avatarColors.length];
}

export interface AvatarProps {
  name?: string;
  src?: string;
  size?: number;
  shape?: "circle" | "square";
  color?: string;
  style?: CSSProperties;
}

export function Avatar({
  name = "",
  src,
  size = 28,
  shape = "circle",
  color,
  style = {},
}: AvatarProps) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  const radius = shape === "square" ? "var(--radius-sm)" : "50%";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: radius,
        background: src ? "transparent" : color || pick(name),
        color: "#fff",
        fontFamily: "var(--font-sans)",
        fontSize: Math.round(size * 0.42),
        fontWeight: "var(--fw-semibold)" as unknown as number,
        overflow: "hidden",
        userSelect: "none",
        ...style,
      }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        initials || "?"
      )}
    </span>
  );
}
