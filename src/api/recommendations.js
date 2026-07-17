import { request } from "./client";
import { getProfileId } from "./session";

/**
 * AI 과목 추천 (호출 규약 — PM 확정)
 *   조회(화면 진입)  = GET  /api/v1/profiles/{id}/recommendations  → 캐시 즉시 반환(AI 미호출)
 *   재분석("AI 분석" 버튼) = POST 같은 경로 → 지문 동일하면 캐시, 유저 데이터 변동 시 Gemini 재분석(수 초)
 *
 * 응답(data):
 * {
 *   directions: [{ directionId, name, description, caution|null, thin, recommendations:[
 *     { courseCode, courseName, credit, category, reasons:[성향, 특성, 졸업기여] }
 *   ]}],
 *   defaultDirectionId, source: "live"|"fallback", generatedAt, persona{...}
 * }
 */
export async function getRecommendations() {
  const profileId = getProfileId();
  if (!profileId) return null;
  return request(`/api/v1/profiles/${profileId}/recommendations`); // GET (캐시)
}

export async function runRecommendations() {
  const profileId = getProfileId();
  if (!profileId) return null;
  return request(`/api/v1/profiles/${profileId}/recommendations`, {
    method: "POST",
  }); // 재분석 (수 초 소요 가능)
}
