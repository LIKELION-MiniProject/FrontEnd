import { useNavigate } from "react-router-dom";
import { useDashboard } from "../../hooks/useDashboard";
import { mapDashboardGpaTrend } from "../../utils/gpaTrend";
import { loadLocal } from "../../utils/graduationProgress";
import GpaTrendChart from "../../components/charts/GpaTrendChart";
import MyStamp from "../../assets/stamps/MyStamp.png";
import "./AnalysisHome.css";

/* ────────────────────────────────────────────────────────────
 * AI 분석 홈 (랜딩)
 *  - 두 배너(성적 진단 결과 / AI 분석)는 하나의 티켓처럼 붙어 있다가,
 *    AI 분석이 완료되면(data.meta 존재) 절취선을 따라 잘린 모양이 되고
 *    동시에 성적 진단 결과 배너의 빈 스탬프 칸에 MyStamp 가 찍힌다.
 *  - "진단 결과 자세히 보기" → /analysis/diagnosis
 *  - "AI 분석 보러가기" → /analysis/recommend (과목 추천 · B안)
 *  - 학기별 GPA 흐름 그래프 (성적 데이터 기반)
 * ──────────────────────────────────────────────────────────── */

function AnalysisHome() {
  const navigate = useNavigate();
  const { data } = useDashboard();

  const gpaTrend = mapDashboardGpaTrend(data?.gpaTrend);
  const userName = loadLocal("passport_user", null)?.id ?? "학생";
  const persona = data?.persona ?? null;
  /* persona → 진단 배너 요약 */
  const diagnosis = persona
    ? { summary: `${persona.label}이에요`, bannerSub: persona.description }
    : null;

  /* 분석 완료 여부(persona 존재) — 완료 시 티켓이 절취선 따라 잘리고 스탬프가 찍힌다 */
  const isComplete = Boolean(persona);

  return (
    <div className="ah">
      <h1 className="ah-title">AI 분석</h1>

      <div className={`ah-grid ${isComplete ? "ah-grid--complete" : ""}`}>
        {/* 성적 진단 결과 */}
        <article className="ah-card ah-banner ah-banner-diagnosis">
          <header className="ah-card-band">성적 진단 결과</header>
          <div className="ah-card-body">
            {/* 스탬프 칸: 완료 전 비어 있고, 완료 시 MyStamp 가 찍힌다 */}
            {isComplete ? (
              <img className="ah-stamp" src={MyStamp} alt="AI 분석 완료 스탬프" />
            ) : (
              <span className="ah-stamp-slot" aria-hidden="true" />
            )}

            {diagnosis ? (
              <h2 className="ah-card-headline">
                {userName}님은 {diagnosis.summary}
              </h2>
            ) : (
              <h2 className="ah-card-headline ah-card-headline--empty">
                AI 분석이 완료되면 성적 진단 요약이 여기에 표시돼요.
              </h2>
            )}

            <span className="ah-card-divider" />

            <p className="ah-card-sub">
              {diagnosis?.bannerSub ??
                "진단이 완료되면 강점과 보완점을 요약해드려요."}
            </p>

            <button
              type="button"
              className="ah-card-btn"
              onClick={() => navigate("/analysis/diagnosis")}
            >
              진단 결과 자세히 보기
              <span aria-hidden="true">›</span>
            </button>
          </div>
        </article>

        {/* AI 분석 */}
        <article className="ah-card ah-card--ai ah-banner ah-banner-ai">
          <header className="ah-card-band">AI 분석</header>
          <div className="ah-card-body ah-card-body--center">
            <h2 className="ah-card-headline ah-card-headline--center">
              AI가 진단 결과를 바탕으로
              <br />
              과목을 추천해줘요
            </h2>

            <span className="ah-card-divider" />

            <p className="ah-card-sub ah-card-sub--center">
              강점은 살리고 부담은 줄이는 방향으로,
              <br />
              다음 학기 추천 과목과 추천 이유를 확인해보세요.
            </p>

            <button
              type="button"
              className="ah-card-btn"
              onClick={() => navigate("/analysis/recommend")}
            >
              AI 분석 보러가기
              <span aria-hidden="true">›</span>
            </button>
          </div>
        </article>

        {/* 학기별 GPA 흐름 (좌측 컬럼 폭 = 비율 유지하며 축소) */}
        <div className="ah-chart-wrap">
          <GpaTrendChart points={gpaTrend.points} scale={gpaTrend.scale} />
        </div>
      </div>
    </div>
  );
}

export default AnalysisHome;
