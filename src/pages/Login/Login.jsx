import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/layout/Sidebar";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (userId.trim() === "") {
      setError("아이디를 입력해주세요.");
      return;
    }
    if (password === "") {
      setError("비밀번호를 입력해주세요.");
      return;
    }

    /* TODO: 로그인 API(POST /auth/login) 연동 — 현재는 mock */
    localStorage.setItem("passport_user", JSON.stringify({ id: userId }));
    navigate("/");
  };

  return (
    <div className="login-page">
      <Sidebar />

      <div className="login-content">
        <div className="login-band">
          <h1>로그인</h1>
        </div>

        <form className="login-card" onSubmit={handleSubmit}>
          <label className="login-field">
            <span className="field-label">아이디</span>
            <input
              type="text"
              placeholder="아이디를 입력해주세요"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            />
          </label>

          <label className="login-field">
            <span className="field-label">비밀번호</span>
            <input
              type="password"
              placeholder="비밀번호를 입력해주세요"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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

          <button type="submit" className="btn-login">
            로그인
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
