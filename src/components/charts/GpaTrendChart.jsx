import "./GpaTrendChart.css";

/**
 * 학기별 GPA 흐름 그래프 (반응형 SVG 라인 차트)
 *
 * 데이터는 전적으로 성적 페이지에 입력된 값에서 계산된다.
 * (utils/gpaTrend.js → buildGpaTrendFromLocal) 성적이 바뀌면 그래프도 바뀐다.
 *
 * props
 *  - points: [{ label: "1-1", gpa: 3.12, predicted: false }]  // 없으면 안내 문구
 *  - scale:  만점 기준(기본 4.5)
 *  - title:  카드 제목(기본 "학기별 GPA 흐름")
 *
 * 백엔드/AI 연동 시: 서버가 내려준 points 배열을 그대로 넘기면 됨.
 * predicted:true 인 포인트는 점선·반투명으로 "예측" 표시된다.
 */

/* 그래프 좌표계 (viewBox 기준, 반응형은 CSS width:100%가 담당) */
const VB_W = 760;
const VB_H = 300;
const PAD = { top: 34, right: 28, bottom: 40, left: 46 };

/* Y축 도메인: 한국식 4.5 만점 기준 하한 2.0 */
const Y_MIN = 2.0;

export default function GpaTrendChart({
  points = [],
  scale = 4.5,
  title = "학기별 GPA 흐름",
}) {
  const yMax = scale;
  const plotW = VB_W - PAD.left - PAD.right;
  const plotH = VB_H - PAD.top - PAD.bottom;

  /* Y 눈금: 2.0 ~ yMax 사이 0.5 간격 */
  const ticks = [];
  for (let v = Y_MIN; v <= yMax + 1e-9; v += 0.5) ticks.push(Number(v.toFixed(1)));

  const yOf = (gpa) => {
    const clamped = Math.min(yMax, Math.max(Y_MIN, gpa));
    const ratio = (clamped - Y_MIN) / (yMax - Y_MIN);
    return PAD.top + plotH * (1 - ratio);
  };
  const xOf = (i) => {
    if (points.length <= 1) return PAD.left + plotW / 2;
    return PAD.left + (plotW * i) / (points.length - 1);
  };

  const hasData = points.length > 0;

  return (
    <section className="gpa-chart-card">
      <h3 className="gpa-chart-title">{title}</h3>

      {hasData ? (
        <svg
          className="gpa-chart-svg"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`${title} 그래프`}
        >
          <defs>
            <linearGradient id="gpaArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5b86e5" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#5b86e5" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* 가로 눈금선 + Y축 라벨 */}
          {ticks.map((t) => {
            const y = yOf(t);
            return (
              <g key={t}>
                <line
                  className="gpa-grid-line"
                  x1={PAD.left}
                  y1={y}
                  x2={VB_W - PAD.right}
                  y2={y}
                />
                <text className="gpa-axis-label" x={PAD.left - 12} y={y + 4} textAnchor="end">
                  {t.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* 영역 채우기 (선 아래) */}
          {points.length > 1 && (
            <path
              className="gpa-area"
              fill="url(#gpaArea)"
              d={
                `M ${xOf(0)} ${yOf(points[0].gpa)} ` +
                points.map((p, i) => `L ${xOf(i)} ${yOf(p.gpa)}`).join(" ") +
                ` L ${xOf(points.length - 1)} ${PAD.top + plotH}` +
                ` L ${xOf(0)} ${PAD.top + plotH} Z`
              }
            />
          )}

          {/* 선 (실측 구간 실선 / 예측으로 진입하는 구간 점선) */}
          {points.slice(1).map((p, i) => {
            const prev = points[i];
            const dashed = p.predicted || prev.predicted;
            return (
              <line
                key={`seg-${i}`}
                className={`gpa-line ${dashed ? "gpa-line--predicted" : ""}`}
                x1={xOf(i)}
                y1={yOf(prev.gpa)}
                x2={xOf(i + 1)}
                y2={yOf(p.gpa)}
              />
            );
          })}

          {/* 포인트 + 값 라벨 + X축 라벨 */}
          {points.map((p, i) => (
            <g key={p.label + i}>
              <circle
                className={`gpa-dot ${p.predicted ? "gpa-dot--predicted" : ""}`}
                cx={xOf(i)}
                cy={yOf(p.gpa)}
                r="5"
              />
              <text
                className="gpa-value-label"
                x={xOf(i)}
                y={yOf(p.gpa) - 14}
                textAnchor="middle"
              >
                {p.gpa.toFixed(2)}
              </text>
              <text
                className="gpa-axis-label"
                x={xOf(i)}
                y={VB_H - PAD.bottom + 24}
                textAnchor="middle"
              >
                {p.label}
                {p.predicted ? "(예측)" : ""}
              </text>
            </g>
          ))}
        </svg>
      ) : (
        <div className="gpa-chart-empty">
          <p>성적 페이지에서 수강 내역을 입력하면</p>
          <p>학기별 GPA 흐름이 그래프로 그려져요.</p>
        </div>
      )}
    </section>
  );
}
