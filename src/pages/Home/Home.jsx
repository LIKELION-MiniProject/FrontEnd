import { useNavigate } from "react-router-dom";
import { useHomeData } from "../../hooks/useHomeData";
import "./Home.css";
import CreditStamp from "../../assets/stamps/CreditStamp.png";
import Certification from "../../assets/stamps/Certification.png";
import CoreStamp from "../../assets/stamps/CoreStamp.png";
import GeneralStamp from "../../assets/stamps/GeneralStamp.png";
import MajorStamp from "../../assets/stamps/MajorStamp.png";
import RequiredStamp from "../../assets/stamps/RequiredStamp.png";
import ThesisStamp from "../../assets/stamps/ThesisStamp.png";

/* 요건 key → 스탬프 이미지 */
const STAMP_IMAGES = {
  totalCredits: CreditStamp,
  major: MajorStamp,
  liberal: GeneralStamp,
  coreLiberal: CoreStamp,
  requiredCourses: RequiredStamp,
  certification: Certification,
  thesis: ThesisStamp,
};

/* ---------------- 여권 스탬프 배지 ---------------- */
function Stamp({ item }) {
  const { key, label, earned, required, unit, variant, text } = item;
  const locked = variant === "locked";

  return (
    <div className={`home-stamp home-stamp--${variant}`}>
      <img src={STAMP_IMAGES[key]} alt="" className="home-stamp-img" />

      <p className="home-stamp-label">{label}</p>
      {locked ? (
        <p className="home-stamp-value home-stamp-value--locked" aria-label="잠김">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
            <path d="M7 10V8a5 5 0 0110 0v2h1a1 1 0 011 1v9a1 1 0 01-1 1H6a1 1 0 01-1-1v-9a1 1 0 011-1h1zm2 0h6V8a3 3 0 00-6 0v2z" />
          </svg>
        </p>
      ) : text ? (
        <p className="home-stamp-value">
          <span>{text}</span>
        </p>
      ) : (
        /* 목표 미설정(required null)이어도 "n / -단위" 형태 유지 */
        <p className="home-stamp-value">
          <strong>{earned ?? "-"}</strong>
          <span>
            &nbsp;/&nbsp;{required ?? "-"}
            {unit}
          </span>
        </p>
      )}
    </div>
  );
}

/* ---------------- 전체 이수율 도넛 ---------------- */
function ProgressDonut({ percent }) {
  const R = 62;
  const C = 2 * Math.PI * R;

  return (
    <div className="home-donut">
      <svg viewBox="0 0 150 150" aria-hidden="true">
        <defs>
          <linearGradient id="donutGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8fb0f5" />
            <stop offset="100%" stopColor="#2b59c9" />
          </linearGradient>
        </defs>
        <circle cx="75" cy="75" r={R} className="donut-track" />
        <circle
          cx="75"
          cy="75"
          r={R}
          className="donut-value"
          stroke="url(#donutGradient)"
          strokeDasharray={`${(C * percent) / 100} ${C}`}
          transform="rotate(-90 75 75)"
        />
      </svg>
      <div className="home-donut-center">
        <strong>{percent}%</strong>
        <span>전체 이수율</span>
      </div>
    </div>
  );
}

/* ---------------- 재학 여정 (1-1 ~ 4-2, 8등분) ---------------- */
function JourneyTrack({ journey }) {
  const { from, to, totalSteps, currentStep } = journey;
  /* 비행기 위치: 현재 학기 / 전체 8학기 */
  const ratio = totalSteps > 0 ? Math.min(1, Math.max(0, currentStep / totalSteps)) : 0;

  return (
    <div className="home-journey">
      <div className="home-journey-point">
        <span className="journey-label">FROM</span>
        <span className="journey-value">{from ?? "-"}</span>
      </div>

      <div className="home-journey-track" aria-hidden="true">
        <span className="journey-line" />
        {/* 학기 등분 눈금 (8등분 → 내부 7개) */}
        {Array.from({ length: totalSteps - 1 }, (_, i) => (
          <span
            key={i}
            className="journey-tick"
            style={{ left: `${((i + 1) / totalSteps) * 100}%` }}
          />
        ))}
        <span className="journey-plane" style={{ left: `${ratio * 100}%` }}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M21.5 15.5v-2l-8-2.5v-5c0-.8-.7-1.5-1.5-1.5s-1.5.7-1.5 1.5v5l-8 2.5v2l8-1.5v4.5l-2 1.5V22l3.5-1 3.5 1v-1.5l-2-1.5V14l8 1.5z" />
          </svg>
        </span>
      </div>

      <div className="home-journey-point home-journey-point--to">
        <span className="journey-label">TO</span>
        <span className="journey-value">{to}</span>
      </div>
    </div>
  );
}

/* ---------------- 목표 카드 ---------------- */
function GoalCard({ title, goals }) {
  return (
    <div className="home-goal-card">
      <p className="home-goal-title">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 3v3M21 12h-3" />
        </svg>
        {title}
      </p>
      {goals.length > 0 ? (
        <ul>
          {goals.map((goal) => (
            <li key={goal}>{goal}</li>
          ))}
        </ul>
      ) : (
        <p className="home-goal-empty">성적을 입력하면 자동으로 계산돼요.</p>
      )}
    </div>
  );
}

