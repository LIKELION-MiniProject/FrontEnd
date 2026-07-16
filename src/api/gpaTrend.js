import { request } from "./client";
import { getProfileId } from "./session";

/**
 * GPA 추이 / 영역별 GPA 조회
 *   GET /api/v1/profiles/{id}/gpa-trend
 * 응답(data):
 * {
 *   semesters: [{ year, semester, gpa, earnedCredit, predicted }],
 *   cumulativeGpa,
 *   categoryGpa: [{ key, label, gpa|null }]   // 전공/기초/교양/기타 (null = 해당 과목 없음 → "-")
 * }
 */
export async function getGpaTrend() {
  const profileId = getProfileId();
  if (!profileId) return null;
  return request(`/api/v1/profiles/${profileId}/gpa-trend`);
}
