import { request } from "./client";
import { getProfileId } from "./session";

/**
 * 졸업 요건 (UserGraduationRequirement) — 백엔드 확정 계약
 *
 *   GET /api/v1/profiles/{profileId}/requirements
 *     ⚠ 구 GET /api/v1/requirements/{deptCode} 에는 핵심교양·전공기초 상세가 없음 → 반드시 이 경로.
 *     응답(data):
 *     {
 *       credits: {
 *         total, majorRequired, majorElective, majorBasic,   // ← majorBasic = 전공기초 요건학점
 *         liberalRequired, liberalElective, majorTotal, liberalTotal,
 *         teaching, generalElective, external,
 *         doubleMajor, minor, linkedMajor, convergenceMajor
 *       },
 *       requiredCourseType: string|null,
 *       coreLiberal: [ { areaNo, areaName, courseCount, credit, target } ],  // 항상 5개
 *       certification: {...},
 *       graduationExam: "NONE" | ...,
 *       draft: boolean,
 *       source: "default" | "user"     // default=저장값 없음(빈 상태·정상), user=저장된 값
 *     }
 *
 *   PUT /api/v1/profiles/{profileId}/requirements
 *     body = 위 응답에서 source 제외 + { draft }.
 *     draft=false(최종): credits 전체·coreLiberal 5영역·인증 5분야·졸업시험 전부 채워야 함(하나라도 비면 400).
 *     draft=true(임시): 검증 완화.
 *
 * 값이 0 / null / 빈 배열 / source=default 는 "미입력" 정상 상태이지 로드 실패가 아님.
 */

/* FE 폼 credits 키 → 백엔드 credits 키 (다른 것만; 나머지는 동일) */
export const CREDIT_KEY_TO_SERVER = {
  geRequired: "liberalRequired",
  geElective: "liberalElective",
  majorSum: "majorTotal",
  geSum: "liberalTotal",
  general: "generalElective",
  linked: "linkedMajor",
  convergence: "convergenceMajor",
};

/* 졸업시험/논문: FE 라벨 ↔ 백엔드 enum (NONE 외 값은 추정 · ⚠ BE 확정 필요) */
export const EXAM_LABEL_TO_CODE = {
  "졸업시험 통과 필요": "EXAM",
  "둘 중 하나": "EITHER",
  "논문 통과 필요": "THESIS",
  "해당 없음": "NONE",
};
export const EXAM_CODE_TO_LABEL = Object.fromEntries(
  Object.entries(EXAM_LABEL_TO_CODE).map(([label, code]) => [code, label])
);

/** 졸업 요건 조회. 로그인/프로필 전이면 null. */
export async function getRequirements() {
  const profileId = getProfileId();
  if (!profileId) return null;
  return request(`/api/v1/profiles/${profileId}/requirements`);
}

/** 졸업 요건 저장. draft=true(임시) / false(최종 제출). */
export async function saveRequirements(payload, { draft = false } = {}) {
  const profileId = getProfileId();
  return request(`/api/v1/profiles/${profileId}/requirements`, {
    method: "PUT",
    body: { ...payload, draft },
  });
}
