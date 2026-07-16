import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/layout/Sidebar";
import { createProfile } from "../../api/profile";
import { getSession } from "../../api/session";
import { DEPARTMENTS, deptLabelToCode } from "../../constants/departments";
import "./Onboarding.css";

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => CURRENT_YEAR - i);

/**
 * 프로필 온보딩
 * - 회원가입/로그인 후 profileId 가 없으면(=프로필 미생성) 이 화면으로 유도된다.
 * - POST /profiles 로 프로필을 만들면 성적·진단 등 profileId 기반 기능을 쓸 수 있다.
 * - 이름/주전공은 회원가입 때 입력한 값을 미리 채운다(세션 nickname · 로컬 저장 전공).
 */
function Onboarding() {
  const navigate = useNavigate();
  const session = getSession();

  const [form, setForm] = useState({
    name: session?.id ?? "",
    deptCode:
      deptLabelToCode(localStorage.getItem("passport_local_major")) ||
      DEPARTMENTS[0].code,
    studentId: "",
    admissionYear: CURRENT_YEAR,
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.name.trim() === "") return setError("이름을 입력해주세요.");
    if (!form.deptCode) return setError("주전공을 선택해주세요.");
    if (form.studentId.trim() === "") return setError("학번을 입력해주세요.");

    setError("");
    setSubmitting(true);
    try {
      await createProfile({
        deptCode: form.deptCode,
        studentId: form.studentId.trim(),
        admissionYear: Number(form.admissionYear),
        name: form.name.trim(),
      });
      navigate("/"); // profileId 저장됨 → 성적 등 기능 사용 가능
    } catch (err) {
      setError(
        err?.body?.message || "프로필 등록에 실패했어요. 잠시 후 다시 시도해주세요."
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="onboarding-page">
      <Sidebar />

      <div className="onboarding-content">
        <div className="onboarding-band">
          <h1>프로필 등록</h1>
          <p>졸업 요건·성적 분석을 위해 학적 정보를 입력해주세요.</p>
        </div>

        <form className="onboarding-card" onSubmit={handleSubmit}>
          <label className="onboarding-field">
            <span className="field-label">이름</span>
            <input
              type="text"
              placeholder="이름을 입력해주세요"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </label>

          <label className="onboarding-field">
            <span className="field-label">주전공</span>
            <select
              value={form.deptCode}
              onChange={(e) => set("deptCode", e.target.value)}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>

          <label className="onboarding-field">
            <span className="field-label">학번</span>
            <input
              type="text"
              inputMode="numeric"
              placeholder="예: 20250001"
              value={form.studentId}
              onChange={(e) => set("studentId", e.target.value)}
            />
          </label>

          <label className="onboarding-field">
            <span className="field-label">입학연도</span>
            <select
              value={form.admissionYear}
              onChange={(e) => set("admissionYear", Number(e.target.value))}
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>

          {error && <p className="onboarding-error">{error}</p>}

          <button type="submit" className="btn-onboarding" disabled={submitting}>
            {submitting ? "등록 중..." : "프로필 등록하고 시작하기"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Onboarding;
