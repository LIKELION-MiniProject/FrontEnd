import { useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Sidebar from "../../components/layout/Sidebar";
import MyStamp from "../../assets/stamps/MyStamp.png";
import "./MyPage.css";

const MAJORS = ["빅데이터인공지능전공", "첨단학부"];

const GRADE_YEARS = ["1학년", "2학년", "3학년", "4학년"];
const SEMESTERS = Array.from({ length: 2 }, (_, i) => `${i + 1}학기`);
const ENROLL_STATUS = ["재학생", "휴학생", "복학 예정"];
const DOUBLE_MAJOR_TYPES = ["해당 없음", "복수전공", "융복합전공"];

const THIS_YEAR = new Date().getFullYear();
const GRAD_YEARS = Array.from({ length: 7 }, (_, i) => `${THIS_YEAR + i}년`);

/* TODO: 실제 지도교수 명단으로 교체 (임시 더미) */
const ADVISORS = ["김민준", "이서연", "박지훈", "최수아"];

const STORAGE_KEY = "passport_profile";

const EMPTY_PROFILE = {
  photo: "", /* 프로필 사진 (data URL) — 비어 있으면 이름 첫 글자 아바타 */
  studentId: "",
  gradeYear: "",
  semesterCount: "",
  enrollStatus: "재학생",
  gradYear: "",
  major: "",
  doubleMajorType: "해당 없음",
  additionalMajor: "",
  advisor: "",
};

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved === "object") return { ...EMPTY_PROFILE, ...saved };
  } catch {
    /* 무시하고 초기값 사용 */
  }
  return EMPTY_PROFILE;
}

/* 조회 모드에서 빈 값은 "-" */
const display = (value) => (value && value !== "" ? value : "-");

