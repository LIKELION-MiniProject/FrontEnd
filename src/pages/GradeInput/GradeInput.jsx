import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCourses, createCourse, updateCourse, deleteCourse } from "../../api/courses";
import { CATEGORIES, CREDITS, GRADES, GRADE_POINTS } from "../../constants/courses";
import { parseCsv, rowsToCourses } from "../../utils/courseImport";
import "./GradeInput.css";

/*
 * 수강 내역 입력 (학기별 편집 · 백엔드 연동)
 *
 * 화면 표현은 한글 구분 / A0 성적 형식을 쓰고,
 * 저장 시 백엔드 계약(영문 구분코드 · "A" 성적)으로 변환한다.
 *   - 구분:  한글 ↔ 영문코드            (CODE_TO_KO / KO_TO_CODE)
 *   - 성적:  A0/B0/C0/D0 ↔ A/B/C/D      (그 외 A+/F/P/NP 등은 그대로)
 * 저장(저장하기)은 일괄 반영: 서버 스냅샷과 비교해
 *   새 행 → POST, 바뀐 행 → PUT, 지운 행 → DELETE.
 * (백엔드에 일괄 저장 엔드포인트가 없어 개별 CRUD를 합성)
 */

/* 구분: 백엔드 영문코드 ↔ 화면 한글 (전공기초·핵심교양 포함 7종) */
const CODE_TO_KO = {
  MAJOR_BASIC: "전공기초",
  MAJOR_REQUIRED: "전공필수",
  MAJOR_ELECTIVE: "전공선택",
  GE_REQUIRED: "교양필수",
  GE_ELECTIVE: "교양선택",
  CORE_LIBERAL: "핵심교양",
  GENERAL_ELECTIVE: "일반선택",
};
const KO_TO_CODE = Object.fromEntries(
  Object.entries(CODE_TO_KO).map(([code, ko]) => [ko, code])
);
const toKoCategory = (code) => CODE_TO_KO[code] ?? "일반선택";
const toApiCategory = (ko) => KO_TO_CODE[ko] ?? "GENERAL_ELECTIVE";

/* 성적: 화면 A0 형식 ↔ 백엔드 "A" 형식 ("A0" 보내면 400) */
const GRADE_API_TO_DISPLAY = { A: "A0", B: "B0", C: "C0", D: "D0" };
const GRADE_DISPLAY_TO_API = { A0: "A", B0: "B", C0: "C", D0: "D" };
const toDisplayGrade = (g) => GRADE_API_TO_DISPLAY[g] ?? g;
const toApiGrade = (g) => GRADE_DISPLAY_TO_API[g] ?? g;
/* 서버가 "A"로 주든 "A0"로 주든 스냅샷은 항상 API형("A")으로 정규화 → 불필요한 PUT 방지 */
const normalizeApiGrade = (g) => toApiGrade(toDisplayGrade(g));

const DRAFT_KEY = "passport_grade_draft";

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => CURRENT_YEAR - i);

/* 안정된 빈 배열 참조 (선택 학기가 없을 때 useMemo 재계산 방지) */
const EMPTY_COURSES = [];

function loadDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY));
    if (saved && Array.isArray(saved.semesters) && saved.semesters.length > 0) {
      return saved;
    }
  } catch {
    /* 무시 */
  }
  return null;
}

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `k-${Date.now()}-${Math.random().toString(16).slice(2)}`;

/* 서버 값에 반음(0.5) 학점이 있으면 옵션에 끼워 넣어 select 공백 방지 */
const creditOptionsFor = (v) =>
  CREDITS.includes(Number(v)) ? CREDITS : [...CREDITS, Number(v)].sort((a, b) => a - b);

/* 새 편집 행 (아직 서버에 없음) */
function makeRow(data = {}) {
  return {
    key: uid(),
    serverId: null,
    category: "전공기초",
    name: "",
    credit: 3,
    grade: "A+",
    retake: false,
    ...data,
  };
}

function makeSemester(year, semester) {
  return { id: uid(), year, semester, name: `${year}-${semester}학기`, courses: [] };
}

