import { useNavigate } from "react-router-dom";
import { useAnalysisData } from "../../hooks/useAnalysisData";
import { buildGpaTrendFromLocal } from "../../utils/gpaTrend";
import GpaTrendChart from "../../components/charts/GpaTrendChart";
import "./Diagnosis.css";

/* ────────────────────────────────────────────────────────────
 * 성적 진단 결과
 *  - 종합 진단 / 추천 학습 전략 / 과목 영역별 강점 분석 → 전부 백엔드/AI 연동 자리
 *    (useAnalysisData). 값이 null 이면 자동으로 "연동 전/빈" 상태로 렌더.
 *  - 학기별 GPA 흐름 그래프는 성적 데이터 기반.
 *  - 스탬프/AI 그래픽은 디자인 시스템 PNG가 채울 placeholder 슬롯.
 * ──────────────────────────────────────────────────────────── */

/* 영역별 막대 색상 (디자인 시안 기준) */
const STRENGTH_COLORS = {
  전공: "#2f55b8",
  교양: "#5c88e8",
  기초: "#2fb5a8",
  기타: "#f0c33c",
};

function EmptyBox({ children }) {
  return <div className="dg-empty">{children}</div>;
}

function Diagnosis() {
  const navigate = useNavigate();
  const { data, loading } = useAnalysisData();

  const gpaTrend = buildGpaTrendFromLocal();
  const diagnosis = data?.diagnosis ?? null;
  const strategies = data?.strategies ?? null;
  const strengths = data?.strengths ?? null;
  const summaryPoints = data?.summaryPoints ?? null;
  const aiGuides = data?.aiGuides ?? null;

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
                            width: `${Math.min(100, (s.score / (s.scale || 4.5)) * 100)}%`,
                            background: STRENGTH_COLORS[s.area] ?? "#5c88e8",
                          }}
                        />
                      </div>
                      <span className="dg-strength-score">{s.score.toFixed(2)}</span>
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

      {loading && <div className="dg-status">불러오는 중...</div>}
    </div>
  );
}

export default Diagnosis;
