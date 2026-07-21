"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { buildProfileImageUrl } from "@/lib/profileImage";
import { Input } from "./ds/Input";
import { Button } from "./ds/Button";
import { SidebarItem } from "./ds/SidebarItem";
import { Avatar } from "./ds/Avatar";
import { ThemeToggle } from "./ThemeToggle";

const toggleButtonStyle = (hover: boolean): React.CSSProperties => ({
  width: 24,
  height: 24,
  flex: "none",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  border: "none",
  borderRadius: "var(--radius-sm)",
  background: hover ? "var(--surface-hover)" : "transparent",
  color: "var(--text-muted)",
  fontSize: 16,
  lineHeight: 1,
  cursor: "pointer",
  transition: "background var(--dur-fast) var(--ease-standard)",
});

export function Sidebar() {
  const {
    pages,
    nickname,
    imagePath,
    createPage,
    sidebarCollapsed,
    toggleSidebar,
  } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [userHover, setUserHover] = useState(false);
  const [toggleHover, setToggleHover] = useState(false);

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

  // 접힌 상태: 사이드바 전체를 숨기고 좌상단 펼치기 버튼만 남긴다.
  if (sidebarCollapsed) {
    return (
      <button
        aria-label="사이드바 펼치기"
        onClick={toggleSidebar}
        onMouseOver={() => setToggleHover(true)}
        onMouseOut={() => setToggleHover(false)}
        style={{
          ...toggleButtonStyle(toggleHover),
          position: "fixed",
          top: 10,
          left: 10,
          zIndex: 20,
        }}
      >
        »
      </button>
    );
  }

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
        <button
          aria-label="사이드바 접기"
          onClick={(e) => {
            e.stopPropagation(); // 헤더 클릭(홈 이동)과 분리
            setToggleHover(false);
            toggleSidebar();
          }}
          onMouseOver={() => setToggleHover(true)}
          onMouseOut={() => setToggleHover(false)}
          style={{ ...toggleButtonStyle(toggleHover), marginLeft: "auto" }}
        >
          «
        </button>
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
          <Avatar name={nickname} src={buildProfileImageUrl(imagePath)} size={24} />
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
