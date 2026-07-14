/**
 * 졸업 진행 현황 공용 집계 유틸
 * - 성적 페이지(Grade.jsx)와 동일한 기준으로 계산한다. (수정 시 양쪽 함께 확인)
 * - 입력: passport_semesters, passport_requirements (localStorage 스키마)
 * - 백엔드 연동 후에는 서버가 이 계산을 담당할 예정이므로,
 *   이 유틸은 mock 단계에서만 사용된다. (api/home.js 참고)
 */

import { CORE_AREAS_REQUIRED } from "../constants/courses";

export const MAJOR_CATEGORIES = ["전공기초", "전공필수", "전공선택"];
export const GE_CATEGORIES = ["교양필수", "교양선택"];

export function loadLocal(key, fallback = null) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved !== null && saved !== undefined) return saved;
  } catch {
    /* 무시 */
  }
  return fallback;
}

/**
 * @returns {{
 *   percent: number,
 *   items: Array<{key, label, earned, required, unit, variant, text?}>,
 *   remainingGoals: string[],
 *   hasData: boolean
 * }}
 */
export function buildGraduationProgress(semesters, requirements) {
  const hasData =
    Array.isArray(semesters) &&
    semesters.some((s) => s.courses?.length > 0) &&
    requirements !== null &&
    typeof requirements === "object";

  /* F/NP 제외한 취득 과목 */
  const earned = (Array.isArray(semesters) ? semesters : [])
    .flatMap((s) => s.courses ?? [])
    .filter((c) => c.name?.trim() !== "" && c.grade !== "F" && c.grade !== "NP");

  const creditBy = (cats) =>
    earned
      .filter((c) => cats.includes(c.category))
      .reduce((sum, c) => sum + Number(c.credit), 0);
  const countBy = (cats) => earned.filter((c) => cats.includes(c.category)).length;

  const totalEarned = earned.reduce((sum, c) => sum + Number(c.credit), 0);
  const credits = requirements?.credits ?? {};

  /* 핵심교양: 서로 다른 영역 수(중복 영역 1회만) / 요건 4개 영역 */
  const coreAreasTaken = new Set(
    earned
      .filter((c) => c.category === "핵심교양" && c.area)
      .map((c) => c.area)
  ).size;

  /* TODO: 인증제 선택지 확정 전까지 비대상("")은 충족 처리 (Grade.jsx와 동일) */
  const certEntries = Object.values(requirements?.certifications ?? {});
  const certDone = certEntries.filter((v) => v === "" || v).length;

  const examThesis = requirements?.examThesis ?? null;
  const examDone = examThesis === "해당 없음";

  const defs = [
    {
      key: "totalCredits",
      label: "총 이수학점",
      earned: totalEarned,
      required: Number(credits.total || 0) || null,
      unit: "학점",
    },
    {
      key: "major",
      label: "전공",
      earned: creditBy(MAJOR_CATEGORIES),
      required: Number(credits.majorSum || 0) || null,
      unit: "학점",
    },
    {
      key: "liberal",
      label: "교양",
      earned: creditBy(GE_CATEGORIES),
      required: Number(credits.geSum || 0) || null,
      unit: "학점",
    },
    {
      key: "coreLiberal",
      label: "핵심 교양",
      earned: coreAreasTaken,
      required: CORE_AREAS_REQUIRED, // 서로 다른 4개 영역
      unit: "영역",
      completeVariant: "complete", // 달성 시 민트 스탬프
    },
    {
      key: "requiredCourses",
      label: "필수 과목",
      earned: countBy(["교양필수", "전공필수"]),
      required: Number(requirements?.requiredCourseCount || 0) || null,
      unit: "건",
    },
    {
      key: "certification",
      label: "졸업 인증",
      earned: certDone,
      required: certEntries.length || null,
      unit: "항목",
      completeVariant: "gold", // 달성 시 골드 스탬프
    },
    {
      key: "thesis",
      label: "졸업 시험 / 논문",
      earned: null,
      required: null,
      unit: null,
      text: examDone ? "해당 없음" : null,
      lockedUntilDone: true,
      done: examDone,
    },
  ];

  const items = defs.map((d) => {
    const ratio =
      d.required > 0 && d.earned !== null ? Math.min(1, d.earned / d.required) : null;
    const done = d.done ?? (ratio !== null && ratio >= 1);

    let variant = "default";
    if (d.lockedUntilDone && !done) variant = "locked";
    else if (done) variant = d.completeVariant ?? "complete";

    return {
      key: d.key,
      label: d.label,
      earned: d.earned,
      required: d.required,
      unit: d.unit,
      variant,
      text: d.text ?? null,
      ratio,
    };
  });

  /* 전체 이수율: 목표가 있는 항목들의 달성률 평균 (Grade.jsx와 동일) */
  const ratios = items.map((i) => i.ratio).filter((r) => r !== null);
  const percent =
    hasData && ratios.length > 0
      ? Math.round((ratios.reduce((a, b) => a + b, 0) / ratios.length) * 100)
      : 0;

  /* 남은 목표 (목표치가 있는 항목만) */
  const remainingGoals = [];
  if (hasData) {
    const push = (label, remain, unit) => {
      if (remain > 0) remainingGoals.push(`${label} ${remain}${unit} 추가 이수`);
    };
    push("총 이수학점", (Number(credits.total) || 0) - totalEarned, "학점");
    push("전공", (Number(credits.majorSum) || 0) - creditBy(MAJOR_CATEGORIES), "학점");
    push("교양", (Number(credits.geSum) || 0) - creditBy(GE_CATEGORIES), "학점");
    push(
      "필수과목",
      (Number(requirements?.requiredCourseCount) || 0) - countBy(["교양필수", "전공필수"]),
      "건"
    );
    push("핵심교양", CORE_AREAS_REQUIRED - coreAreasTaken, "영역");
    if (certEntries.length - certDone > 0) {
      remainingGoals.push(`졸업인증 ${certEntries.length - certDone}항목 완료 필요`);
    }
  }

  return { percent, items, remainingGoals, hasData };
}
