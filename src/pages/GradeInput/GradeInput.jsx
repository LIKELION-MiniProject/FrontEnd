import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCourses, createCourse, updateCourse, deleteCourse } from "../../api/courses";
import "./GradeInput.css";

/* 백엔드 계약: category 는 아래 5종만(MAJOR_BASIC 금지), grade 는 "A" 형식(A0 아님) */
const CATEGORY_OPTIONS = [
  { code: "MAJOR_REQUIRED", label: "전공필수" },
  { code: "MAJOR_ELECTIVE", label: "전공선택" },
  { code: "GE_REQUIRED", label: "교양필수" },
  { code: "GE_ELECTIVE", label: "교양선택" },
  { code: "GENERAL_ELECTIVE", label: "일반선택" },
];
const GRADE_OPTIONS = ["A+", "A", "B+", "B", "C+", "C", "D+", "D", "F", "P", "NP"];
const CREDIT_OPTIONS = [0.5, 1, 1.5, 2, 2.5, 3]; // 0.5 단위
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => CURRENT_YEAR - i);

let ROW_SEQ = 0;
const nextKey = () => `row-${Date.now()}-${ROW_SEQ++}`;

/* 서버 과목 → 편집 행 */
function toRow(c) {
  return {
    key: `id-${c.id}`,
    id: c.id,
    name: c.name ?? "",
    credit: c.credit ?? 3,
    category: CATEGORY_OPTIONS.some((o) => o.code === c.category) ? c.category : "MAJOR_REQUIRED",
    grade: GRADE_OPTIONS.includes(c.grade) ? c.grade : "A+",
    year: c.year ?? CURRENT_YEAR,
    semester: c.semester ?? 1,
    retake: Boolean(c.retake),
    saving: false,
    error: "",
  };
}

function newRow() {
  return {
    key: nextKey(),
    id: null, // 아직 서버에 없음
    name: "",
    credit: 3,
    category: "MAJOR_REQUIRED",
    grade: "A+",
    year: CURRENT_YEAR,
    semester: 1,
    retake: false,
    saving: false,
    error: "",
  };
}

