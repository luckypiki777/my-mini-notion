"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { countChars } from "@/lib/count";
import { clampIntro, INTRO_MAX_LENGTH } from "@/lib/intro";
import {
  buildProfileImageUrl,
  profileImageError,
  PROFILE_IMAGE_ACCEPT,
} from "@/lib/profileImage";
import { Button } from "@/components/ds/Button";
import { Avatar } from "@/components/ds/Avatar";

export default function MyPage() {
  const {
    hydrated,
    authed,
    email,
    nickname,
    setNickname,
    introduction,
    setIntroduction,
    saveProfile,
    imagePath,
    updateProfileImage,
    showToast,
    logout,
  } = useStore();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (hydrated && !authed) router.replace("/login");
  }, [hydrated, authed, router]);

  if (!hydrated || !authed) return null;

  const onSave = async () => {
    if (!nickname.trim()) {
      showToast("별명을 입력해 주세요");
      return;
    }
    setSaving(true);
    const ok = await saveProfile(nickname, introduction);
    setSaving(false);
    showToast(ok ? "프로필이 저장되었어요" : "저장에 실패했어요. 다시 시도해 주세요");
  };
  const changeAvatar = () => fileRef.current?.click();
  const onPickImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // 같은 파일을 다시 선택해도 change가 뜨도록 초기화
    if (!file) return;
    const problem = profileImageError(file);
    if (problem) {
      showToast(problem);
      return;
    }
    setUploading(true);
    const ok = await updateProfileImage(file);
    setUploading(false);
    showToast(
      ok
        ? "프로필 이미지가 변경되었어요"
        : "이미지 업로드에 실패했어요. 다시 시도해 주세요",
    );
  };
  const onLogout = () => {
    logout();
    router.replace("/login");
  };

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        background: "var(--surface-panel)",
        overflow: "auto",
      }}
    >
      <div style={{ padding: "14px 20px" }}>
        <Button variant="ghost" size="sm" onClick={() => router.push("/")}>
          ← 업무로 돌아가기
        </Button>
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "8px 20px 40px",
        }}
      >
        <div
          style={{
            width: 380,
            background: "var(--surface-card)",
            border: "1px solid var(--border-default)",
            borderRadius: "var(--radius-lg)",
            boxShadow: "var(--shadow-xs)",
            padding: 28,
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <div
            style={{
              font: "700 20px var(--font-sans)",
              letterSpacing: "-0.01em",
              color: "var(--text-title)",
            }}
          >
            마이 페이지
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Avatar
              name={nickname}
              src={buildProfileImageUrl(imagePath)}
              size={64}
            />
            <input
              ref={fileRef}
              type="file"
              accept={PROFILE_IMAGE_ACCEPT}
              aria-label="프로필 이미지 파일"
              onChange={(e) => void onPickImage(e)}
              style={{ display: "none" }}
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={uploading}
              onClick={changeAvatar}
            >
              {uploading ? "업로드 중…" : "📷 이미지 변경"}
            </Button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div className="mn-eyebrow">별명</div>
            <input
              className="mn-nick"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="별명을 입력하세요"
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div className="mn-eyebrow">자기소개</div>
            <textarea
              className="mn-intro"
              value={introduction}
              onChange={(e) => setIntroduction(clampIntro(e.target.value))}
              placeholder="자기소개를 입력하세요"
            />
            <div
              style={{
                alignSelf: "flex-end",
                color: "var(--text-faint)",
                fontSize: "var(--fs-caption)",
              }}
            >
              {countChars(introduction)}/{INTRO_MAX_LENGTH}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div className="mn-eyebrow">이메일</div>
            <div
              style={{
                padding: "9px 12px",
                border: "1px solid var(--border-default)",
                borderRadius: "var(--radius-sm)",
                background: "var(--surface-panel)",
                color: "var(--text-faint)",
                fontSize: 15,
              }}
            >
              {email ?? "이메일 정보 없음"}
            </div>
          </div>

          <Button
            variant="primary"
            fullWidth
            disabled={saving}
            onClick={() => void onSave()}
          >
            {saving ? "저장 중…" : "저장"}
          </Button>

          <div
            style={{
              borderTop: "1px solid var(--border-default)",
              paddingTop: 16,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <Button variant="ghost" onClick={onLogout}>
              로그아웃
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
