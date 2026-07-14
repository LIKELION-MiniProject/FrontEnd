import { request } from "./client";
import { buildGraduationProgress, loadLocal } from "../utils/graduationProgress";

/**
 * 홈 대시보드 API
 *
 * [현재 - mock 단계]
 * 백엔드 미연동 상태라 다른 페이지들이 localStorage에 저장한 데이터를 조립해서 반환한다.
 *   - passport_semesters    : 성적 입력 페이지 (수강/성적)
 *   - passport_requirements : 졸업 요건 페이지
 *   - passport_profile      : 마이페이지 (학년/학기 등)
 *   - passport_user         : 로그인 정보
 *
 * [백엔드 연동 시]
 * USE_MOCK을 false로 바꾸고 엔드포인트 경로만 확정하면 됨.
 * 서버가 아래 응답 스키마로 내려주면 화면 수정 불필요.
 *
 * [응답 스키마]
 * {
 *   user: { name }
 *   progress: { overallPercent }                          // 전체 이수율(%)
 *   journey: { from, to, totalSteps, currentStep }        // 1-1 ~ 4-2, 8등분 기준 현재 위치
 *   requirements: [{ key, label, earned, required, unit, variant, text }]
 *     - variant: "default" | "complete"(민트) | "gold"(골드) | "locked"(잠김)
 *     - required가 null이면 목표 미설정 → earned만 표시
 *   remainingGoals: [string]                              // 남은 목표 (요건 기준 자동 계산)
 *   semesterGoals: [string]                               // 이번 학기 우선 목표
 *   diagnosis: { type, description } | null               // 종합 진단 — AI 분석 연동 후 제공
 *   strategies: [string] | null                           // 추천 학습 전략 — AI 분석 연동 후 제공
 * }
 */
const USE_MOCK = true; // TODO: 백엔드 연동 시 false

/* 재학 기간: 1학년 1학기 ~ 4학년 2학기 = 8등분 */
const TOTAL_SEMESTER_STEPS = 8;

function buildJourney(profile) {
  const gradeYear = parseInt(profile?.gradeYear, 10); // "2학년" → 2
  const semester = parseInt(profile?.semesterCount, 10); // "1학기" → 1
  const valid =
    gradeYear >= 1 && gradeYear <= 4 && (semester === 1 || semester === 2);

  return {
    from: valid ? `${profile.gradeYear} ${profile.semesterCount}` : null,
    to: "졸업",
    totalSteps: TOTAL_SEMESTER_STEPS,
    /* 현재 학기 번호(1~8). 마이페이지 미입력 시 0 */
    currentStep: valid ? (gradeYear - 1) * 2 + semester : 0,
  };
}

function buildMockSummary() {
  const semesters = loadLocal("passport_semesters", []);
  const requirements = loadLocal("passport_requirements", null);
  const profile = loadLocal("passport_profile", null);
  const user = loadLocal("passport_user", null);

  const { percent, items, remainingGoals, hasData } = buildGraduationProgress(
    semesters,
    requirements
  );

  return {
    user: { name: user?.id ?? "학생" },
    progress: { overallPercent: percent },
    journey: buildJourney(profile),
    requirements: items,
    hasGradeData: hasData, // 성적/요건 미입력 안내용
    remainingGoals,
    /* TODO: 이번 학기 우선 목표 — 산출 기준 확정 전 임시값 */
    semesterGoals: hasData
      ? [
          "전공 과목 9학점 이상 이수",
          "필수과목 2과목 이상 이수",
          "교양선택 3학점 이수",
          "학기 GPA 3.8 이상 유지",
        ]
      : [],
    /* TODO: AI 분석 페이지 완성/연동 후 분석 결과로 대체 (null = 연동 전) */
    diagnosis: null,
    strategies: null,
  };
}

export async function getHomeSummary() {
  if (USE_MOCK) {
    return Promise.resolve(buildMockSummary());
  }
  return request("/api/home/summary"); // TODO: 백엔드 엔드포인트 확정 시 경로 수정
}
