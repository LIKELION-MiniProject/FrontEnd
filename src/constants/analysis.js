/**
 * AI 과목 추천 (A안) 공통 상수
 *
 * A안: 후보군을 분석해 가능한 5개 방향성 세트를 만들고, 유저가 탭으로 열람한다.
 * 방향성 목록/추천 내용은 백엔드(api/analysis.js → directions)에서 내려오므로,
 * 여기서는 화면에서 쓰는 라벨/기본값만 정의한다.
 */

/* 추천 이유 3줄 — reasons 배열(index 0·1·2)과 순서를 맞춘다. */
export const REASON_TYPES = [
  { label: "나에게 맞음", tone: "mint" }, // reasons[0] · 성향 맞춤
  { label: "과목 특성", tone: "blue" }, // reasons[1]
  { label: "졸업·전공 도움", tone: "gold" }, // reasons[2]
];

/* 기본으로 열리는 방향성(첫 탭). 서버 세트에 없으면 첫 항목으로 대체된다. */
export const DEFAULT_DIRECTION_ID = "FAST_GRAD";
