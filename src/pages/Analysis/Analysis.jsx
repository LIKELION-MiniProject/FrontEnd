import { useMemo, useState } from "react";
import { useAnalysisData } from "../../hooks/useAnalysisData";
import { REASON_TYPES, DEFAULT_DIRECTION_ID } from "../../constants/analysis";
import "./Analysis.css";

/* ────────────────────────────────────────────────────────────
 * AI 과목 추천 (A안)
 *  - 정상(live) / 기본추천(fallback) 소스 토글
 *      · 정상    : 백엔드가 Gemini로 실제 분석한 결과
 *      · 기본추천: 네트워크 없이 규칙 코드만으로 만든 결과(AI 실패 시 자동 전환)
 *  - 기본 보기 / 분석 비교하기 모드 토글
 *      · 분석 비교하기(5개 세트 중 2개 비교)는 아직 미구현 → 준비 중 안내
 *  - 5개 방향성 세트를 탭으로 열람 (데이터는 백엔드 연동 자리)
 *
 * 그래픽(번호 배지·이유 아이콘)은 디자인 시안에 맞춰 렌더한다.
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

function StatCard({ stat }) {
  return (
    <div className="an-stat">
      <span className="an-stat-icon-slot" aria-hidden="true" />
      <div className="an-stat-body">
        <p className="an-stat-label">{stat.label}</p>
        <strong className="an-stat-value">{stat.value}</strong>
        <span className="an-stat-caption">{stat.caption}</span>
      </div>
    </div>
  );
}

/* 선택한 방향성 세트 본문 (설명 / 주의 / 과목 적음 안내 / 카드) */
function DirectionBody({ dir }) {
  if (!dir) {
    return (
      <div className="an-empty">
        추천 결과가 아직 없어요. AI 분석이 완료되면 표시돼요.
      </div>
    );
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

function Analysis() {
  const { data, loading, error } = useAnalysisData();

  const [src, setSrc] = useState("live"); // "live"(정상) | "fallback"(기본추천)
  const [mode, setMode] = useState("base"); // "base"(기본 보기) | "compare"(분석 비교)
  const [activeDir, setActiveDir] = useState(DEFAULT_DIRECTION_ID);

  const isFallback = src === "fallback";
  const dirs = useMemo(() => data?.directions?.[src] ?? [], [data, src]);

  const activeDirObj = useMemo(
    () => dirs.find((d) => d.directionId === activeDir) ?? dirs[0] ?? null,
    [dirs, activeDir]
  );

  return (
    <div className="analysis">
      {/* 타이틀 + 분석 상태 배지 */}
      <div className="an-topbar">
        <h1 className="an-title">AI 분석</h1>
        {data?.meta && (
          <div className={`an-badge ${isFallback ? "an-badge--fallback" : ""}`}>
            <span className="an-badge-dot" aria-hidden="true" />
            <div>
              <strong>{isFallback ? "기본 추천" : "AI 분석 완료"}</strong>
              <span>{data.meta.completedAt} 기준</span>
            </div>
          </div>
        )}
      </div>

      {loading && <div className="an-status">AI 분석 결과를 불러오는 중...</div>}

      {!loading && (error || !data) && (
        <div className="an-status">
          아직 AI 분석 결과가 없어요. 분석이 완료되면 추천 결과가 여기에 표시돼요.
        </div>
      )}

      {!loading && data && (
        <>
          {/* 상태(정상/기본추천) 토글 */}
          <div className="an-seg an-seg--sm">
            <button
              type="button"
              className={src === "live" ? "on" : ""}
              onClick={() => setSrc("live")}
            >
              정상
            </button>
            <button
              type="button"
              className={src === "fallback" ? "on" : ""}
              onClick={() => setSrc("fallback")}
            >
              기본 추천
            </button>
          </div>

          {/* 보기 모드(기본 보기/분석 비교) 토글 */}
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

          {mode === "base" ? (
            <>
              {data.stats?.length > 0 && (
                <section className="an-stats">
                  {data.stats.map((s) => (
                    <StatCard key={s.key} stat={s} />
                  ))}
                </section>
              )}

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
            /* 분석 비교하기 — 5개 세트 중 2개 비교 (백엔드 미구현 → 준비 중) */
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
