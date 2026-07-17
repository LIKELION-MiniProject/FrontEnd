import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Sidebar from "../../components/layout/Sidebar";
import { getSession, clearSession } from "../../api/session";
import { getProfile, updateProfile } from "../../api/profile";
import MyStamp from "../../assets/stamps/MyStamp.png";
import "./MyPage.css";

const MAJORS = ["빅데이터인공지능전공", "첨단학부"];
const GRADE_YEARS = ["1학년", "2학년", "3학년", "4학년"];
const SEMESTERS = ["1학기", "2학기"];
const ENROLL_STATUS = ["재학생", "휴학생", "복학 예정"];
const DOUBLE_MAJOR_TYPES = ["해당 없음", "복수전공", "융복합전공"];

const THIS_YEAR = new Date().getFullYear();
const GRAD_YEARS = Array.from({ length: 8 }, (_, i) => `${THIS_YEAR + i}년`);

/* TODO: 실제 지도교수 명단으로 교체 (임시 더미) */
const ADVISORS = ["강민수", "김민준", "이서연", "박지훈", "최수아"];

/* 학과코드 ↔ 한글 라벨 */
const DEPT_TO_LABEL = { BIGDATA_AI: "빅데이터인공지능전공" };
const LABEL_TO_DEPT = { 빅데이터인공지능전공: "BIGDATA_AI" };

const PHOTO_KEY = "passport_photo"; // 사진은 백엔드 미저장 → 로컬 보관

/* 백엔드 프로필 → 화면 폼 형태 */
function toForm(p) {
  return {
    studentId: p?.studentId ?? "",
    gradeYear: p?.grade ? `${p.grade}학년` : "",
    semesterCount: p?.currentSemester ? `${p.currentSemester}학기` : "",
    enrollStatus: p?.enrollmentStatus ?? "재학생",
    gradYear: p?.expectedGraduationYear ? `${p.expectedGraduationYear}년` : "",
    major: DEPT_TO_LABEL[p?.deptCode] ?? p?.deptCode ?? "",
    doubleMajorType: p?.doubleMajorType ?? "해당 없음",
    additionalMajor: p?.additionalMajor ?? "",
    advisor: p?.advisorProfessor ?? "",
    name: p?.name ?? "",
  };
}

/* 화면 폼 + 원본 → PATCH 전체 필드 (원본을 펼쳐 나머지 필드 보존) */
function toPayload(form, raw) {
  const num = (s) => {
    const n = parseInt(s, 10);
    return Number.isNaN(n) ? null : n;
  };
  return {
    ...raw,
    studentId: form.studentId,
    name: form.name || raw?.name,
    grade: num(form.gradeYear),
    currentSemester: num(form.semesterCount),
    enrollmentStatus: form.enrollStatus,
    expectedGraduationYear: num(form.gradYear),
    deptCode: LABEL_TO_DEPT[form.major] ?? raw?.deptCode,
    doubleMajorType: form.doubleMajorType,
    additionalMajor:
      form.doubleMajorType === "해당 없음" ? null : form.additionalMajor || null,
    advisorProfessor: form.advisor || null,
  };
}

const display = (value) => (value && value !== "" ? value : "-");