/* "2026-1학기" → { year, semester } */
function parseSemesterName(name) {
  const m = String(name ?? "").match(/^(\d{4})-([12])학기$/);
  return m ? { year: Number(m[1]), semester: Number(m[2]) } : null;
}

/* 서버 과목 목록 → 학기별 편집 구조 (최근 학기 먼저) */
function buildSemesters(list) {
  const map = new Map();
  for (const c of list) {
    const key = `${c.year}-${c.semester}`;
    if (!map.has(key)) map.set(key, makeSemester(c.year, c.semester));
    map.get(key).courses.push({
      key: `srv-${c.id}`,
      serverId: c.id,
      category: toKoCategory(c.category),
      name: c.name ?? "",
      credit: c.credit ?? 3,
      grade: toDisplayGrade(c.grade),
      retake: Boolean(c.retake),
    });
  }
  return [...map.values()].sort((a, b) =>
    b.year !== a.year ? b.year - a.year : b.semester - a.semester
  );
}

/* serverId → 저장 시 비교용 스냅샷(API형) */
function buildSnapshot(list) {
  const snap = {};
  for (const c of list) {
    snap[c.id] = {
      name: c.name ?? "",
      credit: Number(c.credit ?? 0),
      category: c.category,
      grade: normalizeApiGrade(c.grade),
      year: Number(c.year),
      semester: Number(c.semester),
      retake: Boolean(c.retake),
    };
  }
  return snap;
}

function isChanged(snap, p) {
  return (
    snap.name !== p.name ||
    Number(snap.credit) !== p.credit ||
    snap.category !== p.category ||
    snap.grade !== p.grade ||
    Number(snap.year) !== p.year ||
    Number(snap.semester) !== p.semester ||
    Boolean(snap.retake) !== p.retake
  );
}

