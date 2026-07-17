import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/layout/Sidebar";
import { login, fetchMe } from "../../api/auth";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (userId.trim() === "") {
      setError("아이디(이메일)를 입력해주세요.");
      return;
    }
    if (password === "") {
      setError("비밀번호를 입력해주세요.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      /* 로그인 화면의 "아이디" 칸은 이메일을 입력받는다 (백엔드 계약: email) */
      await login(userId.trim(), password);
      const me = await fetchMe(); // profileId 확보
      navigate(me?.profileId ? "/" : "/onboarding"); // 프로필 없으면 온보딩
    } catch (err) {
      setError(
        err?.body?.message ||
          "로그인에 실패했어요. 아이디(이메일)와 비밀번호를 확인해주세요."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <Sidebar />

      <div className="login-content">
        <div className="login-band">
          <h1>로그인</h1>
        </div>

        <form className="login-card" onSubmit={handleSubmit} autoComplete="off">
          <label className="login-field">
            <span className="field-label">아이디</span>
            <input
              type="text"
              name="login-userid"
              placeholder="아이디를 입력해주세요"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              autoComplete="off"
            />
          </label>

          <label className="login-field">
            <span className="field-label">비밀번호</span>
            <input
              type="password"
              name="login-password"
              placeholder="비밀번호를 입력해주세요"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </label>

          <div className="login-links">
            {/* TODO: 아이디/비밀번호 찾기 기능 연결 */}
            <button type="button" className="link-btn">
              아이디 찾기
            </button>
            <span className="link-divider">|</span>
            <button type="button" className="link-btn">
              비밀번호 찾기
            </button>
          </div>

          {error && <p className="login-error">{error}</p>}

          <button type="submit" className="btn-login" disabled={submitting}>
            {submitting ? "로그인 중..." : "로그인"}
          </button>
          <button
            type="button"
            className="btn-signup"
            onClick={() => navigate("/signup")}
          >
            회원가입
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
