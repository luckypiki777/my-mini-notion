import { supabase } from "./supabase";

// public.profile 접근 계층 (닉네임·자기소개). 기존 store.tsx의 loadProfile/saveProfile
// 로직을 옮긴 것 — 스토어 테스트가 fake를 주입할 수 있는 DI 지점이다.

export interface ProfileUser {
  id: string;
  email?: string;
  user_metadata: Record<string, unknown>;
}

export interface ProfileData {
  name: string | null;
  introduction: string | null;
}

export interface ProfileRepo {
  loadOrCreateProfile(user: ProfileUser): Promise<ProfileData>;
  saveProfile(userId: string, data: ProfileData): Promise<boolean>;
}

export const profileRepo: ProfileRepo = {
  async loadOrCreateProfile(user) {
    const { data, error } = await supabase
      .from("profile")
      .select("name, introduction")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (data)
      return {
        name: data.name ?? null,
        introduction: data.introduction ?? null,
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
      .select("name, introduction")
      .single();
    if (upsertError) throw new Error(upsertError.message);
    return {
      name: created?.name ?? null,
      introduction: created?.introduction ?? null,
    };
  },

  async saveProfile(userId, { name, introduction }) {
    const { error } = await supabase
      .from("profile")
      .upsert({ user_id: userId, name, introduction }, { onConflict: "user_id" });
    return !error;
  },
};
