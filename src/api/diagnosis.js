import { request } from "./client";
import { getProfileId } from "./session";

/**
 * 진단 (이수구분별 진척)
 *
 *   GET /api/v1/profiles/{profileId}/diagnosis
 *     - 카테고리 진척 목록에 6개 이수구분이 earned/required 로 온다.
 *       (저장·이수 데이터가 없으면 0/0 — 정상 빈 상태이지 실패 아님)
 *     - 이수구분 6종: MAJOR_BASIC(전공기초), MAJOR_REQUIRED(전공필수),
 *       MAJOR_ELECTIVE(전공선택), GE_REQUIRED(교양필수), GE_ELECTIVE(교양선택),
 *       GENERAL_ELECTIVE(자유선택)
 *
 *   ⚠ 응답 JSON의 정확한 키(배열명/earned·required 필드명)는 계약에 예시가 없어
 *     normalizeCategoryProgress 가 여러 후보 키를 방어적으로 시도한다. BE 확정 시 좁히면 됨.
 */

export const DIAGNOSIS_CATEGORY_LABELS = {
  MAJOR_BASIC: "전공기초",
  MAJOR_REQUIRED: "전공필수",
  MAJOR_ELECTIVE: "전공선택",
  GE_REQUIRED: "교양필수",
  GE_ELECTIVE: "교양선택",
  GENERAL_ELECTIVE: "자유선택",
};

const CATEGORY_ORDER = [
  "MAJOR_BASIC",
  "MAJOR_REQUIRED",
  "MAJOR_ELECTIVE",
  "GE_REQUIRED",
  "GE_ELECTIVE",
  "GENERAL_ELECTIVE",
];

/** 진단 조회. 로그인/프로필 전이면 null. */
export async function getDiagnosis() {
  const profileId = getProfileId();
  if (!profileId) return null;
  return request(`/api/v1/profiles/${profileId}/diagnosis`);
}

/**
 * 진단 응답 → 6개 이수구분 진척 배열(항상 6행, 전공기초 포함).
 * 응답이 없거나 특정 구분이 빠져도 0/0 으로 채워 렌더가 깨지지 않게 한다.
 */
export function normalizeCategoryProgress(res) {
  const raw =
    res?.categories ??
    res?.categoryProgress ??
    res?.progress ??
    res?.creditProgress ??
    [];

  const byCode = {};
  for (const item of Array.isArray(raw) ? raw : []) {
    const code = item?.category ?? item?.code ?? item?.type ?? item?.name;
    if (!code) continue;
    byCode[code] = {
      earned: Number(item?.earned ?? item?.current ?? item?.completed ?? 0) || 0,
      required: Number(item?.required ?? item?.target ?? item?.need ?? 0) || 0,
    };
  }

  return CATEGORY_ORDER.map((code) => ({
    code,
    label: DIAGNOSIS_CATEGORY_LABELS[code],
    earned: byCode[code]?.earned ?? 0,
    required: byCode[code]?.required ?? 0,
  }));
}