function MyPage() {
  const navigate = useNavigate();
  const session = getSession();

  const [raw, setRaw] = useState(null);
  const [form, setForm] = useState(toForm(null));
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState(() => localStorage.getItem(PHOTO_KEY) || "");
  const fileInputRef = useRef(null);

  useEffect(() => {
    let alive = true;
    getProfile()
      .then((p) => {
        if (!alive || !p) return;
        setRaw(p);
        setForm(toForm(p));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  const set = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "doubleMajorType" && value === "해당 없음") {
        next.additionalMajor = "";
      }
      return next;
    });
  };

  const handleEdit = () => {
    setForm(toForm(raw));
    setEditing(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateProfile(toPayload(form, raw));
      setRaw(updated);
      setForm(toForm(updated));
      setEditing(false);
    } catch {
      /* 저장 실패 시 편집 상태 유지 */
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    navigate("/login", { replace: true });
  };

  /* ---------------- 프로필 사진 (로컬 보관) ---------------- */
  const handlePickPhoto = () => fileInputRef.current?.click();

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(reader.result);
      localStorage.setItem(PHOTO_KEY, reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setPhoto("");
    localStorage.removeItem(PHOTO_KEY);
  };

  const displayName = raw?.name || session?.id || "학생";
  const metaParts = [form.gradeYear, form.major].filter(Boolean);

  return (
    <div className="mypage">
      <Sidebar />

      <div className="mypage-content">
        <div className="mypage-card">
          <div className="card-notch left" />
          <div className="card-notch right" />

          <div className="card-top">
            <div>
              <h1>마이 페이지</h1>
              <p className="card-subtitle">
                내 정보를 관리하고 졸업 준비를 시작하세요.
              </p>

              <div className="profile-row">
                <div className="avatar-wrap">
                  <div className="avatar">
                    {photo ? (
                      <img className="avatar-img" src={photo} alt="프로필 사진" />
                    ) : (
                      displayName.charAt(0).toUpperCase()
                    )}
                  </div>

                  {editing && (
                    <div className="avatar-actions">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={handlePhotoChange}
                      />
                      <button type="button" className="avatar-btn" onClick={handlePickPhoto}>
                        사진 변경
                      </button>
                      {photo && (
                        <button
                          type="button"
                          className="avatar-btn avatar-btn--remove"
                          onClick={handleRemovePhoto}
                        >
                          사진 없애기
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <strong className="profile-name">{displayName}</strong>
                  <div className="profile-meta">
                    {metaParts.length > 0
                      ? metaParts.map((part, i) => (
                          <span key={part}>
                            {i > 0 && <span className="meta-divider">|</span>}
                            {part}
                          </span>
                        ))
                      : "프로필을 입력해주세요"}
                  </div>
                </div>
              </div>
            </div>

            <img className="stamp" src={MyStamp} alt="" aria-hidden="true" />
          </div>

          <hr className="dashed-divider" />

          <div className="info-columns">
            {/* ---------------- 기본 정보 ---------------- */}
            <section className="info-col">
              <h2>기본 정보</h2>

              <div className="field">
                <span className="field-name">학번 또는 입학연도</span>
                {editing ? (
                  <input
                    type="text"
                    placeholder="예) 2022123456 또는 2022"
                    value={form.studentId}
                    onChange={(e) => set("studentId", e.target.value)}
                  />
                ) : (
                  <span className="field-value">{display(form.studentId)}</span>
                )}
              </div>

              <div className="field">
                <span className="field-name">학년 / 이수학기</span>
                {editing ? (
                  <div className="field-pair">
                    <select value={form.gradeYear} onChange={(e) => set("gradeYear", e.target.value)}>
                      <option value="">학년을 선택하세요</option>
                      {GRADE_YEARS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                    <select value={form.semesterCount} onChange={(e) => set("semesterCount", e.target.value)}>
                      <option value="">이수학기를 선택하세요</option>
                      {SEMESTERS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className="field-value">
                    {form.gradeYear || form.semesterCount
                      ? `${display(form.gradeYear)} / ${display(form.semesterCount)}`
                      : "-"}
                  </span>
                )}
              </div>

              <div className="field">
                <span className="field-name">재학 여부</span>
                {editing ? (
                  <div className="radio-group">
                    {ENROLL_STATUS.map((status) => (
                      <label
                        key={status}
                        className={`radio-pill ${form.enrollStatus === status ? "checked" : ""}`}
                      >
                        <input
                          type="radio"
                          name="enrollStatus"
                          value={status}
                          checked={form.enrollStatus === status}
                          onChange={() => set("enrollStatus", status)}
                        />
                        {status}
                      </label>
                    ))}
                  </div>
                ) : (
                  <span className="field-value">{display(form.enrollStatus)}</span>
                )}
              </div>

              <div className="field">
                <span className="field-name">졸업 예정 연도</span>
                {editing ? (
                  <select value={form.gradYear} onChange={(e) => set("gradYear", e.target.value)}>
                    <option value="">선택하세요</option>
                    {GRAD_YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                ) : (
                  <span className="field-value">{display(form.gradYear)}</span>
                )}
              </div>
            </section>

            {/* ---------------- 전공 정보 ---------------- */}
            <section className="info-col">
              <h2>전공 정보</h2>

              <div className="field">
                <span className="field-name">학과 (전공)</span>
                {editing ? (
                  <select value={form.major} onChange={(e) => set("major", e.target.value)}>
                    <option value="">학과(전공)을 선택하세요</option>
                    {MAJORS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                ) : (
                  <span className="field-value">{display(form.major)}</span>
                )}
              </div>

              <div className="field">
                <span className="field-name">복수전공 · 융복합전공 여부</span>
                {editing ? (
                  <div className="radio-group">
                    {DOUBLE_MAJOR_TYPES.map((type) => (
                      <label
                        key={type}
                        className={`radio-pill ${form.doubleMajorType === type ? "checked" : ""}`}
                      >
                        <input
                          type="radio"
                          name="doubleMajorType"
                          value={type}
                          checked={form.doubleMajorType === type}
                          onChange={() => set("doubleMajorType", type)}
                        />
                        {type}
                      </label>
                    ))}
                  </div>
                ) : (
                  <span className="field-value">{display(form.doubleMajorType)}</span>
                )}
              </div>

              {(editing || form.doubleMajorType !== "해당 없음") && (
                <div className="field">
                  <span className="field-name">추가 전공 (해당 시)</span>
                  {editing ? (
                    <select
                      value={form.additionalMajor}
                      onChange={(e) => set("additionalMajor", e.target.value)}
                      disabled={form.doubleMajorType === "해당 없음"}
                    >
                      <option value="">선택하세요</option>
                      {MAJORS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  ) : (
                    <span className="field-value">{display(form.additionalMajor)}</span>
                  )}
                </div>
              )}

              <div className="field">
                <span className="field-name">지도교수</span>
                {editing ? (
                  <select value={form.advisor} onChange={(e) => set("advisor", e.target.value)}>
                    <option value="">선택하세요</option>
                    {ADVISORS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                ) : (
                  <span className="field-value">{display(form.advisor)}</span>
                )}
              </div>
            </section>
          </div>

          <div className="card-actions">
            {editing ? (
              <button className="btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? "저장 중..." : "저장하기"}
              </button>
            ) : (
              <>
                <button className="btn-primary" onClick={handleEdit}>
                  수정하기
                </button>
                <button className="btn-logout" onClick={handleLogout}>
                  로그아웃
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default MyPage;
