import { request } from "./client";
import { getProfileId, saveSession } from "./session";

/**
 * 프로필
 *   POST  /api/v1/profiles          → 프로필 생성(온보딩). { deptCode, studentId, admissionYear, name }
 *   GET   /api/v1/profiles/{id}
 *   PATCH /api/v1/profiles/{id}   ⚠ 부분수정 아님 — 전체 필드를 다 보내야 함(일부만 보내면 나머지 null)
 *
 * 응답/요청 필드:
 *   { id, userId, deptCode, studentId, admissionYear, name, grade, currentSemester,
 *     enrollmentStatus(한글), expectedGraduationYear, doubleMajorType(한글), additionalMajor, advisorProfessor }
 */

/** 프로필 생성 — 회원가입 직후 온보딩에서 호출. 성공하면 발급된 id를 세션(profileId)에 저장한다. */
export async function createProfile({ deptCode, studentId, admissionYear, name }) {
  const data = await request(`/api/v1/profiles`, {
    method: "POST",
    body: { deptCode, studentId, admissionYear, name },
  });
  if (data?.id) saveSession({ profileId: data.id });
  return data;
}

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
