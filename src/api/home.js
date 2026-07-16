import { request } from "./client";
import { getSession, getProfileId } from "./session";
import { buildGraduationProgress, loadLocal } from "../utils/graduationProgress";

/**
 * 홈 대시보드 API
 *
 * [연동 상태]
 * USE_MOCK=false → 실서버 GET /api/v1/profiles/{profileId}/dashboard 호출.
 *   - 로그인(토큰) + 프로필(profileId)이 있어야 실데이터가 온다.
 *   - profileId가 없으면(로그인/프로필 전) 빈 요약을 반환해 화면이 깨지지 않게 한다.
 * USE_MOCK=true  → 예전처럼 localStorage(성적/요건)로 조립 (오프라인/디자인 확인용).
 *
 * 화면(Home.jsx)이 쓰는 형태로 항상 아래 스키마를 맞춰 반환한다:
 * { user, progress, journey, requirements[], hasGradeData, remainingGoals[], semesterGoals[], diagnosis, strategies }
 */
const USE_MOCK = false; // 오프라인 목업으로 되돌리려면 true

const TOTAL_SEMESTER_STEPS = 8; // 1-1 ~ 4-2

function buildJourney(profile) {
  const gradeYear = parseInt(profile?.gradeYear, 10); // "2학년" → 2
  const semester = parseInt(profile?.semesterCount, 10); // "1학기" → 1
  const valid =
    gradeYear >= 1 && gradeYear <= 4 && (semester === 1 || semester === 2);

  return {
    from: valid ? `${profile.gradeYear} ${profile.semesterCount}` : null,
    to: "졸업",
    totalSteps: TOTAL_SEMESTER_STEPS,
    currentStep: valid ? (gradeYear - 1) * 2 + semester : 0,
  };
}

/* 기본 학기 우선목표(산출 기준 확정 전 임시값) */
const DEFAULT_SEMESTER_GOALS = [
  "전공 과목 9학점 이상 이수",
  "필수과목 2과목 이상 이수",
  "교양선택 3학점 이수",
  "학기 GPA 3.8 이상 유지",
];

/* ============ 실서버(대시보드) 매핑 ============ */

/* 백엔드 카테고리 key → 프론트 스탬프 key */
const CATEGORY_KEY_MAP = {
  requiredCourse: "requiredCourses",
  exam: "thesis",
};

function mapCategory(c) {
  const key = CATEGORY_KEY_MAP[c.key] ?? c.key;
  const done = c.status === "완료";

  let variant = "default";
  let text = null;
  if (key === "thesis") {
    variant = done ? "complete" : "locked";
    text = done ? "충족" : null;
  } else if (done) {
    variant = key === "certification" ? "gold" : "complete";
  }

  return {
    key,
    label: c.name,
    earned: c.current,
    required: c.required,
    unit: c.unit ?? "",
    variant,
    text,
  };
}

function mapDashboardToHome(dash) {
  const session = getSession();
  const categories = Array.isArray(dash?.categories) ? dash.categories : [];

  const requirements = categories.map(mapCategory);

  const hasGradeData =
    (Array.isArray(dash?.courses) && dash.courses.length > 0) ||
    Number(dash?.earnedCredits) > 0;

  const remainingGoals = categories
    .filter((c) => c.required && c.current != null && c.current < c.required)
    .map((c) => `${c.name} ${c.required - c.current}${c.unit ?? ""} 추가 이수`);

  return {
    user: { name: session?.id ?? "학생" },
    progress: { overallPercent: dash?.overallProgress ?? 0 },
    journey: buildJourney(loadLocal("passport_profile", null)),
    requirements,
    hasGradeData,
    remainingGoals,
    semesterGoals: hasGradeData ? DEFAULT_SEMESTER_GOALS : [],
    diagnosis: null, // AI 분석 연동 후 제공
    strategies: null,
  };
}

/* 로그인/프로필 전 — 화면이 안 깨지도록 빈 요약 */
function emptySummary() {
  const session = getSession();
  return {
    user: { name: session?.id ?? "학생" },
    progress: { overallPercent: 0 },
    journey: buildJourney(loadLocal("passport_profile", null)),
    requirements: [],
    hasGradeData: false,
    remainingGoals: [],
    semesterGoals: [],
    diagnosis: null,
    strategies: null,
  };
}

/* ============ 오프라인 목업(localStorage) ============ */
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
    hasGradeData: hasData,
    remainingGoals,
    semesterGoals: hasData ? DEFAULT_SEMESTER_GOALS : [],
    diagnosis: null,
    strategies: null,
  };
}

export async function getHomeSummary() {
  if (USE_MOCK) {
    return buildMockSummary();
  }

  const profileId = getProfileId();
  if (!profileId) {
    return emptySummary(); // 로그인/프로필 전
  }

  const dash = await request(`/api/v1/profiles/${profileId}/dashboard`);
  return mapDashboardToHome(dash);
}
