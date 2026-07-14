/* 수강 과목 관련 공통 상수 */

export const CATEGORIES = [
  "전공기초",
  "전공필수",
  "전공선택",
  "교양필수",
  "교양선택",
  "핵심교양",
  "일반선택",
];

export const CREDITS = [1, 2, 3, 4];

/*
 * 핵심교양 영역 (졸업요건 페이지의 영역 정의와 key 일치)
 * - 5개 영역 중 서로 다른 4개 영역을 이수하면 요건 충족 (중복 영역은 1회만 인정)
 * - key: 영역 식별자 / label: 드롭다운 표시명
 */
export const CORE_AREAS = [
  { key: "언어와문학", label: "제1영역 · 언어와 문학" },
  { key: "역사와철학", label: "제2영역 · 역사와 철학" },
  { key: "사회와경제", label: "제3영역 · 사회와 경제" },
  { key: "생명과과학", label: "제4영역 · 생명과 과학" },
  { key: "예술과체육", label: "제5영역 · 예술과 체육" },
];

/* 핵심교양 졸업요건: 서로 다른 영역 4개 (5개 중 4개) */
export const CORE_AREAS_REQUIRED = 4;

export const GRADES = ["A+", "A0", "B+", "B0", "C+", "C0", "D+", "D0", "F", "P", "NP"];

/* P/NP는 GPA 계산에서 제외 */
export const GRADE_POINTS = {
  "A+": 4.5,
  A0: 4.0,
  "B+": 3.5,
  B0: 3.0,
  "C+": 2.5,
  C0: 2.0,
  "D+": 1.5,
  D0: 1.0,
  F: 0,
};
