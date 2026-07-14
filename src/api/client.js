/**
 * 공통 API 클라이언트
 * - 백엔드 주소는 .env의 VITE_API_BASE_URL로 관리 (예: http://localhost:8080)
 * - 모든 도메인별 API 모듈(src/api/*.js)은 이 request()를 통해 호출한다.
 */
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
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      // TODO: 인증 도입 시 Authorization 헤더 추가
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let errorBody = null;
    try {
      errorBody = await res.json();
    } catch {
      /* body 없음 */
    }
    throw new ApiError(res.status, `API ${res.status}: ${path}`, errorBody);
  }

  if (res.status === 204) return null;
  return res.json();
}
