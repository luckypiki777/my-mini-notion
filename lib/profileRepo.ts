import { supabase } from "./supabase";
import { newProfileImagePath, PROFILE_IMAGE_BUCKET } from "./profileImage";

// public.profile 접근 계층 (닉네임·자기소개·프로필 이미지). 기존 store.tsx의
// loadProfile/saveProfile 로직을 옮긴 것 — 스토어 테스트가 fake를 주입할 수 있는 DI 지점이다.

export interface ProfileUser {
  id: string;
  email?: string;
  user_metadata: Record<string, unknown>;
}

export interface ProfileData {
  name: string | null;
  introduction: string | null;
  /** 프로필 이미지 공개 URL의 뒷부분(버킷명 이후 객체 경로) — profile.image_path */
  imagePath: string | null;
}

export interface ProfileRepo {
  loadOrCreateProfile(user: ProfileUser): Promise<ProfileData>;
  saveProfile(
    userId: string,
    data: Pick<ProfileData, "name" | "introduction">,
  ): Promise<boolean>;
  /** 이미지를 uuid 파일명으로 버킷에 올리고 image_path를 갱신 — 새 경로를 돌려준다. */
  saveProfileImage(
    userId: string,
    file: File,
    previousPath: string | null,
  ): Promise<string>;
}

export const profileRepo: ProfileRepo = {
  async loadOrCreateProfile(user) {
    const { data, error } = await supabase
      .from("profile")
      .select("name, introduction, image_path")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (data)
      return {
        name: data.name ?? null,
        introduction: data.introduction ?? null,
        imagePath: data.image_path ?? null,
      };
    // DB 트리거가 프로필을 만들기 전에 가입한 계정 대비: 구글 표시 이름으로 생성
    const meta = user.user_metadata;
    const displayName =
      (typeof meta.full_name === "string" && meta.full_name) ||
      (typeof meta.name === "string" && meta.name) ||
      user.email?.split("@")[0] ||
      null;
    const { data: created, error: upsertError } = await supabase
      .from("profile")
      .upsert({ user_id: user.id, name: displayName }, { onConflict: "user_id" })
      .select("name, introduction, image_path")
      .single();
    if (upsertError) throw new Error(upsertError.message);
    return {
      name: created?.name ?? null,
      introduction: created?.introduction ?? null,
      imagePath: created?.image_path ?? null,
    };
  },

  async saveProfile(userId, { name, introduction }) {
    const { error } = await supabase
      .from("profile")
      .upsert({ user_id: userId, name, introduction }, { onConflict: "user_id" });
    return !error;
  },

  async saveProfileImage(userId, file, previousPath) {
    const path = newProfileImagePath(file.type);
    const { error: uploadError } = await supabase.storage
      .from(PROFILE_IMAGE_BUCKET)
      .upload(path, file, { contentType: file.type });
    if (uploadError) throw new Error(uploadError.message);
    const { error } = await supabase
      .from("profile")
      .upsert({ user_id: userId, image_path: path }, { onConflict: "user_id" });
    if (error) {
      // image_path 반영 실패 — 방금 올린 파일이 고아로 남지 않게 정리 (실패는 무시)
      void supabase.storage
        .from(PROFILE_IMAGE_BUCKET)
        .remove([path])
        .catch(() => {});
      throw new Error(error.message);
    }
    if (previousPath && previousPath !== path)
      void supabase.storage
        .from(PROFILE_IMAGE_BUCKET)
        .remove([previousPath])
        .catch(() => {});
    return path;
  },
};
