import { Routes, Route, Navigate } from "react-router-dom";

import { getToken } from "../api/session";
import Layout from "../components/layout/Layout";
import Home from "../pages/Home/Home";
import Login from "../pages/Login/Login";
import Signup from "../pages/Signup/Signup";
import Onboarding from "../pages/Onboarding/Onboarding";
import Grade from "../pages/Grade/Grade";
import AnalysisHome from "../pages/AnalysisHome/AnalysisHome";
import Diagnosis from "../pages/Diagnosis/Diagnosis";
import Analysis from "../pages/Analysis/Analysis";
import MyPage from "../pages/MyPage/MyPage";

import GradeInput from "../pages/GradeInput/GradeInput";
import Graduation from "../pages/Graduation/Graduation";

/* 로그인(토큰) 안 된 상태에서 보호된 페이지 접근 시 로그인 화면으로 보낸다.
   → 앱을 처음 켜면 세션이 없으므로 제일 먼저 로그인 화면이 뜬다. */
function RequireAuth({ children }) {
    return getToken() ? children : <Navigate to="/login" replace />;
}

function AppRouter() {
    return (
    <Routes>
        {/* 로그인·회원가입은 인증 없이 접근 가능 (헤더 없는 전용 레이아웃, 자체 Sidebar 포함) */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/onboarding" element={<RequireAuth><Onboarding /></RequireAuth>} />
        <Route path="/mypage" element={<RequireAuth><MyPage /></RequireAuth>} />

        <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/" element={<Home />} />
        <Route path="/grade" element={<Grade />} />

        {/* AI 분석 섹션: 홈(랜딩) → 진단 결과 / 과목 추천(B안) */}
        <Route path="/analysis" element={<AnalysisHome />} />
        <Route path="/analysis/diagnosis" element={<Diagnosis />} />
        <Route path="/analysis/recommend" element={<Analysis />} />

        <Route path="/grade/input" element={<GradeInput />} />
        <Route path="/graduation" element={<Graduation />} />

        </Route>
    </Routes>
    );
}

export default AppRouter;