function MyPage() {
  const navigate = useNavigate();

  /* 로그인 전이면 로그인 화면으로 (mock 인증) */
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("passport_user"));
  } catch {
    /* 파싱 실패 시 미로그인 취급 */
  }

  const [profile, setProfile] = useState(loadProfile);
  const [draft, setDraft] = useState(profile);
  const [editing, setEditing] = useState(false);
  const fileInputRef = useRef(null);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const set = (field, value) => {
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      /* 복수전공 해제 시 추가 전공도 초기화 */
      if (field === "doubleMajorType" && value === "해당 없음") {
        next.additionalMajor = "";
      }
      return next;
    });
  };

  const handleEdit = () => {
    setDraft(profile);
    setEditing(true);
  };

  const handleSave = () => {
    /* TODO: 프로필 API(PUT /profile) 연동 — 현재는 mock */
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    setProfile(draft);
    setEditing(false);
  };

  const handleLogout = () => {
    /* TODO: 로그아웃 API 연동 시 토큰 폐기 — 현재는 mock */
    localStorage.removeItem("passport_user");
    navigate("/login", { replace: true });
  };

  /* ---------------- 프로필 사진 ---------------- */
  const handlePickPhoto = () => fileInputRef.current?.click();

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; /* 같은 파일 재선택 허용 */
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => set("photo", reader.result); /* data URL 저장 */
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => set("photo", "");

  /* 편집 중엔 draft, 조회 중엔 profile의 사진을 사용 */
  const avatarPhoto = editing ? draft.photo : profile.photo;

  const metaParts = [profile.gradeYear, profile.major].filter(Boolean);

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
                    {avatarPhoto ? (
                      <img className="avatar-img" src={avatarPhoto} alt="프로필 사진" />
                    ) : (
                      user.id.charAt(0).toUpperCase()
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
                      <button
                        type="button"
                        className="avatar-btn"
                        onClick={handlePickPhoto}
                      >
                        사진 변경
                      </button>
                      {draft.photo && (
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
                  <strong className="profile-name">{user.id}</strong>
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
                    value={draft.studentId}
                    onChange={(e) => set("studentId", e.target.value)}
                  />
                ) : (
                  <span className="field-value">{display(profile.studentId)}</span>
                )}
              </div>

              <div className="field">
                <span className="field-name">학년 / 이수학기</span>
                {editing ? (
                  <div className="field-pair">
                    <select
                      value={draft.gradeYear}
                      onChange={(e) => set("gradeYear", e.target.value)}
                    >
                      <option value="">학년을 선택하세요</option>
                      {GRADE_YEARS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                    <select
                      value={draft.semesterCount}
                      onChange={(e) => set("semesterCount", e.target.value)}
                    >
                      <option value="">이수학기를 선택하세요</option>
                      {SEMESTERS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className="field-value">
                    {profile.gradeYear || profile.semesterCount
                      ? `${display(profile.gradeYear)} / ${display(profile.semesterCount)}`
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
                        className={`radio-pill ${draft.enrollStatus === status ? "checked" : ""}`}
                      >
                        <input
                          type="radio"
                          name="enrollStatus"
                          value={status}
                          checked={draft.enrollStatus === status}
                          onChange={() => set("enrollStatus", status)}
                        />
                        {status}
                      </label>
                    ))}
                  </div>
                ) : (
                  <span className="field-value">{display(profile.enrollStatus)}</span>
                )}
              </div>

              <div className="field">
                <span className="field-name">졸업 예정 연도</span>
                {editing ? (
                  <select
                    value={draft.gradYear}
                    onChange={(e) => set("gradYear", e.target.value)}
                  >
                    <option value="">선택하세요</option>
                    {GRAD_YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                ) : (
                  <span className="field-value">{display(profile.gradYear)}</span>
                )}
              </div>
            </section>

            {/* ---------------- 전공 정보 ---------------- */}
            <section className="info-col">
              <h2>전공 정보</h2>

              <div className="field">
                <span className="field-name">학과 (전공)</span>
                {editing ? (
                  <select
                    value={draft.major}
                    onChange={(e) => set("major", e.target.value)}
                  >
                    <option value="">학과(전공)을 선택하세요</option>
                    {MAJORS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                ) : (
                  <span className="field-value">{display(profile.major)}</span>
                )}
              </div>

              <div className="field">
                <span className="field-name">복수전공 · 융복합전공 여부</span>
                {editing ? (
                  <div className="radio-group">
                    {DOUBLE_MAJOR_TYPES.map((type) => (
                      <label
                        key={type}
                        className={`radio-pill ${draft.doubleMajorType === type ? "checked" : ""}`}
                      >
                        <input
                          type="radio"
                          name="doubleMajorType"
                          value={type}
                          checked={draft.doubleMajorType === type}
                          onChange={() => set("doubleMajorType", type)}
                        />
                        {type}
                      </label>
                    ))}
                  </div>
                ) : (
                  <span className="field-value">{display(profile.doubleMajorType)}</span>
                )}
              </div>

              {(editing || profile.doubleMajorType !== "해당 없음") && (
                <div className="field">
                  <span className="field-name">추가 전공 (해당 시)</span>
                  {editing ? (
                    <select
                      value={draft.additionalMajor}
                      onChange={(e) => set("additionalMajor", e.target.value)}
                      disabled={draft.doubleMajorType === "해당 없음"}
                    >
                      <option value="">선택하세요</option>
                      {MAJORS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  ) : (
                    <span className="field-value">{display(profile.additionalMajor)}</span>
                  )}
                </div>
              )}

              <div className="field">
                <span className="field-name">지도교수</span>
                {editing ? (
                  <select
                    value={draft.advisor}
                    onChange={(e) => set("advisor", e.target.value)}
                  >
                    <option value="">선택하세요</option>
                    {ADVISORS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                ) : (
                  <span className="field-value">{display(profile.advisor)}</span>
                )}
              </div>
            </section>
          </div>

          <div className="card-actions">
            {editing ? (
              <button className="btn-primary" onClick={handleSave}>
                저장하기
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
