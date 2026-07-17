import { useNavigate } from "react-router-dom";
import { useDashboard } from "../../hooks/useDashboard";
import { useGpaTrend } from "../../hooks/useGpaTrend";
import { useDiagnosis } from "../../hooks/useDiagnosis";
import { normalizeCategoryProgress } from "../../api/diagnosis";
import { mapDashboardGpaTrend } from "../../utils/gpaTrend";
import GpaTrendChart from "../../components/charts/GpaTrendChart";
import StatusOverlay from "../../components/common/StatusOverlay";
import "./Diagnosis.css";

/* ────────────────────────────────────────────────────────────
 * 성적 진단 결과 (실 API: 대시보드 persona + gpaTrend)
 *  - 종합 진단/추천 학습 전략/한눈에 요약 → dashboard.persona
 *  - 학기별 GPA 흐름 → dashboard.gpaTrend (예측점 포함)
 *  - 과목 영역별 강점 분석(영역별 GPA)은 현재 대시보드에 없음 → 빈 상태.
 *    (별도 엔드포인트 확정 시 strengths 에 연결)
 * ──────────────────────────────────────────────────────────── */

/* 영역별 막대 색상 (디자인 시안 기준) */
const STRENGTH_COLORS = {
  전공: "#2f55b8",
  교양: "#5c88e8",
  기초: "#2fb5a8",
  기타: "#f0c33c",
};

/* "AI 분석으로 더 알아보기" 안내(고정 UI 문구) */
const AI_GUIDES = [
  { title: "맞춤형 과목 추천", desc: "나의 성적과 이수 현황을 분석해 적합한 과목을 추천해드려요." },
  { title: "학습 전략과 방향 제안", desc: "나의 성적과 이수 현황을 분석해 학습 방향을 제안해드려요." },
  { title: "강점 및 성장 포인트 분석", desc: "나의 성적과 이수 현황을 분석해 강점과 성장 포인트를 짚어드려요." },
];

function EmptyBox({ children }) {
  return <div className="dg-empty">{children}</div>;
}

