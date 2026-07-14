import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { GRADE_POINTS, CORE_AREAS_REQUIRED } from "../../constants/courses";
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

function loadSemesters() {
  try {
    const saved = JSON.parse(localStorage.getItem("passport_semesters"));
    if (Array.isArray(saved)) return saved;
  } catch {
    /* 무시 */
  }
  return [];
}

function loadRequirements() {
  try {
    const saved = JSON.parse(localStorage.getItem("passport_requirements"));
    if (saved && typeof saved === "object") return saved;
  } catch {
    /* 무시 */
  }
  return null;
}

const MAJOR_CATEGORIES = ["전공기초", "전공필수", "전공선택"];
const GE_CATEGORIES = ["교양필수", "교양선택"];

function Grade() {
  const navigate = useNavigate();

  const [semesters] = useState(loadSemesters);
  const [requirements] = useState(loadRequirements);

  const filledSemesters = semesters.filter((s) => s.courses?.length > 0);
  const hasCourses = filledSemesters.length > 0;
  const hasRequirements = requirements !== null;

  /* 기본 선택: 가장 최근(마지막) 학기 */
  const [selectedId, setSelectedId] = useState(
    () => filledSemesters[filledSemesters.length - 1]?.id ?? ""
  );
  const selectedSemester =
    filledSemesters.find((s) => s.id === selectedId) ?? filledSemesters[0];

  /* ---------------- 전체 수강 데이터 집계 (모든 학기) ---------------- */
  const allCourses = useMemo(
    () =>
      semesters
        .flatMap((s) => s.courses ?? [])
        .filter((c) => c.name?.trim() !== ""),
    [semesters]
  );

  /* ---------------- 요건별 이수 현황 ---------------- */
  const { rows, percent } = useMemo(() => {
    if (!requirements) return { rows: [], percent: 0 };

    /* F/NP 제외한 취득 기준 */
    const earned = allCourses.filter(
      (c) => c.grade !== "F" && c.grade !== "NP"
    );
    const creditBy = (cats) =>
      earned
        .filter((c) => cats.includes(c.category))
        .reduce((sum, c) => sum + Number(c.credit), 0);
    const countBy = (cats) =>
      earned.filter((c) => cats.includes(c.category)).length;

    const totalEarned = earned.reduce((sum, c) => sum + Number(c.credit), 0);
    const credits = requirements.credits ?? {};

    /* 핵심교양: 서로 다른 영역 수(중복 1회만) / 요건 4개 영역 */
    const coreAreasTaken = new Set(
      earned
        .filter((c) => c.category === "핵심교양" && c.area)
        .map((c) => c.area)
    ).size;

    /* TODO: 인증제 선택지 확정 전까지 비대상("")은 충족 처리 */
    const certEntries = Object.values(requirements.certifications ?? {});
    const certDone = certEntries.filter((v) => v === "" || v).length;

    const examText = requirements.examThesis || "-";

    const defs = [
      {
        key: "total",
        icon: CreditIcon,
        iconFill: CreditFill,
        label: "총 이수학점",
        value: totalEarned,
        target: Number(credits.total || 0),
        unit: "학점",
        barColor: "#1F3F8D",
      },
      {
        key: "major",
        icon: MajorIcon,
        iconFill: MajorFill,
        label: "전공",
        sub: "전공(전기/전필/전선)",
        value: creditBy(MAJOR_CATEGORIES),
        target: Number(credits.majorSum || 0),
        unit: "학점",
        
      },
      {
        key: "ge",
        icon: GeneralIcon,
        iconFill: GeneralFill,
        label: "교양",
        sub: "교양(교필/교선)",
        value: creditBy(GE_CATEGORIES),
        target: Number(credits.geSum || 0),
        unit: "학점",
        barColor: "#60A5FA",
      },
      {
        key: "core",
        icon: CoreIcon,
        iconFill: CoreFill,
        label: "핵심 교양",
        sub: "서로 다른 영역 (5개 중 4개)",
        value: coreAreasTaken,
        target: CORE_AREAS_REQUIRED,
        unit: "영역",
        barColor: "#2DD4BF",
      },
      {
        key: "required",
        icon: RequiredIcon,
        iconFill: RequiredFill,
        label: "필수 과목",
        value: countBy(["교양필수", "전공필수"]),
        target: null /* 요건에 목표 건수 없음 */,
        unit: "건",
        barColor: "#5EEAD4",
      },
      {
        key: "cert",
        icon: CertificationIcon,
        iconFill: CertificationFill,
        label: "졸업 인증",
        value: certDone,
        target: certEntries.length,
        unit: "항목",
        barColor: "#FDE047",
      },
      {
        key: "exam",
        icon: ThesisIcon,
        iconFill: ThesisFill,
        label: "졸업시험/논문",
        text: examText,
        value: null,
        target: null,
        done: requirements.examThesis === "해당 없음",
        barColor: "#E5E7EB",
      },
    ];

    const rows = defs.map((d) => {
      const ratio =
        d.target > 0 && d.value !== null
          ? Math.min(1, d.value / d.target)
          : null;
      const done = d.done ?? (ratio !== null && ratio >= 1);
      return { ...d, ratio, status: done ? "완료" : "진행중" };
    });

    const ratios = rows.map((r) => r.ratio).filter((r) => r !== null);
    const percent =
      ratios.length > 0
        ? Math.round((ratios.reduce((a, b) => a + b, 0) / ratios.length) * 100)
        : 0;

    return { rows, percent };
  }, [requirements, allCourses]);

  /* ---------------- 선택 학기 요약 ---------------- */
  const summary = useMemo(() => {
    const courses = (selectedSemester?.courses ?? []).filter(
      (c) => c.name?.trim() !== ""
    );
    const applied = courses.reduce((sum, c) => sum + Number(c.credit), 0);
    const earnedCredits = courses
      .filter((c) => c.grade !== "F" && c.grade !== "NP")
      .reduce((sum, c) => sum + Number(c.credit), 0);
    const graded = courses.filter((c) => c.grade in GRADE_POINTS);
    const gradedCredits = graded.reduce((sum, c) => sum + Number(c.credit), 0);
    const points = graded.reduce(
      (sum, c) => sum + GRADE_POINTS[c.grade] * Number(c.credit),
      0
    );
    const gpa = gradedCredits > 0 ? (points / gradedCredits).toFixed(2) : "-";
    return { applied, earnedCredits, gpa, courses };
  }, [selectedSemester]);

  /* ---------------- 도넛 ---------------- */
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
            {hasRequirements && (
              <button
                className="edit-link"
                onClick={() => navigate("/graduation")}
              >
                졸업 요건 수정하기 <span>›</span>
              </button>
            )}
          </div>

          {hasRequirements ? (
            <>
              <div className="donut-wrap">
                <svg viewBox="0 0 140 140" className="donut">
                  <circle
                    cx="70"
                    cy="70"
                    r={R}
                    fill="none"
                    stroke="#E8EDF5"
                    strokeWidth="14"
                  />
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
                      <span className="req-figure">
                        {row.text ??
                          (row.target !== null && row.target > 0
                            ? `${row.value} / ${row.target}${row.unit}`
                            : `${row.value}${row.unit}`)}
                      </span>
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

                    <span
                      className={`req-badge ${row.status === "완료" ? "done" : ""}`}
                    >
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
                <h3>아직 등록된 졸업 요건이 없어요.</h3>

                <p className="empty-desc">
                  우리 학교의 졸업 요건을 입력하고
                  <br />
                  충족 현황을 한눈에 확인해보세요.
                </p>

                <button onClick={() => navigate("/graduation")}>
                  졸업 요건 입력하기 →
                </button>
              </div>
            </>
          )}
        </div>

        {/* ==================== 수강 내역 ==================== */}
        <div className="grade-card">
          <div className="card-head">
            <h2>수강 내역</h2>
            {hasCourses && (
              <button
                className="edit-link"
                onClick={() => navigate("/grade/input")}
              >
                수강 내역 수정하기 <span>›</span>
              </button>
            )}
          </div>

          {hasCourses ? (
            <>
              <select
                className="semester-select"
                value={selectedSemester?.id ?? ""}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {filledSemesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <div className="hub-summary">
                <div className="hub-summary-item">
                  <span>신청 학점</span>
                  <strong>
                    {summary.applied} <small>학점</small>
                  </strong>
                </div>
                <div className="hub-summary-item">
                  <span>취득 학점</span>
                  <strong>
                    {summary.earnedCredits} <small>학점</small>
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
                  {summary.courses.map((c) => (
                    <tr key={c.id}>
                      <td className="cat">{c.category}</td>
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
              <p>학기별 수강 내역을 입력해 GPA와 졸업 진행도를 확인하세요.</p>

              <img src={CourseImage} alt="수강내역" className="card-image" />

              <div className="card-footer">
                <h3>아직 등록된 수강 내역이 없어요.</h3>

                <p className="empty-desc">
                  수강한 과목과 학점을 입력하고
                  <br />
                  학업 현황을 체계적으로 관리해보세요.
                </p>

                <button onClick={() => navigate("/grade/input")}>
                  수강 내역 입력하기 →
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Grade;
