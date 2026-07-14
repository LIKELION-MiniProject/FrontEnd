import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CATEGORIES,
  CORE_AREAS,
  CREDITS,
  GRADES,
  GRADE_POINTS,
} from "../../constants/courses";
import { parseCsv, rowsToCourses } from "../../utils/courseImport";
import "./GradeInput.css";

const STORAGE_KEY = "passport_semesters";

const EMPTY_COURSES = [];

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => CURRENT_YEAR - i);

function createCourse(data = {}) {
  return {
    id: crypto.randomUUID(),
    category: "전공기초",
    name: "",
    credit: 3,
    grade: "A+",
    retake: false,
    area: "", /* 핵심교양일 때만 사용 — 제n영역 (중복 판정용) */
    ...data,
  };
}

function createSemester(name) {
  return { id: crypto.randomUUID(), name, courses: [] };
}

/* "2026-1학기" → [2026, 1] : 연도·학기 순 정렬용 */
function semesterOrder(name) {
  const match = name.match(/^(\d{4})-([12])학기$/);
  return match ? Number(match[1]) * 10 + Number(match[2]) : 0;
}

function sortSemesters(semesters) {
  return [...semesters].sort(
    (a, b) => semesterOrder(a.name) - semesterOrder(b.name)
  );
}

function loadSemesters() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {
    /* 무시하고 초기값 사용 */
  }
  return [createSemester(`${CURRENT_YEAR}-1학기`)];
}

