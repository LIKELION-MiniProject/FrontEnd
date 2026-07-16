/**
 * 공통 API 클라이언트
 * - 백엔드 주소: 개발 중엔 vite 프록시(/api → localhost:8080)로 자동 전달되므로 BASE_URL은 비움.
 *   (다른 서버로 직접 붙일 땐 .env의 VITE_API_BASE_URL로 지정)
 * - 로그인 토큰(passport_token)이 있으면 Authorization 헤더를 자동으로 붙인다.
 * - 백엔드 공통 응답 봉투 {success, data, message} 를 벗겨 data만 반환한다.
 *     · success:false 이면 message로 ApiError를 던진다.
 */
import { getToken, clearSession } from "./session";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export class ApiError extends Error {
  constructor(status, message, body) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export async function request(path, { method = "GET", body, headers } = {}) {
  const token = getToken();

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  /* 401: 만료/무효 토큰 → 죽은 토큰 재사용 금지. 세션 정리 후 로그인으로.
     (프록시 경유라 401 status를 정상적으로 읽을 수 있음) */
  if (res.status === 401) {
    if (token) clearSession(); // 인증 요청이었는데 실패 → 저장된 토큰 폐기
    if (
      typeof window !== "undefined" &&
      !/\/login$|\/signup$/.test(window.location.pathname)
    ) {
      window.location.assign("/login");
    }
  }

  if (res.status === 204) return null;

  let json = null;
  try {
    json = await res.json();
  } catch {
    /* 본문 없음 */
  }

  if (!res.ok) {
    const message = json?.message || `API ${res.status}: ${path}`;
    throw new ApiError(res.status, message, json);
  }

  /* 공통 봉투 {success, data, message} 처리 */
  if (json && typeof json === "object" && "success" in json) {
    if (!json.success) {
      throw new ApiError(res.status, json.message || `요청 실패: ${path}`, json);
    }
    return json.data;
  }

  return json;
}
