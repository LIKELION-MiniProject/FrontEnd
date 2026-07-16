import { request } from "./client";
import { getProfileId } from "./session";

/**
 * 대시보드 조회
 *   GET /api/v1/profiles/{profileId}/dashboard
 * 응답(data)에는 홈·성적·진단 화면이 쓰는 값이 모두 들어있다:
 *   overallProgress, categories[], gpa, semesterGpa, gpaTrend[], courses[], persona{...} 등
 * (봉투 {success,data,message}는 client.request가 벗겨준다)
 *
 * 로그인/프로필 전(profileId 없음)이면 null을 반환해 화면이 안 깨지게 한다.
 */
export async function getDashboard() {
  const profileId = getProfileId();
  if (!profileId) return null;
  return request(`/api/v1/profiles/${profileId}/dashboard`);
}