function Diagnosis() {
  const navigate = useNavigate();
  const { data, loading } = useDashboard();
  const { data: gpaData } = useGpaTrend();
  const { data: diagData } = useDiagnosis();

  /* 이수구분별 진척 (전공기초 포함 6종 · GET /profiles/{id}/diagnosis) */
  const categoryProgress = normalizeCategoryProgress(diagData);

  /* 로딩 → 전체 화면 오버레이 모달 */
  if (loading) {
    return (
      <div className="dg">
        <h1 className="dg-title">성적 진단 결과</h1>
        <StatusOverlay
          variant="loading"
          title="성적을 진단하고 있어요"
          sub="조금만 기다려주세요"
        />
      </div>
    );
  }

  const gpaTrend = mapDashboardGpaTrend(data?.gpaTrend);
  const persona = data?.persona ?? null;
  /* persona(균형 성장형 등) → 종합 진단 카드 */
  const diagnosis = persona
    ? { type: persona.label, description: persona.description }
    : null;
  const strategies = persona?.strategies ?? null;
  const summaryPoints = persona?.summary ?? null;
  /* 영역별 강점 = gpa-trend 응답의 categoryGpa (전공/기초/교양/기타, gpa null → "-") */
  const strengths = gpaData?.categoryGpa?.length
    ? gpaData.categoryGpa.map((c) => ({ area: c.label, score: c.gpa }))
    : null;
  const aiGuides = AI_GUIDES;

  return (
    <div className="dg">
      <h1 className="dg-title">성적 진단 결과</h1>

      <div className="dg-grid">
        {/* ===== 왼쪽 열 ===== */}
        <div className="dg-col">
          {/* 종합 진단 */}
          <section className="dg-card dg-card--diagnosis">
            <p className="dg-card-label">종합 진단</p>
            {/* 스탬프 자리 (디자인 시스템 PNG) */}
            <span className="dg-stamp-slot" aria-hidden="true" />
            {diagnosis ? (
              <>
                <h2 className="dg-diagnosis-type">{diagnosis.type}</h2>
                <p className="dg-diagnosis-desc">{diagnosis.description}</p>
              </>
            ) : (
              <EmptyBox>AI 분석이 완료되면 종합 진단 결과가 표시돼요.</EmptyBox>
            )}
          </section>

          {/* 학기별 GPA 흐름 */}
          <GpaTrendChart points={gpaTrend.points} scale={gpaTrend.scale} />

          {/* 이수구분별 이수 현황 (전공기초 포함 6종) */}
          <section className="dg-card">
            <p className="dg-card-label">이수구분별 이수 현황</p>
            <div className="dg-cat-list">
              {categoryProgress.map((c) => {
                const ratio = c.required > 0 ? Math.min(1, c.earned / c.required) : 0;
                return (
                  <div className="dg-cat-row" key={c.code}>
                    <span className="dg-cat-label">{c.label}</span>
                    <div className="dg-cat-track">
                      <div className="dg-cat-fill" style={{ width: `${ratio * 100}%` }} />
                    </div>
                    <span className="dg-cat-figure">
                      {c.earned} / {c.required}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 과목 영역별 강점 분석 */}
          <section className="dg-card">
            <p className="dg-card-label">과목 영역별 강점 분석</p>
            {strengths?.length > 0 ? (
              <div className="dg-strength">
                <div className="dg-strength-bars">
                  {strengths.map((s) => (
                    <div className="dg-strength-row" key={s.area}>
                      <span className="dg-strength-area">{s.area}</span>
                      <div className="dg-strength-track">
                        <div
                          className="dg-strength-fill"
                          style={{
                            width: `${s.score != null ? Math.min(100, (s.score / 4.5) * 100) : 0}%`,
                            background: STRENGTH_COLORS[s.area] ?? "#5c88e8",
                          }}
                        />
                      </div>
                      <span className="dg-strength-score">
                        {s.score != null ? s.score.toFixed(2) : "-"}
                      </span>
                    </div>
                  ))}
                </div>

                {summaryPoints?.length > 0 && (
                  <div className="dg-summary">
                    <p className="dg-summary-title">한눈에 보는 요약</p>
                    <ul>
                      {summaryPoints.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <EmptyBox>AI 분석이 완료되면 영역별 강점 분석이 표시돼요.</EmptyBox>
            )}
          </section>
        </div>

        {/* ===== 오른쪽 열 ===== */}
        <div className="dg-col">
          {/* 추천 학습 전략 */}
          <section className="dg-card">
            <p className="dg-card-label">추천 학습 전략</p>
            {strategies?.length > 0 ? (
              <ul className="dg-strategy">
                {strategies.map((s) => (
                  <li key={s}>
                    <span className="dg-check" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    </span>
                    {s}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyBox>AI 분석이 완료되면 맞춤 학습 전략이 표시돼요.</EmptyBox>
            )}
          </section>

          {/* AI 분석 안내 */}
          <section className="dg-card dg-card--ai">
            <p className="dg-card-label dg-card-label--center">
              AI 분석으로 더 자세히 알아보세요
            </p>
            {/* AI 그래픽 자리 (디자인 시스템 PNG) */}
            <span className="dg-ai-slot" aria-hidden="true">AI</span>

            <div className="dg-ai-guides">
              {(aiGuides ?? []).map((g) => (
                <div className="dg-ai-guide" key={g.title}>
                  <strong>{g.title}</strong>
                  <span>{g.desc}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="dg-ai-btn"
              onClick={() => navigate("/analysis/recommend")}
            >
              AI 분석 보러가기
              <span aria-hidden="true">›</span>
            </button>
            <p className="dg-ai-note">AI 분석은 약 1분 정도 소요돼요.</p>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Diagnosis;
