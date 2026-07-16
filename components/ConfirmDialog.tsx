"use client";

import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Button } from "./ds/Button";

export function ConfirmDialog() {
  const { confirmId, confirmTitle, cancelDelete, deletePage } = useStore();
  const router = useRouter();
  const pathname = usePathname();

  if (!confirmId) return null;

  const onConfirm = () => {
    const id = confirmId;
    deletePage(id);
    // If we're viewing the doc being deleted, return to the workspace home.
    if (pathname === `/doc/${id}`) router.push("/");
  };

  return (
    <div
      onClick={cancelDelete}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,15,15,.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
        animation: "mn-fade 120ms ease",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 340,
          background: "var(--surface-card)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "var(--shadow-menu)",
          padding: 22,
          display: "flex",
          flexDirection: "column",
          gap: 8,
          animation: "mn-pop 150ms var(--ease-standard)",
        }}
      >
        <div
          style={{
            font: "700 17px var(--font-sans)",
            color: "var(--text-title)",
          }}
        >
          이 글을 삭제할까요?
        </div>
        <div
          style={{
            fontSize: 14,
            color: "var(--text-muted)",
            lineHeight: 1.5,
          }}
        >
          「{confirmTitle}」 글이 영구적으로 삭제됩니다. 이 동작은 되돌릴 수 없어요.
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 8,
            marginTop: 12,
          }}
        >
          <Button variant="secondary" onClick={cancelDelete}>
            취소
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            삭제
          </Button>
        </div>
      </div>
    </div>
  );
}
