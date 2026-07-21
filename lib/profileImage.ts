// 프로필 이미지 URL 규약: 공개 URL을 앞부분(스토리지 주소 ~ 버킷명, 환경변수
// NEXT_PUBLIC_PROFILE_IMAGE_BASE_URL)과 뒷부분(버킷 내 객체 경로, profile.image_path)
// 으로 나눠 보관하고, 표시할 때 둘을 이어 붙여 완성한다.

export const PROFILE_IMAGE_BUCKET = "profile-image";

/** 업로드 허용 이미지 MIME → 저장 확장자 */
const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export const PROFILE_IMAGE_ACCEPT = Object.keys(EXT_BY_TYPE).join(",");
export const PROFILE_IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5MB

/** 선택한 파일이 업로드 가능한지 검사 — 불가하면 사용자 안내 문구를 돌려준다. */
export function profileImageError(file: {
  type: string;
  size: number;
}): string | null {
  if (!EXT_BY_TYPE[file.type]) return "JPG·PNG·WebP·GIF 이미지만 올릴 수 있어요";
  if (file.size > PROFILE_IMAGE_MAX_BYTES)
    return "5MB 이하 이미지만 올릴 수 있어요";
  return null;
}

/** 버킷에 저장할 새 객체 경로 — uuid v4 파일명 + MIME에 맞는 확장자 */
export function newProfileImagePath(fileType: string): string {
  const ext = EXT_BY_TYPE[fileType];
  if (!ext) throw new Error(`지원하지 않는 이미지 형식: ${fileType}`);
  return `${crypto.randomUUID()}.${ext}`;
}

/** 앞부분(환경변수)과 뒷부분(image_path)을 합쳐 공개 URL을 만든다. 어느 쪽이든 없으면 undefined */
export function buildProfileImageUrl(
  imagePath: string | null | undefined,
  baseUrl: string | undefined = process.env.NEXT_PUBLIC_PROFILE_IMAGE_BASE_URL,
): string | undefined {
  if (!imagePath || !baseUrl) return undefined;
  return `${baseUrl.replace(/\/+$/, "")}/${imagePath.replace(/^\/+/, "")}`;
}
