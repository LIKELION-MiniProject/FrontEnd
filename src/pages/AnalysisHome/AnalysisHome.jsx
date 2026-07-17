import { useNavigate } from "react-router-dom";
import { useDashboard } from "../../hooks/useDashboard";
import { mapDashboardGpaTrend } from "../../utils/gpaTrend";
import { loadLocal } from "../../utils/graduationProgress";
import GpaTrendChart from "../../components/charts/GpaTrendChart";
import StatusOverlay from "../../components/common/StatusOverlay";
import EmptyCardBody from "../../components/common/EmptyCardBody";
import GradeNullIcon from "../../assets/icons/GradeNullIcon.png";
import LoadErrorIcon from "../../assets/icons/LoadErrorIcon.png";
import "./AnalysisHome.css";

/* ────────────────────────────────────────────────────────────
 * AI 분석 홈 (랜딩)
 *  - 상단 티켓: [성적 진단 결과] | [AI 분석]  (홈 티켓과 동일한 노치 스타일)
 *  - 하단: [학기별 GPA 흐름] | [추천 학습 전략]
 *  - 상태: 로딩(오버레이) / 비어있음(성적 미입력) / 오류 / 정상
 * ──────────────────────────────────────────────────────────── */

/* 성적 진단 배너 본문 — 비어있음/오류 히어로 */
function DiagnosisHero({ variant, navigate }) {
  const isError = variant === "error";
  const hero = isError
    ? {
        illust: LoadErrorIcon,
        title: "불러오지 못했어요",
        lines: ["요약 데이터를 불러오는 중 문제가 발생했어요", "잠시 후 다시 시도해주세요"],
      }
    : {
        illust: GradeNullIcon,
        title: "먼저 수강 이력을 입력해주세요",
        lines: ["정확한 분석과 맞춤 추천을 받기 위해", "수강 이력 입력이 필요해요"],
      };

  return (
    <div className="ah-hero">
      <img src={hero.illust} alt="" className="ah-hero-illust" />
      <div className="ah-hero-text">
        <h2 className="ah-hero-title">{hero.title}</h2>
        <p className="ah-hero-desc">
          {hero.lines[0]}
          <br />
          {hero.lines[1]}
        </p>
        {!isError && (
          <button
            type="button"
            className="ah-hero-btn"
            onClick={() => navigate("/grade")}
          >
            수강 내역을 입력해주세요
            <span aria-hidden="true">›</span>
          </button>
        )}
      </div>
    </div>
  );
}

/* AI 분석 배너 (우상단) — 상태와 무관하게 항상 동일 */
function AiBanner({ navigate }) {
  return (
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
  );
}

function AnalysisHome() {
  const navigate = useNavigate();
  const { data, loading, error } = useDashboard();

  /* 로딩 → 전체 화면 오버레이 모달 */
  if (loading) {
    return (
      <div className="ah">
        <h1 className="ah-title">AI 분석</h1>
        <StatusOverlay
          variant="loading"
          title="AI로 분석하고 있어요"
          sub="조금만 기다려주세요"
        />
      </div>
    );
  }

  const userName = loadLocal("passport_user", null)?.id ?? "학생";
  const gpaTrend = mapDashboardGpaTrend(data?.gpaTrend);
  const persona = data?.persona ?? null;
  const strategies = persona?.strategies ?? null;

  /* 성적(수강 이력) 유무 */
  const hasGradeData =
    (Array.isArray(data?.courses) && data.courses.length > 0) ||
    Number(data?.earnedCredits) > 0;

  /* 상태 판정: 오류 → error, 성적 없음 → empty, 그 외 → normal */
  const state = error ? "error" : hasGradeData ? "normal" : "empty";
  const isNormal = state === "normal";

  const cardLines =
    state === "error"
      ? ["데이터를 불러오는 중 문제가 발생했어요.", "잠시 후 다시 시도해주세요"]
      : ["데이터가 없어요.", "먼저 수강 이력을 입력해주세요."];

  return (
    <div className="ah">
      <h1 className="ah-title">AI 분석</h1>

      <div className="ah-grid">
        {/* ── 상단 티켓: 성적 진단 결과 | AI 분석 (홈 티켓 노치 스타일) ── */}
        <div className="ah-ticket">
        {/* ── 성적 진단 결과 (좌상) ── */}
        <article className="ah-card ah-banner ah-banner-diagnosis">
          <header className="ah-card-band">성적 진단 결과</header>
          <div className="ah-card-body">
            {isNormal ? (
              <>
                {persona && (
                  <svg className="ah-stamp" viewBox="0 0 96 96" aria-hidden="true">
                    <circle cx="48" cy="48" r="40" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 5" />
                    <circle cx="48" cy="48" r="31" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M64 50v-2.4l-11-3.4V37c0-1.1-.9-2-2-2s-2 .9-2 2v7.2l-11 3.4V50l11-2v6.2l-2.7 2v2l4.7-1.3 4.7 1.3v-2l-2.7-2V48l11 2z" />
                    <path d="M34 66h28" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
                  </svg>
                )}
                {persona ? (
                  <h2 className="ah-card-headline">
                    {userName}님은 {persona.label}이에요
                  </h2>
                ) : (
                  <h2 className="ah-card-headline ah-card-headline--empty">
                    AI 분석이 완료되면 성적 진단 요약이 여기에 표시돼요.
                  </h2>
                )}

                <span className="ah-card-divider" />

                <p className="ah-card-sub">
                  {persona?.description ??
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
              </>
            ) : (
              <DiagnosisHero variant={state} navigate={navigate} />
            )}
          </div>
        </article>

        {/* ── AI 분석 (우상) ── */}
        <AiBanner navigate={navigate} />

          {/* 티켓 세로 절취선 + 노치 (홈 티켓과 동일) */}
          <span className="ah-perforation" aria-hidden="true" />
          <span className="ah-notch ah-notch--top" aria-hidden="true" />
          <span className="ah-notch ah-notch--bottom" aria-hidden="true" />
        </div>

        {/* ── 학기별 GPA 흐름 (좌하) ── */}
        <div className="ah-chart-wrap">
          {isNormal ? (
            <GpaTrendChart points={gpaTrend.points} scale={gpaTrend.scale} />
          ) : (
            <section className="ah-mini-card">
              <p className="ah-mini-label">학기별 GPA 흐름</p>
              <EmptyCardBody lines={cardLines} />
            </section>
          )}
        </div>

        {/* ── 추천 학습 전략 (우하) ── */}
        <div className="ah-strategy-wrap">
          <section className="ah-mini-card">
            <p className="ah-mini-label">추천 학습 전략</p>
            {isNormal && strategies?.length > 0 ? (
              <ul className="ah-strategy">
                {strategies.map((s) => (
                  <li key={s}>
                    <span className="ah-check" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    </span>
                    {s}
                  </li>
                ))}
              </ul>
            ) : isNormal ? (
              <div className="ah-strategy-empty">
                AI 분석이 완료되면 맞춤 학습 전략이 표시돼요.
              </div>
            ) : (
              <EmptyCardBody lines={cardLines} />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default AnalysisHome;
