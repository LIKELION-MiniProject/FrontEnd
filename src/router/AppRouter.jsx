import { Routes, Route } from "react-router-dom";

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

function AppRouter() {
    return (
    <Routes>
        {/* 로그인·회원가입·마이페이지는 헤더 없는 전용 레이아웃 (자체적으로 Sidebar 포함) */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/mypage" element={<MyPage />} />

        <Route element={<Layout />}>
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