import { request } from "./client";
import { getProfileId } from "./session";

/**
 * 수강 내역 (전체 학기)
 *   GET /api/v1/profiles/{id}/courses  → 필터 없이 전체 과목 반환
 *     [{ id, name, credit, category(영문코드), grade, year, semester, retake }]
 *
 * 수정/삭제 (백엔드 준비 완료 · 추후 연동):
 *   PUT    /api/v1/profiles/{id}/courses/{courseId}  → 전체 필드 전송(부분수정 아님)
 *   DELETE /api/v1/profiles/{id}/courses/{courseId}
 *   ⚠ grade 는 "A" 형태로 보낸다("A0" 보내면 400).
 */
export async function getCourses() {
  /* ===== TEMP(테스트용) — 검증 후 제거 ===== */
  if (typeof localStorage !== "undefined" && localStorage.getItem("gi_test")) {
    return [
      { id: 1, name: "데이터분석기초", credit: 3, category: "MAJOR_REQUIRED", grade: "A", year: 2026, semester: 1, retake: false },
      { id: 2, name: "이산수학", credit: 3, category: "MAJOR_REQUIRED", grade: "A", year: 2026, semester: 1, retake: false },
      { id: 3, name: "객체지향프로그래밍", credit: 3, category: "MAJOR_ELECTIVE", grade: "A", year: 2026, semester: 1, retake: false },
      { id: 4, name: "글로벌커뮤니케이션1", credit: 2, category: "GE_REQUIRED", grade: "B+", year: 2026, semester: 1, retake: false },
      { id: 5, name: "세계시민교육과인권", credit: 3, category: "GE_ELECTIVE", grade: "A", year: 2026, semester: 1, retake: false },
    ];
  }
  /* ===== /TEMP ===== */
  const profileId = getProfileId();
  if (!profileId) return [];
  const data = await request(`/api/v1/profiles/${profileId}/courses`);
  return Array.isArray(data) ? data : [];
}

/* payload: { name, credit(0.5단위), category, grade, year, semester, retake } */

/** 새 과목 추가 (POST) */
export async function createCourse(payload) {
  const profileId = getProfileId();
  return request(`/api/v1/profiles/${profileId}/courses`, {
    method: "POST",
    body: payload,
  });
}

/** 개별 과목 수정 (PUT · 전체 필드) — 일부만 보내면 나머지가 null 로 덮이므로 항상 전체 전송 */
export async function updateCourse(courseId, payload) {
  const profileId = getProfileId();
  return request(`/api/v1/profiles/${profileId}/courses/${courseId}`, {
    method: "PUT",
    body: payload,
  });
}

/** 개별 과목 삭제 (DELETE) — 사용자가 명시적으로 지운 것만 */
export async function deleteCourse(courseId) {
  const profileId = getProfileId();
  return request(`/api/v1/profiles/${profileId}/courses/${courseId}`, {
    method: "DELETE",
  });
}
