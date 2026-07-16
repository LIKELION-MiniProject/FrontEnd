/**
 * 로그인 세션 저장 (localStorage)
 *
 * - passport_token : accessToken (JWT 문자열) — API 요청 시 Authorization 헤더에 사용
 * - passport_user  : { id, userId, profileId }
 *     · id        = 화면 표시용 이름(nickname) — 마이/홈에서 사용
 *     · userId    = 백엔드 사용자 PK
 *     · profileId = 프로필 PK (대시보드 등 /profiles/{profileId}/... 호출에 필요, 없으면 null)
 */
const TOKEN_KEY = "passport_token";
const USER_KEY = "passport_user";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || null;
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
}

export function getSession() {
  try {
    const s = JSON.parse(localStorage.getItem(USER_KEY));
    return s && typeof s === "object" ? s : null;
  } catch {
    return null;
  }
}

export function getProfileId() {
  return getSession()?.profileId ?? null;
}

/** 기존 세션에 일부 필드만 병합 저장 (undefined 값은 덮어쓰지 않음) */
export function saveSession(partial) {
  const current = getSession() || {};
  const next = { ...current };
  for (const [k, v] of Object.entries(partial)) {
    if (v !== undefined) next[k] = v;
  }
  localStorage.setItem(USER_KEY, JSON.stringify(next));
  return next;
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
