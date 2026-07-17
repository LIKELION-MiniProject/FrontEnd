/**
 * 학기별 GPA 추이 집계 유틸
 *
 * - 입력: passport_semesters (성적 입력 페이지가 localStorage에 저장한 스키마)
 *     [{ id, name: "2026-1학기", courses: [{ category, name, credit, grade, retake }] }]
 * - 출력: 홈/진단 화면의 "학기별 GPA 흐름" 그래프에 쓰는 포인트 배열
 *
 * GPA 계산 기준은 성적 페이지(Grade.jsx / GradeInput.jsx)와 동일하다.
 *   - P/NP 는 GPA 계산에서 제외
 *   - F 는 0.0 으로 계산에 포함 (GRADE_POINTS 참고)
 *
 * ── 백엔드 연동 ─────────────────────────────────────────────
 * 지금은 localStorage 성적을 그대로 계산한다. 서버가 학기별 GPA를 직접
 * 내려주게 되면 buildGpaTrendFromLocal() 대신 서버 응답을 GpaTrendChart에
 * 그대로 넘기면 된다. (그래프 컴포넌트는 points 배열 형태만 알면 됨)
 *
 * 서버 응답 예시(이 형태로 맞추면 화면 수정 불필요):
 *   { points: [{ label: "1-1", gpa: 3.12, predicted: false }, ...], scale: 4.5 }
 * ────────────────────────────────────────────────────────────
 */

import { GRADE_POINTS } from "../constants/courses";
import { loadLocal } from "./graduationProgress";

/* "2026-1학기" → { year: 2026, term: 1 } (정렬·학년 라벨용) */
function parseSemesterName(name) {
  const match = String(name ?? "").match(/^(\d{4})-([12])학기$/);
  if (!match) return null;
  return { year: Number(match[1]), term: Number(match[2]) };
}

/** 한 학기의 GPA를 계산한다. 성적이 매겨진 과목이 없으면 null. */
export function semesterGpa(courses = []) {
  const graded = courses.filter(
    (c) => c.name?.trim() !== "" && c.grade in GRADE_POINTS
  );
  const credits = graded.reduce((sum, c) => sum + Number(c.credit), 0);
  if (credits <= 0) return null;
  const points = graded.reduce(
    (sum, c) => sum + GRADE_POINTS[c.grade] * Number(c.credit),
    0
  );
  return points / credits;
}

/**
 * 학기별 GPA 추이 포인트 배열을 만든다.
 *
 * @param {Array} semesters passport_semesters 배열
 * @returns {{ points: Array<{label,gpa,predicted}>, scale: number, hasData: boolean }}
 *   - label: 학년-학기 라벨(예: "1-1"). 가장 이른 연도를 1학년으로 계산.
 *   - gpa: 소수 둘째 자리 숫자
 *   - predicted: 예측 학기 여부(현재 실측만 → 항상 false). 백엔드 예측 연동 시 사용.
 */
export function buildGpaTrend(semesters) {
  const list = Array.isArray(semesters) ? semesters : [];

  /* 성적이 매겨진 과목이 하나라도 있는 학기만, 연도·학기 순으로 정렬 */
  const withGpa = list
    .map((s) => ({ parsed: parseSemesterName(s.name), gpa: semesterGpa(s.courses ?? []) }))
    .filter((s) => s.parsed && s.gpa !== null)
    .sort((a, b) =>
      a.parsed.year !== b.parsed.year
        ? a.parsed.year - b.parsed.year
        : a.parsed.term - b.parsed.term
    );

  if (withGpa.length === 0) {
    return { points: [], scale: 4.5, hasData: false };
  }

  /* 가장 이른 연도를 1학년으로 두고 학년 라벨 계산 */
  const baseYear = withGpa[0].parsed.year;
  const points = withGpa.map((s) => ({
    label: `${s.parsed.year - baseYear + 1}-${s.parsed.term}`,
    gpa: Number(s.gpa.toFixed(2)),
    predicted: false,
  }));

  return { points, scale: 4.5, hasData: true };
}

/** localStorage에서 바로 추이를 만든다. (mock 단계 편의 함수) */
export function buildGpaTrendFromLocal() {
  return buildGpaTrend(loadLocal("passport_semesters", []));
}

/**
 * 대시보드 응답의 gpaTrend[]를 그래프 포인트로 변환한다.
 * 입력: [{ year, semester, gpa, earnedCredit, predicted }]
 * - label: 가장 이른 연도를 1학년으로 두고 "학년-학기" (예: "1-1")
 * - predicted: true면 그래프에서 점선/예측 표시
 */
export function mapDashboardGpaTrend(gpaTrend) {
  const list = (Array.isArray(gpaTrend) ? gpaTrend : []).filter(
    (p) => typeof p?.gpa === "number"
  );
  if (list.length === 0) return { points: [], scale: 4.5, hasData: false };

  const sorted = [...list].sort((a, b) =>
    a.year !== b.year ? a.year - b.year : a.semester - b.semester
  );
  const baseYear = sorted[0].year;

  const points = sorted.map((p) => ({
    label: `${p.year - baseYear + 1}-${p.semester}`,
    gpa: Number(p.gpa.toFixed(2)),
    predicted: Boolean(p.predicted),
  }));

  return { points, scale: 4.5, hasData: true };
}
