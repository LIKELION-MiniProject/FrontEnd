import "./StatusOverlay.css";

/**
 * 전체 화면 딤 + 중앙 카드 오버레이 (로딩 / 오류)
 *
 * props
 *  - variant : "loading" | "error"
 *  - title   : 큰 문구 (예: "AI로 분석하고 있어요")
 *  - sub     : 작은 문구 (예: "조금만 기다려주세요")
 *  - onConfirm : (error 전용) "확인" 버튼 클릭 핸들러
 */
export default function StatusOverlay({ variant = "loading", title, sub, onConfirm }) {
  const isError = variant === "error";

  return (
    <div className="status-overlay" role="dialog" aria-modal="true">
      <div className="status-card">
        {isError ? (
          <span className="status-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7.5v5" />
              <circle cx="12" cy="16.4" r="0.9" fill="currentColor" stroke="none" />
            </svg>
          </span>
        ) : (
          <span className="status-spinner" aria-hidden="true" />
        )}

        <p className="status-title">{title}</p>
        {sub && <p className="status-sub">{sub}</p>}

        {isError && (
          <button type="button" className="status-btn" onClick={onConfirm}>
            확인
          </button>
        )}
      </div>
    </div>
  );
}
