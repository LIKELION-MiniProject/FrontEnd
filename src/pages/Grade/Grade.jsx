import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDashboard } from "../../hooks/useDashboard";
import { useCourses } from "../../hooks/useCourses";
import "./Grade.css";
import GraduationImage from "../../assets/images/graduation.png";
import CourseImage from "../../assets/images/course.png";
import CreditIcon from "../../assets/icons/CreditIcon.png";
import MajorIcon from "../../assets/icons/MajorIcon.png";
import GeneralIcon from "../../assets/icons/GeneralIcon.png";
import CoreIcon from "../../assets/icons/CoreIcon.png";
import RequiredIcon from "../../assets/icons/RequiredIcon.png";
import CertificationIcon from "../../assets/icons/CertificationIcon.png";
import ThesisIcon from "../../assets/icons/ThesisIcon.png";
/* 원 안에 들어갈 글리프 (Credit은 파일명이 CredirFill.png 로 저장됨) */
import CreditFill from "../../assets/icons/CredirFill.png";
import MajorFill from "../../assets/icons/MajorFill.png";
import GeneralFill from "../../assets/icons/GeneralFill.png";
import CoreFill from "../../assets/icons/CoreFill.png";
import RequiredFill from "../../assets/icons/RequiredFill.png";
import CertificationFill from "../../assets/icons/CertificationFill.png";
import ThesisFill from "../../assets/icons/ThesisFill.png";

/* 대시보드 category.key → 아이콘/색/보조라벨 */
const CATEGORY_META = {
  totalCredits: { icon: CreditIcon, fill: CreditFill, color: "#1F3F8D" },
  major: { icon: MajorIcon, fill: MajorFill, color: "#3B82F6", sub: "전공(전기/전필/전선)" },
  liberal: { icon: GeneralIcon, fill: GeneralFill, color: "#60A5FA", sub: "교양(교필/교선)" },
  coreLiberal: { icon: CoreIcon, fill: CoreFill, color: "#2DD4BF", sub: "서로 다른 영역" },
  requiredCourse: { icon: RequiredIcon, fill: RequiredFill, color: "#5EEAD4" },
  certification: { icon: CertificationIcon, fill: CertificationFill, color: "#FDE047" },
  exam: { icon: ThesisIcon, fill: ThesisFill, color: "#E5E7EB" },
};

/* 과목 구분 영문코드 → 한글 */
const CATEGORY_KO = {
  MAJOR_BASIC: "전공기초",
  MAJOR_REQUIRED: "전공필수",
  MAJOR_ELECTIVE: "전공선택",
  GE_REQUIRED: "교양필수",
  GE_ELECTIVE: "교양선택",
  GENERAL_ELECTIVE: "일반선택",
  CORE_LIBERAL: "핵심교양",
};

/* GPA 환산 (백엔드는 "A"·"B+" 형태 · 화면 A0도 대비) · P/NP는 제외 */
const GRADE_POINTS = {
  "A+": 4.5, A: 4.0, A0: 4.0,
  "B+": 3.5, B: 3.0, B0: 3.0,
  "C+": 2.5, C: 2.0, C0: 2.0,
  "D+": 1.5, D: 1.0, D0: 1.0,
  F: 0,
};

function figureText(c) {
  if (c.current == null) return c.status === "완료" ? "충족" : "-";
  if (c.required != null && c.required > 0) {
    return `${c.current} / ${c.required}${c.unit ?? ""}`;
  }
  return `${c.current}${c.unit ?? ""}`;
}