function GradeInput() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [message, setMessage] = useState("");

  const reload = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await getCourses();
      /* 최근 학기 먼저 정렬 */
      const sorted = [...list].sort((a, b) =>
        a.year !== b.year ? b.year - a.year : b.semester - a.semester
      );
      setRows(sorted.map(toRow));
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
  }, []);

  const patchRow = (key, patch) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch, error: "" } : r)));

  const handleAdd = () => setRows((prev) => [newRow(), ...prev]);

  /* 개별 저장: id 있으면 PUT(전체 필드), 없으면 POST */
  const handleSaveRow = async (key) => {
    const r = rows.find((x) => x.key === key);
    if (!r) return;
    if (r.name.trim() === "") {
      patchRow(key, { error: "과목명을 입력하세요." });
      return;
    }
    const payload = {
      name: r.name.trim(),
      credit: Number(r.credit),
      category: r.category,
      grade: r.grade, // "A" 형식 (A0 아님)
      year: Number(r.year),
      semester: Number(r.semester),
      retake: Boolean(r.retake),
    };
    setRows((prev) => prev.map((x) => (x.key === key ? { ...x, saving: true, error: "" } : x)));
    try {
      if (r.id) await updateCourse(r.id, payload);
      else await createCourse(payload);
      setMessage("저장되었습니다.");
      setTimeout(() => setMessage(""), 2000);
      await reload(); // 저장 후 서버 재조회로 화면 갱신
    } catch (err) {
      setRows((prev) =>
        prev.map((x) =>
          x.key === key
            ? { ...x, saving: false, error: err?.body?.message || "저장에 실패했어요." }
            : x
        )
      );
    }
  };

  /* 개별 삭제: 서버에 있으면 DELETE(확인 후), 미저장 행이면 로컬에서만 제거 */
  const handleDeleteRow = async (key) => {
    const r = rows.find((x) => x.key === key);
    if (!r) return;
    if (!r.id) {
      setRows((prev) => prev.filter((x) => x.key !== key));
      return;
    }
    if (!window.confirm(`'${r.name}' 과목을 삭제할까요?`)) return;
    try {
      await deleteCourse(r.id);
      setMessage("삭제되었습니다.");
      setTimeout(() => setMessage(""), 2000);
      await reload();
    } catch (err) {
      patchRow(key, { error: err?.body?.message || "삭제에 실패했어요." });
    }
  };

  return (
    <div className="grade-input-page">
      <div className="page-header">
        <div className="header-left">
          <h1>수강 내역 관리</h1>
        </div>
        <div className="info-box">
          <span>ⓘ </span>
          과목별로 <strong>추가·수정·삭제</strong>가 각각 즉시 서버에 저장돼요. (행마다 저장/삭제)
        </div>
      </div>

      <div className="input-container">
        <div className="table-toolbar">
          <button className="add-btn add-course-btn" onClick={handleAdd}>
            + 과목 추가
          </button>
          <button className="btn-back" onClick={() => navigate("/grade")}>
            ← 성적으로 돌아가기
          </button>
          {message && <span className="save-message">{message}</span>}
        </div>

        {loading ? (
          <p style={{ color: "#98A2B3" }}>불러오는 중...</p>
        ) : loadError ? (
          <p style={{ color: "#D92D20" }}>
            수강 내역을 불러오지 못했어요. 로그인 상태를 확인해주세요.
          </p>
        ) : (
          <div className="table-section">
            <table className="course-table">
              <thead>
                <tr>
                  <th className="col-term">학기</th>
                  <th className="col-category">구분</th>
                  <th className="col-name">과목명</th>
                  <th className="col-credit">학점</th>
                  <th className="col-grade">성적</th>
                  <th className="col-retake">재수강</th>
                  <th className="col-manage">관리</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td className="empty-row" colSpan={7}>
                      등록된 과목이 없어요. [+ 과목 추가]로 수강 과목을 입력해보세요.
                    </td>
                  </tr>
                )}

                {rows.map((r) => (
                  <tr key={r.key}>
                    <td>
                      <div className="term-cell">
                        <select
                          value={r.year}
                          onChange={(e) => patchRow(r.key, { year: Number(e.target.value) })}
                        >
                          {YEARS.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                        <select
                          value={r.semester}
                          onChange={(e) => patchRow(r.key, { semester: Number(e.target.value) })}
                        >
                          <option value={1}>1학기</option>
                          <option value={2}>2학기</option>
                        </select>
                      </div>
                    </td>
                    <td>
                      <select
                        value={r.category}
                        onChange={(e) => patchRow(r.key, { category: e.target.value })}
                      >
                        {CATEGORY_OPTIONS.map((o) => (
                          <option key={o.code} value={o.code}>{o.label}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        placeholder="과목명을 입력하세요"
                        value={r.name}
                        onChange={(e) => patchRow(r.key, { name: e.target.value })}
                      />
                      {r.error && <span className="row-error">{r.error}</span>}
                    </td>
                    <td>
                      <select
                        value={r.credit}
                        onChange={(e) => patchRow(r.key, { credit: Number(e.target.value) })}
                      >
                        {CREDIT_OPTIONS.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        value={r.grade}
                        onChange={(e) => patchRow(r.key, { grade: e.target.value })}
                      >
                        {GRADE_OPTIONS.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </td>
                    <td className="cell-center">
                      <input
                        type="checkbox"
                        checked={r.retake}
                        onChange={(e) => patchRow(r.key, { retake: e.target.checked })}
                      />
                    </td>
                    <td className="cell-center">
                      <div className="manage-cell">
                        <button
                          className="row-save-btn"
                          onClick={() => handleSaveRow(r.key)}
                          disabled={r.saving}
                        >
                          {r.saving ? "저장 중" : r.id ? "저장" : "등록"}
                        </button>
                        <button
                          className="row-del-btn"
                          onClick={() => handleDeleteRow(r.key)}
                          aria-label="삭제"
                        >
                          🗑
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default GradeInput;
