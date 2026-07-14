import { request } from "./client";
import { LIVE_DIRECTIONS, FALLBACK_DIRECTIONS } from "./analysisDirections";

/**
 * AI 분석 API
 *
 * ── 현재 상태 ────────────────────────────────────────────────
 * 백엔드/AI 미연동. 화면 구조를 확인할 수 있도록 SAMPLE 데이터를 반환한다.
 * 이 데이터(종합 진단·추천 학습 전략·과목 추천·상단 지표)는 전부 백엔드/AI가
 * 채울 자리이며, 아래 스키마 그대로 서버가 내려주면 화면 수정 없이 연동된다.
 *
 * ── 백엔드 연동 방법 ─────────────────────────────────────────
 *   1) USE_MOCK = false 로 변경
 *   2) request() 경로만 실제 엔드포인트로 확정
 * 응답이 없거나 필드가 null 이면 화면은 자동으로 "연동 전/빈" 상태로 렌더된다.
 *
 * ── 응답 스키마 ──────────────────────────────────────────────
 * {
 *   meta: { completedAt: "2026.07.12 15:30", statusText: "AI 분석 완료" } | null
 *   stats: [{ key, value, caption, label }] | null      // 상단 지표 4칸 (과목추천 화면)
 *   directions: {                                        // A안: 5개 방향성 세트 × 소스 2종
 *     live: [Direction], fallback: [Direction]           // live=정상(AI) / fallback=기본추천(규칙)
 *   } | null
 *   diagnosis: { type, summary, description, bannerSub } | null  // 종합 진단(진단 결과 화면)
 *   strategies: [string] | null                          // 추천 학습 전략
 *   strengths: [{ area, score, scale }] | null           // 과목 영역별 강점 분석
 *   summaryPoints: [string] | null                       // 한눈에 보는 요약
 *   aiGuides: [{ title, desc }] | null                   // "AI 분석으로 더 알아보기" 안내
 * }
 * Direction = {
 *   directionId, name, description, caution|null, thin?,
 *   recommendations: [{ courseCode, courseName, credit, category, reasons:[3] }]
 * }
 * (번호 배지·아이콘·스탬프 등 그래픽은 디자인 시스템이 채울 자리 → 데이터 아님)
 * ────────────────────────────────────────────────────────────
 */
const USE_MOCK = true; // TODO: 백엔드 연동 시 false

function buildMockAnalysis() {
  return {
    meta: { statusText: "AI 분석 완료", completedAt: "2026.07.12 15:30" },
    stats: [
      { key: "grade", label: "성적 분석", value: "98%", caption: "완료" },
      { key: "graduation", label: "졸업요건 충족률", value: "74%", caption: "충족 중" },
      { key: "prereq", label: "선수과목 확인", value: "완료", caption: "문제 없음" },
      { key: "recommend", label: "추천 과목", value: "5개", caption: "이번 학기 추천" },
    ],
    /* A안 과목 추천: 정상(live) / 기본추천(fallback) 각 5개 방향 세트 */
    directions: { live: LIVE_DIRECTIONS, fallback: FALLBACK_DIRECTIONS },

    /* ── 성적 진단 결과 화면 (아래는 전부 백엔드/AI가 채울 자리 · 지금은 샘플) ── */
    diagnosis: {
      type: "안정 성장형",
      summary: "발표와 팀플이 조금 부담되는 유형이에요",
      description:
        "꾸준함이 강점이며 실습 / 과제형 수업에서 성과가 좋아요. 발표와 팀 프로젝트 경험을 쌓으면 더 큰 성장을 기대할 수 있어요!",
      bannerSub:
        "대신 과제 / 출석 / 실습형 과목에서 강점을 보이며 꾸준히 준비하면 안정적인 성과를 낼 수 있어요.",
    },
    strategies: [
      "실습과 과제 중심의 학습을 꾸준히 유지하기",
      "발표 연습으로 자신감 키우기 (짧은 발표부터 도전!)",
      "팀프로젝트는 역할을 미리 정하고 소통 계획 세우기",
    ],
    strengths: [
      { area: "전공", score: 3.72, scale: 4.5 },
      { area: "교양", score: 3.72, scale: 4.5 },
      { area: "기초", score: 3.72, scale: 4.5 },
      { area: "기타", score: 3.72, scale: 4.5 },
    ],
    summaryPoints: [
      "GPA는 꾸준히 상승하고 있어요! 지금의 흐름을 유지해보세요.",
      "전공 영역이 가장 강점이에요. 심화 학습에 도전해보세요!",
      "발표 및 팀 프로젝트 경험을 쌓으면 성장이 더 빨라질 거예요.",
    ],
    aiGuides: [
      { title: "맞춤형 과목 추천", desc: "나의 성적과 이수 현황을 분석해 적합한 과목을 추천해드려요." },
      { title: "학습 전략과 방향 제안", desc: "나의 성적과 이수 현황을 분석해 학습 방향을 제안해드려요." },
      { title: "강점 및 성장 포인트 분석", desc: "나의 성적과 이수 현황을 분석해 강점과 성장 포인트를 짚어드려요." },
    ],
  };
}

export async function getAnalysis() {
  if (USE_MOCK) {
    return Promise.resolve(buildMockAnalysis());
  }
  return request("/api/analysis"); // TODO: 백엔드 엔드포인트 확정 시 경로 수정
}