/* ---------------- AI 연동 전 placeholder ---------------- */
function AiPlaceholder({ message }) {
  return (
    <div className="home-ai-placeholder">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <rect x="7" y="7" width="10" height="10" rx="2.5" />
        <path d="M9.5 2.5v3M14.5 2.5v3M9.5 18.5v3M14.5 18.5v3M2.5 9.5h3M2.5 14.5h3M18.5 9.5h3M18.5 14.5h3" />
      </svg>
      <p>{message}</p>
    </div>
  );
}

/* ---------------- 홈 페이지 ---------------- */
function Home() {
  const navigate = useNavigate();
  const { data, loading, error } = useHomeData();

  if (loading) {
    return <div className="home-status">불러오는 중...</div>;
  }
  if (error || !data) {
    return <div className="home-status">데이터를 불러오지 못했어요. 잠시 후 다시 시도해주세요.</div>;
  }

  const {
    user,
    progress,
    journey,
    requirements,
    hasGradeData,
    remainingGoals,
    semesterGoals,
    diagnosis,
    strategies,
  } = data;

  return (
    <div className="home">
      {/* 상단 타이틀 */}
      <div className="home-topbar">
        <h1 className="home-title">홈</h1>
        <button type="button" className="home-bell" aria-label="알림">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
            <path d="M13.7 20a2 2 0 01-3.4 0" />
          </svg>
        </button>
      </div>

      {/* ===== 여권(티켓) 카드 ===== */}
      <section className="home-passport">
        <div className="home-passport-band">
          <span className="band-logo">Pass Port</span>
          <span className="band-divider" />
          <span className="band-tagline">YOUR JOURNEY TO GRADUATION</span>
        </div>

        <div className="home-passport-body">
          {/* 좌: 진행 현황 요약 */}
          <div className="home-passport-summary">
            <h2 className="home-passport-heading">
              {user.name}님의
              <br />
              졸업 진행 현황
            </h2>
            {!hasGradeData && (
              <button
                type="button"
                className="home-data-notice"
                onClick={() => navigate("/grade")}
              >
                성적 페이지에서 졸업 요건과 성적을 입력하면
                <br />
                진행 현황이 채워져요 <span>›</span>
              </button>
            )}
            <ProgressDonut percent={progress.overallPercent} />
          </div>

          {/* 중: 스탬프 그리드 */}
          <div className="home-stamps">
            {requirements.map((item) => (
              <Stamp key={item.key} item={item} />
            ))}
          </div>

          {/* 우: 목표 패널 (티켓 절취선 우측) */}
          <aside className="home-passport-side">
            <JourneyTrack journey={journey} />
            <GoalCard title="남은 목표" goals={remainingGoals} />
            <GoalCard title="이번 학기 우선 목표" goals={semesterGoals} />
          </aside>
        </div>

        {/* 티켓 절취선 (밴드 포함 티켓 전체 높이) + 노치 */}
        <span className="home-perforation" aria-hidden="true" />
        <span className="home-notch home-notch--top" aria-hidden="true" />
        <span className="home-notch home-notch--bottom" aria-hidden="true" />
      </section>

      {/* ===== 하단 3카드 ===== */}
      <section className="home-bottom">
        <div className="home-card home-card--diagnosis">
          <p className="home-card-label">종합 진단</p>
          {diagnosis ? (
            <>
              <h3 className="home-card-headline">{diagnosis.type}</h3>
              <p className="home-card-desc">{diagnosis.description}</p>
              <svg className="home-card-stamp" viewBox="0 0 96 96" aria-hidden="true">
                <circle cx="48" cy="48" r="40" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 5" />
                <circle cx="48" cy="48" r="31" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M64 50v-2.4l-11-3.4V37c0-1.1-.9-2-2-2s-2 .9-2 2v7.2l-11 3.4V50l11-2v6.2l-2.7 2v2l4.7-1.3 4.7 1.3v-2l-2.7-2V48l11 2z" />
                <path d="M34 66h28" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
              </svg>
            </>
          ) : (
            <AiPlaceholder message="AI 분석이 완료되면 종합 진단 결과가 여기에 표시돼요." />
          )}
        </div>

        <div className="home-card home-card--strategy">
          <h3 className="home-card-title">추천 학습 전략</h3>
          {strategies ? (
            <ul className="home-strategy-list">
              {strategies.map((s) => (
                <li key={s}>
                  <span className="strategy-check" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  </span>
                  {s}
                </li>
              ))}
            </ul>
          ) : (
            <AiPlaceholder message="AI 분석이 완료되면 맞춤 학습 전략이 여기에 표시돼요." />
          )}
        </div>

        <div className="home-card home-card--ai">
          <h3 className="home-card-title home-card-title--center">AI 분석으로 더 자세히 알아보세요</h3>
          <div className="home-ai-chip" aria-hidden="true">
            <span className="ai-node ai-node--tl" />
            <span className="ai-node ai-node--tr" />
            <span className="ai-node ai-node--bl" />
            <span className="ai-node ai-node--br" />
            <div className="ai-chip-core">AI</div>
          </div>
          <button type="button" className="home-ai-button" onClick={() => navigate("/analysis")}>
            AI 분석 보러가기
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      </section>
    </div>
  );
}

export default Home;