function GradeInput() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [semesters, setSemesters] = useState(loadSemesters);
  const [activeId, setActiveId] = useState(() => semesters[0].id);
  const [saveMessage, setSaveMessage] = useState("");
  const [uploadMessage, setUploadMessage] = useState(null); /* {type, text} */

  /* 학기 추가 팝오버 */
  const [showPicker, setShowPicker] = useState(false);
  const [pickYear, setPickYear] = useState(CURRENT_YEAR);
  const [pickTerm, setPickTerm] = useState(1);

  const activeSemester = semesters.find((s) => s.id === activeId);
  const courses = activeSemester ? activeSemester.courses : EMPTY_COURSES;

  /* ---------------- 요약 계산 ---------------- */
  const summary = useMemo(() => {
    const named = courses.filter((c) => c.name.trim() !== "");
    const applied = named.reduce((sum, c) => sum + Number(c.credit), 0);
    const earned = named
      .filter((c) => c.grade !== "F" && c.grade !== "NP")
      .reduce((sum, c) => sum + Number(c.credit), 0);

    const graded = named.filter((c) => c.grade in GRADE_POINTS);
    const gradedCredits = graded.reduce((sum, c) => sum + Number(c.credit), 0);
    const points = graded.reduce(
      (sum, c) => sum + GRADE_POINTS[c.grade] * Number(c.credit),
      0
    );
    const gpa = gradedCredits > 0 ? (points / gradedCredits).toFixed(2) : "-";

    return { applied, earned, gpa };
  }, [courses]);

  /* ---------------- 학기 ---------------- */
  const updateActiveSemester = (updater) => {
    setSemesters((prev) =>
      prev.map((s) =>
        s.id === activeId ? { ...s, courses: updater(s.courses) } : s
      )
    );
  };

  const handleDeleteSemester = () => {
    if (!activeSemester) return;
    const ok = window.confirm(
      `${activeSemester.name}와 입력된 과목을 모두 삭제할까요?`
    );
    if (!ok) return;

    setSemesters((prev) => {
      const rest = prev.filter((s) => s.id !== activeId);
      /* 마지막 학기를 지우면 빈 기본 학기를 새로 만든다 */
      const next =
        rest.length > 0 ? rest : [createSemester(`${CURRENT_YEAR}-1학기`)];
      setActiveId(next[0].id);
      return next;
    });
  };

  const handleConfirmAddSemester = () => {
    const name = `${pickYear}-${pickTerm}학기`;
    const existing = semesters.find((s) => s.name === name);

    if (existing) {
      setActiveId(existing.id);
      setUploadMessage({ type: "error", text: `${name}는 이미 있어요.` });
    } else {
      const semester = createSemester(name);
      setSemesters((prev) => sortSemesters([...prev, semester]));
      setActiveId(semester.id);
      setUploadMessage(null);
    }
    setShowPicker(false);
  };

  /* ---------------- 과목 ---------------- */
  const handleAddCourse = () => {
    updateActiveSemester((prev) => [...prev, createCourse()]);
  };

  const handleChangeCourse = (courseId, field, value) => {
    updateActiveSemester((prev) =>
      prev.map((c) => {
        if (c.id !== courseId) return c;
        const next = { ...c, [field]: value };
        /* 핵심교양이 아니면 영역 값 제거 */
        if (field === "category" && value !== "핵심교양") next.area = "";
        return next;
      })
    );
  };

  const handleDeleteCourse = (courseId) => {
    updateActiveSemester((prev) => prev.filter((c) => c.id !== courseId));
  };

  /* ---------------- 엑셀/CSV 업로드 ---------------- */
  const handleUploadClick = () => fileInputRef.current?.click();

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; /* 같은 파일 재선택 허용 */
    if (!file || !activeSemester) return;

    try {
      let rows;

      if (/\.csv$/i.test(file.name)) {
        rows = parseCsv(await file.text());
      } else {
        /* xlsx는 SheetJS를 CDN에서 동적 로드 (설치 불필요) */
        let XLSX;
        try {
          XLSX = await import(
            /* @vite-ignore */
            "https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs"
          );
        } catch {
          setUploadMessage({
            type: "error",
            text: "엑셀(.xlsx) 처리 모듈을 불러오지 못했어요. 인터넷 연결을 확인하거나, CSV로 저장해 올려주세요.",
          });
          return;
        }
        const workbook = XLSX.read(await file.arrayBuffer());
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      }

      const { bySemester, imported, skipped } = rowsToCourses(
        rows,
        activeSemester.name
      );

      if (imported === 0) {
        setUploadMessage({
          type: "error",
          text: "불러올 과목이 없어요. 헤더(학기·구분·과목명·학점·성적·재수강)를 확인해주세요.",
        });
        return;
      }

      setSemesters((prev) => {
        const next = [...prev];
        for (const [name, imported] of Object.entries(bySemester)) {
          const target = next.find((s) => s.name === name);
          const withIds = imported.map((c) => createCourse(c));
          if (target) {
            target.courses = [...target.courses, ...withIds];
          } else {
            next.push({ ...createSemester(name), courses: withIds });
          }
        }
        return sortSemesters(next);
      });

      setUploadMessage({
        type: "info",
        text:
          `${imported}개 과목을 불러왔어요.` +
          (skipped > 0 ? ` (형식이 맞지 않는 ${skipped}건 제외)` : ""),
      });
    } catch {
      setUploadMessage({
        type: "error",
        text: "파일을 읽지 못했어요. 파일 형식을 확인해주세요.",
      });
    }
  };

  /* ---------------- 저장 ---------------- */
  const persist = () => {
    /* 과목명이 비어 있는 행은 저장에서 제외 */
    const cleaned = semesters.map((s) => ({
      ...s,
      courses: s.courses.filter((c) => c.name.trim() !== ""),
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    return cleaned;
  };

  const handleTempSave = () => {
    persist();
    setSaveMessage("임시 저장되었습니다.");
    setTimeout(() => setSaveMessage(""), 2000);
  };

  const handleSave = () => {
    persist();
    navigate("/grade");
  };

  return (
    <div className="grade-input-page">
      <div className="page-header">
        <div className="header-left">
          <h1>수강 내역 입력</h1>
        </div>

        <div className="info-box">
          <span>ⓘ </span>
          입력하신 수강 내역은 졸업 요건 분석과 GPA 추이 시각화에 활용됩니다.
        </div>
      </div>

      <div className="input-container">
        <div className="semester-section">
          {semesters.map((s) => (
            <button
              key={s.id}
              className={`semester-btn ${s.id === activeId ? "active" : ""}`}
              onClick={() => setActiveId(s.id)}
            >
              {s.name}
            </button>
          ))}

          <div className="semester-picker-wrap">
            <button className="add-btn" onClick={() => setShowPicker((v) => !v)}>
              + 학기 추가
            </button>

            {showPicker && (
              <div className="semester-picker">
                <select
                  value={pickYear}
                  onChange={(e) => setPickYear(Number(e.target.value))}
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}년
                    </option>
                  ))}
                </select>
                <select
                  value={pickTerm}
                  onChange={(e) => setPickTerm(Number(e.target.value))}
                >
                  <option value={1}>1학기</option>
                  <option value={2}>2학기</option>
                </select>
                <button className="picker-confirm" onClick={handleConfirmAddSemester}>
                  추가
                </button>
              </div>
            )}
          </div>

          <button
            className="upload-btn"
            onClick={handleUploadClick}
            title="열 순서 자유: 학기 · 구분 · 과목명 · 학점 · 성적 · 재수강"
          >
            ⬆ 엑셀 업로드
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            hidden
            onChange={handleFileChange}
          />

          {activeSemester && (
            <span className="current-semester">
              지금 보고 있는 학기 <strong>{activeSemester.name}</strong>
            </span>
          )}
        </div>

        {uploadMessage && (
          <div className={`upload-message ${uploadMessage.type}`}>
            {uploadMessage.text}
          </div>
        )}

        <div className="summary-section">
          <div className="summary-item">
            <span>신청 학점</span>
            <h2>
              {summary.applied} <small>학점</small>
            </h2>
          </div>

          <div className="summary-item">
            <span>취득 학점</span>
            <h2>
              {summary.earned} <small>학점</small>
            </h2>
          </div>

          <div className="summary-item">
            <span>학기 GPA</span>
            <h2>
              {summary.gpa} <small>/ 4.5</small>
            </h2>
          </div>
        </div>

        <div className="table-section">
          <table className="course-table">
            <thead>
              <tr>
                <th className="col-category">구분</th>
                <th className="col-name">과목명</th>
                <th className="col-credit">학점</th>
                <th className="col-grade">성적</th>
                <th
                  className="col-retake"
                  title="재수강 과목은 이전 성적 대신 새 성적으로 계산됩니다."
                >
                  재수강 ⓘ
                </th>
                <th className="col-delete">삭제</th>
              </tr>
            </thead>
            <tbody>
              {courses.length === 0 && (
                <tr>
                  <td className="empty-row" colSpan={6}>
                    아직 입력된 과목이 없어요. 아래 [+ 과목 추가] 버튼으로
                    수강한 과목을 입력해보세요.
                  </td>
                </tr>
              )}

              {courses.map((course) => (
                <tr key={course.id}>
                  <td>
                    <select
                      value={course.category}
                      onChange={(e) =>
                        handleChangeCourse(course.id, "category", e.target.value)
                      }
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    {course.category === "핵심교양" ? (
                      <div className="core-name-cell">
                        <input
                          className="core-name-input"
                          type="text"
                          placeholder="과목명을 입력하세요"
                          value={course.name}
                          onChange={(e) =>
                            handleChangeCourse(course.id, "name", e.target.value)
                          }
                        />
                        <select
                          className="core-area-select"
                          value={course.area ?? ""}
                          onChange={(e) =>
                            handleChangeCourse(course.id, "area", e.target.value)
                          }
                        >
                          <option value="">영역 선택</option>
                          {CORE_AREAS.map((a) => (
                            <option key={a.key} value={a.key}>
                              {a.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <input
                        type="text"
                        placeholder="과목명을 입력하세요"
                        value={course.name}
                        onChange={(e) =>
                          handleChangeCourse(course.id, "name", e.target.value)
                        }
                      />
                    )}
                  </td>
                  <td>
                    <select
                      value={course.credit}
                      onChange={(e) =>
                        handleChangeCourse(
                          course.id,
                          "credit",
                          Number(e.target.value)
                        )
                      }
                    >
                      {CREDITS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      value={course.grade}
                      onChange={(e) =>
                        handleChangeCourse(course.id, "grade", e.target.value)
                      }
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="cell-center">
                    <input
                      type="checkbox"
                      checked={course.retake}
                      onChange={(e) =>
                        handleChangeCourse(course.id, "retake", e.target.checked)
                      }
                    />
                  </td>
                  <td className="cell-center">
                    <button
                      className="delete-btn"
                      aria-label="과목 삭제"
                      onClick={() => handleDeleteCourse(course.id)}
                    >
                      🗑
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <button className="add-btn add-course-btn" onClick={handleAddCourse}>
            + 과목 추가
          </button>
        </div>

        <div className="button-section">
          {saveMessage && <span className="save-message">{saveMessage}</span>}
          <button className="btn-temp" onClick={handleTempSave}>
            임시 저장
          </button>
          <button className="btn-save" onClick={handleSave}>
            저장하기
          </button>

          <button
            className="btn-delete-semester"
            onClick={handleDeleteSemester}
          >
            학기 삭제
          </button>
        </div>
      </div>
    </div>
  );
}

export default GradeInput;
