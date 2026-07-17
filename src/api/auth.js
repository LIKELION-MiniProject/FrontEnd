import { request } from "./client";
import { setToken, saveSession, clearSession } from "./session";

/**
 * 인증 API
 *   POST /api/v1/auth/signup → { email, password, nickname } (가입)
 *   POST /api/v1/auth/login  → { accessToken, tokenType, userId, nickname }
 *   GET  /api/v1/auth/me     → { userId, email, nickname, profileId }
 * (응답 봉투 {success,data,message}는 client.request가 벗겨서 data만 준다)
 */

/** 회원가입 (계정 생성) — 성공 후 login으로 토큰 발급 */
export async function signup({ email, password, nickname }) {
  return request("/api/v1/auth/signup", {
    method: "POST",
    body: { email, password, nickname },
  });
}

/** 로그인: 토큰 저장 + 세션(id/userId) 저장 */
export async function login(email, password) {
  const data = await request("/api/v1/auth/login", {
    method: "POST",
    body: { email, password },
  });
  setToken(data.accessToken);
  saveSession({
    id: data.nickname ?? email,
    userId: data.userId,
    profileId: null, // /me 로 확인 전까지 미상
  });
  return data;
}

/** 내 정보: profileId 확보(없으면 프로필 미생성 상태) */
export async function fetchMe() {
  const data = await request("/api/v1/auth/me");
  saveSession({
    id: data.nickname, // undefined면 saveSession이 무시
    userId: data.userId,
    profileId: data.profileId ?? null,
  });
  return data;
}

export function logout() {
  clearSession();
}
