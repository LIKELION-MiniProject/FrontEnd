import { useEffect, useMemo, useState } from "react";
import { getRecommendations, runRecommendations } from "../../api/recommendations";
import { REASON_TYPES } from "../../constants/analysis";
import StatusOverlay from "../../components/common/StatusOverlay";
import "./Analysis.css";

/* ────────────────────────────────────────────────────────────
 * AI 과목 추천 (실 API)
 *  - 화면 진입: GET /recommendations (캐시 즉시)
 *  - "AI 분석" 버튼: POST /recommendations (수강 변동 시 Gemini 재분석 · 수 초 → 로딩 표시)
 *  - 5개 방향성 세트를 탭으로 열람, thin/caution 처리
 *  - source==="fallback"일 때만 "기본 추천" 배지
 * ──────────────────────────────────────────────────────────── */

/* 이유 아이콘 (mint 체크 / blue 문서 / gold 학사모) */
function ReasonIcon({ tone }) {
  if (tone === "mint") {
    return (
      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 6L9 17l-5-5" />
      </svg>
    );
  }
  if (tone === "blue") {
    return (
      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 8h6M9 12h6M9 16h4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
      <path d="M12 3L1 8l11 5 9-4.09V15h2V8L12 3zM5 13.18v3L12 20l7-3.82v-3L12 17l-7-3.82z" />
    </svg>
  );
}

/* 추천 과목 카드 */
function RecoCard({ rec, index }) {
  return (
    <article className="an-rec">
      <span className="an-rec-num">{index + 1}</span>

      <div className="an-rec-meta">
        <span className="an-rec-tag">{rec.category}</span>
        <h4 className="an-rec-name">{rec.courseName}</h4>
        <span className="an-rec-credit">{rec.credit}학점</span>
      </div>

      <div className="an-rec-reasons">
        {REASON_TYPES.map((r, i) => (
          <div className="an-reason" key={r.label}>
            <p className={`an-reason-head an-reason-head--${r.tone}`}>
              <span className={`an-reason-icon an-reason-icon--${r.tone}`}>
                <ReasonIcon tone={r.tone} />
              </span>
              {r.label}
            </p>
            <p className="an-reason-text">{rec.reasons?.[i] ?? ""}</p>
          </div>
        ))}
      </div>

      <span className="an-rec-chevron" aria-hidden="true">›</span>
    </article>
  );
}

/* 선택한 방향성 세트 본문 (설명 / 주의 / 과목 적음 안내 / 카드) */
function DirectionBody({ dir }) {
  if (!dir) {
    return <div className="an-empty">추천 결과가 아직 없어요.</div>;
  }
  return (
    <section className="an-rec-list">
      {dir.description && <p className="an-dir-desc">{dir.description}</p>}
      {dir.caution && (
        <p className="an-dir-caution">
          <span aria-hidden="true">⚠</span> {dir.caution}
        </p>
      )}
      {dir.thin && (
        <p className="an-dir-thin">
          이 방향에 맞는 과목이 적어요. 아래 {dir.recommendations.length}개만 안내합니다.
        </p>
      )}
      {dir.recommendations.map((rec, i) => (
        <RecoCard key={rec.courseCode + i} rec={rec} index={i} />
      ))}
    </section>
  );
}

/* generatedAt(ISO) → "2026.07.15 10:23" */
function formatGeneratedAt(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function Analysis() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reanalyzing, setReanalyzing] = useState(false);

  const [mode, setMode] = useState("base"); // "base" | "compare"(준비 중)
  const [activeDir, setActiveDir] = useState(null);

  /* 화면 진입 → GET(캐시) */
  useEffect(() => {
    let alive = true;
    getRecommendations()
      .then((res) => {
        if (!alive) return;
        setData(res);
        setActiveDir(res?.defaultDirectionId ?? res?.directions?.[0]?.directionId ?? null);
      })
      .catch((err) => alive && setError(err))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  /* "AI 분석" 버튼 → POST(재분석) */
  const handleReanalyze = async () => {
    setReanalyzing(true);
    setError(null);
    try {
      const res = await runRecommendations();
      setData(res);
      setActiveDir(res?.defaultDirectionId ?? activeDir);
    } catch (err) {
      setError(err);
    } finally {
      setReanalyzing(false);
    }
  };

  const dirs = useMemo(() => data?.directions ?? [], [data]);
  const activeDirObj = useMemo(
    () => dirs.find((d) => d.directionId === activeDir) ?? dirs[0] ?? null,
    [dirs, activeDir]
  );

  const isFallback = data?.source === "fallback";
  const generatedAt = data?.generatedAt ? formatGeneratedAt(data.generatedAt) : null;

  return (
    <div className="analysis">
      {/* 타이틀 + 분석 상태 배지 */}
      <div className="an-topbar">
        <h1 className="an-title">AI 분석</h1>
        {data && (
          <div className={`an-badge ${isFallback ? "an-badge--fallback" : ""}`}>
            <span className="an-badge-dot" aria-hidden="true" />
            <div>
              <strong>{isFallback ? "기본 추천" : "AI 분석 완료"}</strong>
              {generatedAt && <span>{generatedAt} 기준</span>}
            </div>
          </div>
        )}
      </div>

      {/* AI 분석 실행/불러오는 중 → 전체 화면 로딩 오버레이 */}
      {(loading || reanalyzing) && (
        <StatusOverlay
          variant="loading"
          title="AI로 분석하고 있어요"
          sub="조금만 기다려주세요"
        />
      )}

      {/* 오류 → 전체 화면 오류 모달 (확인 시 닫힘) */}
      {error && (
        <StatusOverlay
          variant="error"
          title="문제가 발생했어요"
          sub="잠시 후 다시 시도해주세요"
          onConfirm={() => setError(null)}
        />
      )}

      {!loading && !error && !data && (
        <div className="an-status">
          아직 AI 분석 결과가 없어요. "AI 분석" 버튼으로 분석을 실행해보세요.
        </div>
      )}

      {!loading && data && (
        <>
          {/* 컨트롤: 보기 모드 토글 + AI 분석(재분석) 버튼 */}
          <div className="an-controls">
            <div className="an-seg an-seg--mode">
              <button
                type="button"
                className={mode === "base" ? "on" : ""}
                onClick={() => setMode("base")}
              >
                기본 보기
              </button>
              <button
                type="button"
                className={mode === "compare" ? "on" : ""}
                onClick={() => setMode("compare")}
              >
                분석 비교하기
              </button>
            </div>

            <button
              type="button"
              className="an-reanalyze"
              onClick={handleReanalyze}
              disabled={reanalyzing}
            >
              {reanalyzing ? "AI 분석 중..." : "AI 분석"}
            </button>
          </div>

          {mode === "base" ? (
            <>
              {/* 5개 방향성 세트 탭 */}
              <div className="an-tabs" role="tablist" aria-label="추천 방향성">
                {dirs.map((d) => (
                  <button
                    key={d.directionId}
                    type="button"
                    role="tab"
                    aria-selected={d.directionId === activeDirObj?.directionId}
                    className={`an-tab ${d.directionId === activeDirObj?.directionId ? "an-tab--active" : ""}`}
                    onClick={() => setActiveDir(d.directionId)}
                  >
                    {d.name}
                  </button>
                ))}
              </div>

              <DirectionBody dir={activeDirObj} />
            </>
          ) : (
            /* 분석 비교하기 — 5개 세트 중 2개 비교 (미구현 → 준비 중) */
            <div className="an-empty an-empty--compare">
              분석 비교 기능은 준비 중이에요. 5개 추천 세트 중 두 가지를 골라 비교할 수 있게 됩니다.
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Analysis;