function Grade() {
  const navigate = useNavigate();
  const { data: dash, loading: dashLoading } = useDashboard();
  const { courses, loading: coursesLoading } = useCourses();

  /* 수강 내역을 학기별로 묶고, 드롭다운 옵션을 데이터에서 생성 (최근 학기 먼저) */
  const semesters = useMemo(() => {
    const map = new Map();
    for (const c of courses) {
      const key = `${c.year}-${c.semester}`;
      if (!map.has(key)) {
        map.set(key, { key, year: c.year, semester: c.semester, label: `${c.year}-${c.semester}학기`, list: [] });
      }
      map.get(key).list.push(c);
    }
    return [...map.values()].sort((a, b) =>
      b.year !== a.year ? b.year - a.year : b.semester - a.semester
    );
  }, [courses]);

  const [selectedKey, setSelectedKey] = useState(null);
  const selected =
    semesters.find((s) => s.key === selectedKey) ?? semesters[0] ?? null;

  const summary = useMemo(() => {
    const list = selected?.list ?? [];
    const requested = list.reduce((sum, c) => sum + Number(c.credit), 0);
    const earned = list
      .filter((c) => c.grade !== "F" && c.grade !== "NP")
      .reduce((sum, c) => sum + Number(c.credit), 0);
    const graded = list.filter((c) => c.grade in GRADE_POINTS);
    const gradedCredits = graded.reduce((sum, c) => sum + Number(c.credit), 0);
    const points = graded.reduce(
      (sum, c) => sum + GRADE_POINTS[c.grade] * Number(c.credit),
      0
    );
    const gpa = gradedCredits > 0 ? (points / gradedCredits).toFixed(2) : "-";
    return { requested, earned, gpa, list };
  }, [selected]);

  if (dashLoading) {
    return (
      <div className="grade-page">
        <h1 className="page-title">성적</h1>
        <p style={{ color: "#98A2B3" }}>불러오는 중...</p>
      </div>
    );
  }

  /* ---------------- 졸업 요건 (대시보드 categories / overallProgress) ---------------- */
  const categories = Array.isArray(dash?.categories) ? dash.categories : [];
  const hasRequirements = categories.length > 0;
  const percent = dash?.overallProgress ?? 0;

  const rows = categories.map((c) => {
    const meta = CATEGORY_META[c.key] ?? {};
    const ratio =
      c.required > 0 && c.current != null ? Math.min(1, c.current / c.required) : null;
    return {
      key: c.key,
      label: c.name,
      sub: meta.sub,
      icon: meta.icon,
      iconFill: meta.fill,
      barColor: meta.color ?? "#3B82F6",
      figure: figureText(c),
      ratio,
      status: c.status,
    };
  });

  /* ---------------- 수강 내역 (전체 학기 · GET /courses) ---------------- */
  const hasCourses = semesters.length > 0;
  const R = 54;
  const CIRC = 2 * Math.PI * R;

  return (
    <div className="grade-page">
      <h1 className="page-title">성적</h1>

      <div className="card-wrapper">
        {/* ==================== 졸업 요건 ==================== */}
        <div className="grade-card">
          <div className="card-head">
            <h2>졸업 요건</h2>
          </div>

          {hasRequirements ? (
            <>
              <div className="donut-wrap">
                <svg viewBox="0 0 140 140" className="donut">
                  <circle cx="70" cy="70" r={R} fill="none" stroke="#E8EDF5" strokeWidth="14" />
                  <circle
                    cx="70"
                    cy="70"
                    r={R}
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={`${(percent / 100) * CIRC} ${CIRC}`}
                    transform="rotate(-90 70 70)"
                  />
                </svg>
                <div className="donut-center">
                  <strong>{percent}%</strong>
                  <span>전체 이수율</span>
                </div>
              </div>

              <h3 className="req-title">요건별 이수 현황</h3>

              <div className="req-list">
                {rows.map((row) => (
                  <div className="req-row" key={row.key}>
                    <span className="req-icon">
                      <img className="req-icon-bg" src={row.icon} alt="" />
                      <img className="req-icon-fill" src={row.iconFill} alt="" />
                    </span>

                    <div className="req-label">
                      <strong>{row.label}</strong>
                      {row.sub && <small>{row.sub}</small>}
                    </div>

                    <div className="req-progress">
                      <span className="req-figure">{row.figure}</span>
                      <div className="req-bar">
                        <div
                          className="req-bar-fill"
                          style={{
                            width: `${(row.ratio ?? 0) * 100}%`,
                            background: row.barColor,
                          }}
                        />
                      </div>
                    </div>

                    <span className={`req-badge ${row.status === "완료" ? "done" : ""}`}>
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <p>입력한 정보를 바탕으로 졸업 요건을 분석해드립니다.</p>
              <img src={GraduationImage} alt="졸업요건" className="card-image" />
              <div className="card-footer">
                <h3>아직 졸업 요건 정보가 없어요.</h3>
                <p className="empty-desc">
                  로그인 후 프로필을 등록하면
                  <br />
                  졸업 요건 충족 현황을 볼 수 있어요.
                </p>
                <button onClick={() => navigate("/login")}>로그인하러 가기 →</button>
              </div>
            </>
          )}
        </div>

        {/* ==================== 수강 내역 ==================== */}
        <div className="grade-card">
          <div className="card-head">
            <h2>수강 내역</h2>
            <button className="edit-link" onClick={() => navigate("/grade/input")}>
              수강 내역 수정하기 <span>›</span>
            </button>
          </div>

          {coursesLoading ? (
            <p style={{ color: "#98A2B3" }}>불러오는 중...</p>
          ) : hasCourses ? (
            <>
              <select
                className="semester-select"
                value={selected?.key ?? ""}
                onChange={(e) => setSelectedKey(e.target.value)}
              >
                {semesters.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>

              <div className="hub-summary">
                <div className="hub-summary-item">
                  <span>신청 학점</span>
                  <strong>
                    {summary.requested} <small>학점</small>
                  </strong>
                </div>
                <div className="hub-summary-item">
                  <span>취득 학점</span>
                  <strong>
                    {summary.earned} <small>학점</small>
                  </strong>
                </div>
                <div className="hub-summary-item">
                  <span>학기 GPA</span>
                  <strong className="gpa">
                    {summary.gpa} <small>/ 4.5</small>
                  </strong>
                </div>
              </div>

              <table className="hub-table">
                <thead>
                  <tr>
                    <th>구분</th>
                    <th>과목명</th>
                    <th>학점</th>
                    <th>성적</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.list.map((c) => (
                    <tr key={c.id}>
                      <td className="cat">{CATEGORY_KO[c.category] ?? c.category}</td>
                      <td className="name">{c.name}</td>
                      <td>{c.credit}</td>
                      <td className="grade">{c.grade}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <>
              <p>수강 내역이 등록되면 GPA와 졸업 진행도를 확인할 수 있어요.</p>
              <img src={CourseImage} alt="수강내역" className="card-image" />
              <div className="card-footer">
                <h3>아직 수강 내역이 없어요.</h3>
                <p className="empty-desc">
                  로그인 후 수강 내역이 등록되면
                  <br />
                  학기별 성적과 GPA를 볼 수 있어요.
                </p>
                <button onClick={() => navigate("/login")}>로그인하러 가기 →</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Grade;
