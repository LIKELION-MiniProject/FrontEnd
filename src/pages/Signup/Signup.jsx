import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/layout/Sidebar";
import { signup, login, fetchMe } from "../../api/auth";
import "./Signup.css";

const MAJORS = ["빅데이터인공지능전공", "첨단학부"];
const PHOTO_KEY = "passport_photo"; // 사진은 백엔드 미저장 → 로컬 보관

function Signup() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: "",
    birth: "",
    major: "",
    email: "",
    password: "",
  });
  const [photo, setPhoto] = useState("");
  const [agreeRequired, setAgreeRequired] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined, form: undefined }));
  };

  /* ---------------- 프로필 사진 (로컬 보관) ---------------- */
  const handlePickPhoto = () => fileInputRef.current?.click();
  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, photo: "5MB 이하 파일만 올릴 수 있어요." }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result);
    reader.readAsDataURL(file);
  };

  const validate = () => {
    const next = {};
    if (form.name.trim() === "") next.name = "이름을 입력해주세요.";
    if (form.major === "") next.major = "주전공을 선택해주세요.";
    if (form.email.trim() === "") next.email = "이메일을 입력해주세요.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = "이메일 형식을 확인해주세요.";
    if (form.password === "") next.password = "비밀번호를 입력해주세요.";
    else if (form.password.length < 8) next.password = "비밀번호는 8자 이상이에요.";
    if (!agreeRequired) next.agree = "필수 약관에 동의해주세요.";
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate();
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await signup({
        email: form.email.trim(),
        password: form.password,
        nickname: form.name.trim(),
      });

      /* 가입 성공 → 바로 로그인 */
      await login(form.email.trim(), form.password);
      const me = await fetchMe();
      if (photo) localStorage.setItem(PHOTO_KEY, photo);
      /* 가입 시 고른 전공을 로컬 보관 → 온보딩/마이페이지에서 대신 표시 */
      if (form.major) localStorage.setItem("passport_local_major", form.major);
      /* 신규 가입은 아직 프로필이 없다 → 온보딩으로 유도(프로필 생성) */
      navigate(me?.profileId ? "/" : "/onboarding");
    } catch (err) {
      const msg = err?.body?.message || "";
      if (err?.status === 409 || /이미|중복|exist/i.test(msg)) {
        setErrors({ email: "이미 등록된 이메일이에요." });
      } else {
        setErrors({ form: msg || "회원가입에 실패했어요. 잠시 후 다시 시도해주세요." });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="signup-page">
      <Sidebar />

      <div className="signup-content">
        <div className="signup-band">
          <h1>회원가입</h1>
        </div>

        <form className="signup-card" onSubmit={handleSubmit} noValidate autoComplete="off">
          {/* 이름 */}
          <div className="signup-field">
            <label className="signup-label">이름 <em>*</em></label>
            <input
              type="text"
              name="signup-name"
              placeholder="이름을 입력해주세요"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              autoComplete="off"
            />
            {errors.name && <p className="signup-error">{errors.name}</p>}
          </div>

          {/* 프로필 사진 */}
          <div className="signup-field">
            <label className="signup-label">프로필 사진 <em>*</em></label>
            <div className="signup-photo">
              <div className="signup-photo-preview">
                {photo ? (
                  <img src={photo} alt="프로필 사진" />
                ) : (
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#9AA6BD" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                )}
              </div>
              <div className="signup-photo-side">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  hidden
                  onChange={handlePhotoChange}
                />
                <button type="button" className="signup-upload-btn" onClick={handlePickPhoto}>
                  사진 업로드
                </button>
                <span className="signup-hint">JPG, PNG 파일 (최대 5MB)</span>
              </div>
            </div>
            {errors.photo && <p className="signup-error">{errors.photo}</p>}
          </div>

          {/* 생년월일 */}
          <div className="signup-field">
            <label className="signup-label">생년월일 <em>*</em></label>
            <input
              type="date"
              value={form.birth}
              onChange={(e) => set("birth", e.target.value)}
            />
          </div>

          {/* 주전공 */}
          <div className="signup-field">
            <label className="signup-label">주전공 <em>*</em></label>
            <select value={form.major} onChange={(e) => set("major", e.target.value)}>
              <option value="">주전공을 선택해주세요</option>
              {MAJORS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            {errors.major && <p className="signup-error">{errors.major}</p>}
          </div>

          <hr className="signup-divider" />

          {/* 이메일 */}
          <div className="signup-field">
            <label className="signup-label">이메일 <em>*</em></label>
            <input
              type="email"
              name="signup-email"
              placeholder="학교 이메일을 입력해주세요"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              autoComplete="off"
            />
            {errors.email && <p className="signup-error">{errors.email}</p>}
          </div>

          {/* 비밀번호 */}
          <div className="signup-field">
            <label className="signup-label">비밀번호 <em>*</em></label>
            <input
              type="password"
              name="signup-password"
              placeholder="비밀번호를 입력해주세요"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              autoComplete="new-password"
            />
            {errors.password && <p className="signup-error">{errors.password}</p>}
          </div>

          <hr className="signup-divider" />

          {/* 개인정보 동의 */}
          <div className="signup-field">
            <label className="signup-label">개인정보 수집 및 이용 동의 <em>*</em></label>

            <label className="signup-agree-all">
              <input
                type="checkbox"
                checked={agreeRequired}
                onChange={(e) => {
                  setAgreeRequired(e.target.checked);
                  setErrors((prev) => ({ ...prev, agree: undefined }));
                }}
              />
              전체 동의
            </label>

            <div className="signup-agree-item">
              <label>
                <input
                  type="checkbox"
                  checked={agreeRequired}
                  onChange={(e) => {
                    setAgreeRequired(e.target.checked);
                    setErrors((prev) => ({ ...prev, agree: undefined }));
                  }}
                />
                (필수) 개인정보 수집 및 이용 동의
              </label>
              <button type="button" className="signup-detail-btn">자세히보기 ›</button>
            </div>
            {errors.agree && <p className="signup-error">{errors.agree}</p>}
            <p className="signup-agree-note">
              동의를 거부할 권리가 있으며, 동의 거부 시 서비스 이용이 제한될 수 있습니다.
            </p>
          </div>

          {errors.form && <p className="signup-error signup-error--center">{errors.form}</p>}

          <button type="submit" className="btn-signup-submit" disabled={submitting}>
            {submitting ? "가입 중..." : "회원가입"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Signup;
