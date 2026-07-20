"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Input } from "./ds/Input";
import { Button } from "./ds/Button";
import { SidebarItem } from "./ds/SidebarItem";
import { Avatar } from "./ds/Avatar";
import { ThemeToggle } from "./ThemeToggle";

export function Sidebar() {
  const { pages, nickname, createPage } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [userHover, setUserHover] = useState(false);

  const q = search.trim().toLowerCase();
  const filtered = pages.filter(
    (p) =>
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.content.toLowerCase().includes(q),
  );
  const noResults = q !== "" && filtered.length === 0;

  const openPage = (id: string) => router.push(`/doc/${id}`);
  const newPage = async () => {
    const id = await createPage("");
    if (id) router.push(`/doc/${id}`);
  };

  return (
    <aside
      style={{
        width: "var(--sidebar-w)",
        flex: "none",
        background: "var(--surface-panel)",
        borderRight: "1px solid var(--border-default)",
        display: "flex",
        flexDirection: "column",
        padding: "10px 8px",
        gap: 6,
      }}
    >
      {/* workspace header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "6px 8px",
          cursor: "pointer",
        }}
        onClick={() => router.push("/")}
      >
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: 5,
            background: "var(--nt-ink)",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            font: "700 12px var(--font-sans)",
          }}
        >
          N
        </div>
        <span style={{ font: "600 14px var(--font-sans)", color: "var(--text-body)" }}>
          내 워크스페이스
        </span>
      </div>

      {/* search */}
      <div style={{ padding: "0 4px" }}>
        <Input
          size="sm"
          placeholder="검색"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: "100%" }}
        />
      </div>

      {/* new page */}
      <div style={{ padding: "0 4px" }}>
        <Button variant="ghost" size="sm" fullWidth onClick={newPage}>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              width: "100%",
            }}
          >
            ＋ 새 페이지
          </span>
        </Button>
      </div>

      {/* eyebrow */}
      <div className="mn-eyebrow" style={{ padding: "8px 8px 2px" }}>
        내 글 · {pages.length}
      </div>

      {/* list */}
      <div
        style={{
          flex: 1,
          overflow: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 1,
        }}
      >
        {filtered.map((p) => (
          <SidebarItem
            key={p.id}
            label={p.title}
            emoji={p.icon}
            selected={pathname === `/doc/${p.id}`}
            onClick={() => openPage(p.id)}
          />
        ))}
        {noResults && (
          <div
            style={{
              padding: "12px 10px",
              fontSize: 13,
              color: "var(--text-faint)",
            }}
          >
            검색 결과가 없어요.
          </div>
        )}
      </div>

      {/* footer: theme toggle + user → my page */}
      <div style={{ borderTop: "1px solid var(--border-default)", paddingTop: 6 }}>
        <div style={{ padding: "0 4px", marginBottom: 2 }}>
          <ThemeToggle />
        </div>
        <div
          onClick={() => router.push("/my")}
          onMouseOver={() => setUserHover(true)}
          onMouseOut={() => setUserHover(false)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            padding: "7px 8px",
            borderRadius: "var(--radius-sm)",
            cursor: "pointer",
            background: userHover ? "var(--surface-hover)" : "transparent",
          }}
        >
          <Avatar name={nickname} size={24} />
          <span
            style={{
              fontSize: 13,
              color: "var(--text-body)",
              flex: 1,
              minWidth: 0,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {nickname}
          </span>
          <span
            style={{
              flex: "none",
              fontSize: 12,
              color: "var(--text-faint)",
              whiteSpace: "nowrap",
            }}
          >
            마이페이지
          </span>
        </div>
      </div>
    </aside>
  );
}