function GradeInput() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const snapshotRef = useRef({});

  const [semesters, setSemesters] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [deletedIds, setDeletedIds] = useState(() => new Set());

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [uploadMessage, setUploadMessage] = useState(null); /* {type, text} */
  const [draft, setDraft] = useState(loadDraft); /* 임시 저장본 복원 배너용 */

  /* 학기 추가 팝오버 */
  const [showPicker, setShowPicker] = useState(false);
  const [pickYear, setPickYear] = useState(CURRENT_YEAR);
  const [pickTerm, setPickTerm] = useState(1);

  const reload = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await getCourses();
      snapshotRef.current = buildSnapshot(list);
      const built = buildSemesters(list);
      const seeded = built.length > 0 ? built : [makeSemester(CURRENT_YEAR, 1)];
      setSemesters(seeded);
      setActiveId(seeded[0].id);
      setDeletedIds(new Set());
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  };

  /* 최초 로드: 이펙트 내 동기 setState를 피하려 async IIFE 사용 (초기 loading=true) */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const list = await getCourses();
        if (!alive) return;
        snapshotRef.current = buildSnapshot(list);
        const built = buildSemesters(list);
        const seeded = built.length > 0 ? built : [makeSemester(CURRENT_YEAR, 1)];
        setSemesters(seeded);
        setActiveId(seeded[0].id);
      } catch (err) {
        if (alive) setLoadError(err);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const activeSemester = semesters.find((s) => s.id === activeId) ?? null;
  const courses = activeSemester ? activeSemester.courses : EMPTY_COURSES;

  /* ---------------- 요약 (선택 학기) ---------------- */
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
  const updateActiveSemester = (updater) =>
    setSemesters((prev) =>
      prev.map((s) => (s.id === activeId ? { ...s, courses: updater(s.courses) } : s))
    );

  const handleConfirmAddSemester = () => {
    const existing = semesters.find(
      (s) => s.year === pickYear && s.semester === pickTerm
    );
    if (existing) {
      setActiveId(existing.id);
      setUploadMessage({ type: "error", text: `${existing.name}는 이미 있어요.` });
    } else {
      const semester = makeSemester(pickYear, pickTerm);
      setSemesters((prev) =>
        [...prev, semester].sort((a, b) =>
          b.year !== a.year ? b.year - a.year : b.semester - a.semester
        )
      );
      setActiveId(semester.id);
      setUploadMessage(null);
    }
    setShowPicker(false);
  };

  const handleDeleteSemester = () => {
    if (!activeSemester) return;
    if (!window.confirm(`${activeSemester.name}와 입력된 과목을 모두 삭제할까요?`)) return;

    /* 서버에 저장돼 있던 과목은 저장 시 DELETE 되도록 표시 */
    const serverIds = activeSemester.courses.map((c) => c.serverId).filter(Boolean);
    if (serverIds.length > 0) {
      setDeletedIds((prev) => new Set([...prev, ...serverIds]));
    }
    setSemesters((prev) => {
      const rest = prev.filter((s) => s.id !== activeId);
      const next = rest.length > 0 ? rest : [makeSemester(CURRENT_YEAR, 1)];
      setActiveId(next[0].id);
      return next;
    });
  };

  /* ---------------- 과목 ---------------- */
  const handleAddCourse = () => updateActiveSemester((prev) => [...prev, makeRow()]);

  const handleChangeCourse = (rowKey, field, value) =>
    updateActiveSemester((prev) =>
      prev.map((c) => (c.key === rowKey ? { ...c, [field]: value } : c))
    );

  const handleDeleteCourse = (rowKey) => {
    const row = courses.find((c) => c.key === rowKey);
    if (row?.serverId) {
      setDeletedIds((prev) => new Set([...prev, row.serverId]));
    }
    updateActiveSemester((prev) => prev.filter((c) => c.key !== rowKey));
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

      const { bySemester, imported, skipped } = rowsToCourses(rows, activeSemester.name);
      if (imported === 0) {
        setUploadMessage({
          type: "error",
          text: "불러올 과목이 없어요. 헤더(학기·구분·과목명·학점·성적·재수강)를 확인해주세요.",
        });
        return;
      }

      setSemesters((prev) => {
        /* 기존 학기 객체를 복제해서 다룬다 (updater는 순수해야 함 — StrictMode 이중 호출 시 중복 방지) */
        const next = prev.map((s) => ({ ...s, courses: [...s.courses] }));
        for (const [name, list] of Object.entries(bySemester)) {
          const withRows = list.map((c) => makeRow(c)); /* 한글구분·A0성적 그대로 */
          let target = next.find((s) => s.name === name);
          if (!target) {
            const parsed = parseSemesterName(name) ?? { year: CURRENT_YEAR, semester: 1 };
            target = makeSemester(parsed.year, parsed.semester);
            next.push(target);
          }
          target.courses = [...target.courses, ...withRows];
        }
        return next.sort((a, b) =>
          b.year !== a.year ? b.year - a.year : b.semester - a.semester
        );
      });

      setUploadMessage({
        type: "info",
        text:
          `${imported}개 과목을 불러왔어요.` +
          (skipped > 0 ? ` (형식이 맞지 않는 ${skipped}건 제외)` : "") +
          " [저장하기]를 눌러야 서버에 반영돼요.",
      });
    } catch {
      setUploadMessage({ type: "error", text: "파일을 읽지 못했어요. 파일 형식을 확인해주세요." });
    }
  };

  /* ---------------- 임시 저장 (localStorage 드래프트) ---------------- */
  const handleTempSave = () => {
    const payload = {
      savedAt: Date.now(),
      semesters,
      deletedIds: [...deletedIds],
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    setDraft(null); /* 방금 저장했으니 복원 배너는 감춤 */
    setSaveMessage("임시 저장되었습니다.");
    setTimeout(() => setSaveMessage(""), 2000);
  };

  const handleRestoreDraft = () => {
    if (!draft) return;
    setSemesters(draft.semesters);
    setDeletedIds(new Set(draft.deletedIds ?? []));
    setActiveId(draft.semesters[0]?.id ?? null);
    setDraft(null);
    setUploadMessage(null);
  };

  const handleDiscardDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setDraft(null);
  };

  /* ---------------- 저장하기 (서버 일괄 반영) ---------------- */
  const handleSave = async () => {
    setSaving(true);
    setSaveMessage("");

    const toDelete = new Set(deletedIds);
    const ops = [];

    for (const s of semesters) {
      for (const c of s.courses) {
        if (c.name.trim() === "") {
          /* 이름을 지운 서버 과목은 삭제로 처리 */
          if (c.serverId) toDelete.add(c.serverId);
          continue;
        }
        const payload = {
          name: c.name.trim(),
          credit: Number(c.credit),
          category: toApiCategory(c.category),
          grade: toApiGrade(c.grade),
          year: s.year,
          semester: s.semester,
          retake: Boolean(c.retake),
        };
        if (!c.serverId) {
          ops.push(() => createCourse(payload));
        } else {
          const snap = snapshotRef.current[c.serverId];
          if (!snap || isChanged(snap, payload)) {
            ops.push(() => updateCourse(c.serverId, payload));
          }
        }
      }
    }
    for (const id of toDelete) ops.push(() => deleteCourse(id));

    if (ops.length === 0) {
      setSaving(false);
      localStorage.removeItem(DRAFT_KEY);
      navigate("/grade");
      return;
    }

    const results = await Promise.allSettled(ops.map((fn) => fn()));
    const failed = results.filter((r) => r.status === "rejected");
    setSaving(false);

    if (failed.length > 0) {
      const first = failed[0].reason;
      setSaveMessage(
        `${failed.length}건 저장 실패: ${first?.body?.message || first?.message || "다시 시도해 주세요."}`
      );
      /* 성공분을 화면에 반영하려면 재조회 (부분 성공 대비) */
      await reload();
      return;
    }

    localStorage.removeItem(DRAFT_KEY);
    navigate("/grade");
  };

  /* ---------------- 렌더 ---------------- */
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

      {draft && (
        <div className="draft-banner">
          <span>
            임시 저장된 수강 내역이 있어요.
            <small> ({new Date(draft.savedAt).toLocaleString()})</small>
          </span>
          <div className="draft-banner-actions">
            <button className="draft-restore" onClick={handleRestoreDraft}>
              불러오기
            </button>
            <button className="draft-discard" onClick={handleDiscardDraft}>
              삭제
            </button>
          </div>
        </div>
      )}

      <div className="input-container">
        {loading ? (
          <p style={{ color: "#98A2B3" }}>불러오는 중...</p>
        ) : loadError ? (
          <p style={{ color: "#D92D20" }}>
            수강 내역을 불러오지 못했어요. 로그인 상태를 확인해주세요.
          </p>
        ) : (
          <>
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
                        아직 입력된 과목이 없어요. 아래 [+ 과목 추가] 버튼으로 수강한 과목을
                        입력해보세요.
                      </td>
                    </tr>
                  )}

                  {courses.map((course) => (
                    <tr key={course.key}>
                      <td>
                        <select
                          value={course.category}
                          onChange={(e) =>
                            handleChangeCourse(course.key, "category", e.target.value)
                          }
                        >
                          {CATEGORIES.filter((c) => c !== "핵심교양").map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="text"
                          placeholder="과목명을 입력하세요"
                          value={course.name}
                          onChange={(e) =>
                            handleChangeCourse(course.key, "name", e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <select
                          value={course.credit}
                          onChange={(e) =>
                            handleChangeCourse(course.key, "credit", Number(e.target.value))
                          }
                        >
                          {creditOptionsFor(course.credit).map((c) => (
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
                            handleChangeCourse(course.key, "grade", e.target.value)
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
                            handleChangeCourse(course.key, "retake", e.target.checked)
                          }
                        />
                      </td>
                      <td className="cell-center">
                        <button
                          className="delete-btn"
                          aria-label="과목 삭제"
                          onClick={() => handleDeleteCourse(course.key)}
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
              <button className="btn-temp" onClick={handleTempSave} disabled={saving}>
                임시 저장
              </button>
              <button className="btn-save" onClick={handleSave} disabled={saving}>
                {saving ? "저장 중..." : "저장하기"}
              </button>

              <button
                className="btn-delete-semester"
                onClick={handleDeleteSemester}
                disabled={saving}
              >
                학기 삭제
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default GradeInput;
