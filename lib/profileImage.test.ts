import { describe, it, expect } from "vitest";
import {
  buildProfileImageUrl,
  newProfileImagePath,
  profileImageError,
  PROFILE_IMAGE_MAX_BYTES,
} from "./profileImage";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("newProfileImagePath", () => {
  it("uuid v4 파일명에 MIME에 맞는 확장자를 붙인다", () => {
    const path = newProfileImagePath("image/png");
    const [name, ext] = path.split(".");
    expect(name).toMatch(UUID_V4);
    expect(ext).toBe("png");
  });

  it("호출마다 다른 파일명을 만든다", () => {
    expect(newProfileImagePath("image/webp")).not.toBe(
      newProfileImagePath("image/webp"),
    );
  });

  it("jpeg는 jpg 확장자로 저장한다", () => {
    expect(newProfileImagePath("image/jpeg")).toMatch(/\.jpg$/);
  });

  it("지원하지 않는 타입이면 던진다", () => {
    expect(() => newProfileImagePath("application/pdf")).toThrow();
  });
});

describe("buildProfileImageUrl", () => {
  // 합성 규칙만 검증하므로 base는 가짜 값이면 충분하다
  const base =
    process.env.TEST_PROFILE_IMAGE_BASE_URL ??
    "https://img-base.test/profile-image";

  it("앞부분(base)과 뒷부분(image_path)을 /로 잇는다", () => {
    expect(buildProfileImageUrl("abc.png", base)).toBe(`${base}/abc.png`);
  });

  it("경계의 중복 슬래시를 정리한다", () => {
    expect(buildProfileImageUrl("/abc.png", `${base}/`)).toBe(`${base}/abc.png`);
  });

  it("image_path나 base 어느 쪽이든 없으면 undefined", () => {
    expect(buildProfileImageUrl(null, base)).toBeUndefined();
    expect(buildProfileImageUrl("abc.png", undefined)).toBeUndefined();
  });
});

describe("profileImageError", () => {
  it("지원 타입·허용 크기는 통과한다", () => {
    expect(profileImageError({ type: "image/png", size: 1024 })).toBeNull();
  });

  it("이미지가 아니면 안내 문구를 돌려준다", () => {
    expect(profileImageError({ type: "text/plain", size: 10 })).toMatch(
      /이미지만/,
    );
  });

  it("최대 크기를 넘으면 안내 문구를 돌려준다", () => {
    expect(
      profileImageError({ type: "image/png", size: PROFILE_IMAGE_MAX_BYTES + 1 }),
    ).toMatch(/5MB/);
  });
});
