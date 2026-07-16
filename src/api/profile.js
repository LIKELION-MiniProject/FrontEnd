import { request } from "./client";
import { getProfileId } from "./session";

/**
 * 프로필
 *   GET   /api/v1/profiles/{id}
 *   PATCH /api/v1/profiles/{id}   ⚠ 부분수정 아님 — 전체 필드를 다 보내야 함(일부만 보내면 나머지 null)
 *
 * 응답/요청 필드:
 *   { id, userId, deptCode, studentId, admissionYear, name, grade, currentSemester,
 *     enrollmentStatus(한글), expectedGraduationYear, doubleMajorType(한글), additionalMajor, advisorProfessor }
 */
export async function getProfile() {
  const id = getProfileId();
  if (!id) return null;
  return request(`/api/v1/profiles/${id}`);
}

export async function updateProfile(payload) {
  const id = getProfileId();
  if (!id) throw new Error("프로필이 없습니다.");
  return request(`/api/v1/profiles/${id}`, { method: "PATCH", body: payload });
}
