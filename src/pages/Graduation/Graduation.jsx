import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Graduation.css";
import CPR from "../../assets/icons/CPR.png";
import Forign from "../../assets/icons/Forign.png";
import SocialService from "../../assets/icons/SocialService.png";
import information from "../../assets/icons/information.png";

const STORAGE_KEY = "passport_requirements";

/* 1. 졸업요구학점 — 왼쪽 열 */
const CREDIT_FIELDS_LEFT = [
  ["total", "총이수학점"],
  ["majorRequired", "전공필수"],
  ["majorElective", "전공선택"],
  ["majorBasic", "전공기초"],
  ["geRequired", "교양필수"],
  ["geElective", "교양선택"],
  ["majorSum", "전공합계"],
  ["geSum", "교양합계"],
];

/* 1. 졸업요구학점 — 오른쪽 열 */
const CREDIT_FIELDS_RIGHT = [
  ["teaching", "교직"],
  ["general", "일반선택"],
  ["external", "외부인정학점"],
  ["doubleMajor", "복수전공"],
  ["minor", "부전공"],
  ["linked", "연계전공"],
  ["convergence", "융합전공"],
];

/* 2. 필수교과목 이수 (중복 선택 가능) */
const REQUIRED_COURSE_OPTIONS = [
  ["gyoPil", "교필 이수"],
  ["jeonPil", "전필 이수"],
];

/* 3. 핵심교양 영역 */
const CORE_AREAS = [
  ["언어와문학", "제1영역"],
  ["역사와철학", "제2영역"],
  ["사회와경제", "제3영역"],
  ["생명과과학", "제4영역"],
  ["예술과체육", "제5영역"],
];

/* 4. 졸업인증제 분야 */
const CERT_FIELDS = [
  ["foreignCert", "외국어분야 (자격증)", <img src={Forign} alt="" />],
  ["infoProc", "정보처리분야", <img src={information} alt="" />],
  ["cpr", "심폐소생술분야", <img src={CPR} alt="" />],
  ["volunteer", "사회봉사분야", <img src={SocialService} alt="" />],
  ["foreignNoncur", "외국어분야 (비교과)", <img src={Forign} alt="" />],
];

/* 5. 졸업시험/논문 (단일 선택) */
const EXAM_OPTIONS = ["졸업시험 통과 필요", "둘 중 하나", "논문 통과 필요", "해당 없음"];

const EMPTY_FORM = {
  credits: Object.fromEntries(
    [...CREDIT_FIELDS_LEFT, ...CREDIT_FIELDS_RIGHT].map(([key]) => [key, ""])
  ),
  requiredCourses: { gyoPil: false, jeonPil: false },
  requiredCourseCount: "" /* 필수과목 총 건수 — 홈 스탬프 목표치로 사용 */,
  coreAreas: CORE_AREAS.map(([area, sub]) => ({
    area,
    sub,
    count: "",
    credit: "",
  })),
  certifications: Object.fromEntries(CERT_FIELDS.map(([key]) => [key, ""])),
  examThesis: "졸업시험 통과 필요",
};

function loadForm() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved === "object") {
      return {
        ...EMPTY_FORM,
        ...saved,
        credits: { ...EMPTY_FORM.credits, ...saved.credits },
        requiredCourses: {
          ...EMPTY_FORM.requiredCourses,
          ...saved.requiredCourses,
        },
        coreAreas: EMPTY_FORM.coreAreas.map((base, i) => ({
          ...base,
          ...(saved.coreAreas?.[i] ?? {}),
        })),
        certifications: {
          ...EMPTY_FORM.certifications,
          ...saved.certifications,
        },
      };
    }
  } catch {
    /* 무시하고 초기값 사용 */
  }
  return EMPTY_FORM;
}

const onlyDigits = (value) => value.replace(/\D/g, "");

/* 빈 문자열은 0으로 반환 */
const toNumber = (value) => Number(value || 0);

function Graduation() {
  const navigate = useNavigate();

  const [form, setForm] = useState(loadForm);
  const [saveMessage, setSaveMessage] = useState("");

  const setCredit = (key, value) => {
    setForm((prev) => ({
      ...prev,
      credits: { ...prev.credits, [key]: onlyDigits(value) },
    }));
  };

  const toggleRequiredCourse = (key) => {
    setForm((prev) => ({
      ...prev,
      requiredCourses: {
        ...prev.requiredCourses,
        [key]: !prev.requiredCourses[key],
      },
    }));
  };

  const setCoreArea = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      coreAreas: prev.coreAreas.map((area, i) =>
        i === index ? { ...area, [field]: onlyDigits(value) } : area
      ),
    }));
  };

  const setCertification = (key, value) => {
    setForm((prev) => ({
      ...prev,
      certifications: { ...prev.certifications, [key]: value },
    }));
  };

  /* ---------------- 저장 ---------------- */
  const buildPayload = () => ({
    ...form,
    requiredCourseCount: toNumber(form.requiredCourseCount),
    credits: Object.fromEntries(
      Object.entries(form.credits).map(([key, value]) => [key, toNumber(value)])
    ),
    coreAreas: form.coreAreas.map((area) => ({
      ...area,
      count: toNumber(area.count),
      credit: toNumber(area.credit),
    })),
  });

  const handleTempSave = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buildPayload()));
    setSaveMessage("임시 저장되었습니다.");
    setTimeout(() => setSaveMessage(""), 2000);
  };

  const handleSave = () => {
    /* TODO: 졸업요건 API(Requirement) 연동 — 현재는 mock */
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buildPayload()));
    navigate("/grade");
  };

  return (
    <div className="graduation-page">
      <div className="page-header">
        <div className="header-left">
          <h1>졸업 요건 입력</h1>
        </div>

        <div className="info-box">
          <span>ⓘ </span>
          <strong>입력한 요건은 이후 졸업 현황 분석에 사용됩니다.</strong>
          <br />
          정확한 분석을 위해 학과의 공식 졸업 규정을 기준으로 입력해주세요.
        </div>
      </div>

      <div className="grad-row">
        {/* ---------------- 1. 졸업요구학점 ---------------- */}
        <section className="grad-card card-credits">
          <h2>1. 졸업요구학점 / 이수</h2>

          <div className="credit-columns">
            {[CREDIT_FIELDS_LEFT, CREDIT_FIELDS_RIGHT].map((fields, col) => (
              <div className="credit-col" key={col}>
                <div className="credit-head">
                  <span>구분</span>
                  <span>이수 기준(학점)</span>
                </div>
                {fields.map(([key, label]) => (
                  <div className="credit-field" key={key}>
                    <span className="credit-label">· {label}</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={form.credits[key]}
                      onChange={(e) => setCredit(key, e.target.value)}
                    />
                    <span className="credit-unit">학점</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* ---------------- 2. 필수교과목 이수 (중복 선택 가능) ---------------- */}
        <section className="grad-card card-required">
          <h2>2. 필수교과목 이수</h2>

          {REQUIRED_COURSE_OPTIONS.map(([key, label]) => (
            <label
              key={key}
              className={`check-card ${form.requiredCourses[key] ? "checked" : ""}`}
            >
              <input
                type="checkbox"
                checked={form.requiredCourses[key]}
                onChange={() => toggleRequiredCourse(key)}
              />
              {label}
            </label>
          ))}

          <div className="required-count-field">
            <span className="credit-label">· 필수과목 총 건수</span>
            <input
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={form.requiredCourseCount}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  requiredCourseCount: onlyDigits(e.target.value),
                }))
              }
            />
            <span className="credit-unit">건</span>
          </div>
        </section>

        {/* ---------------- 3. 핵심교양 이수 ---------------- */}
        <section className="grad-card card-core">
          <h2>3. 핵심교양 이수</h2>

          <div className="core-head">
            <span>영역</span>
            <span>과목 수</span>
            <span>학점</span>
          </div>

          {form.coreAreas.map((area, i) => (
            <div className="core-row" key={area.area}>
              <div className="core-area">
                <strong>{area.area}</strong>
                <small>({area.sub})</small>
              </div>
              <div className="core-input">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={area.count}
                  onChange={(e) => setCoreArea(i, "count", e.target.value)}
                />
                <span>과목</span>
              </div>
              <div className="core-input">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={area.credit}
                  onChange={(e) => setCoreArea(i, "credit", e.target.value)}
                />
                <span>학점</span>
              </div>
            </div>
          ))}
        </section>
      </div>

      <div className="grad-row">
        {/* ---------------- 4. 졸업인증제 현황 ---------------- */}
        <section className="grad-card card-cert">
          <h2>4. 졸업인증제 현황</h2>

          <div className="cert-fields">
            {CERT_FIELDS.map(([key, label, icon]) => (
              <div className="cert-field" key={key}>
                <span className="cert-label">
                  <span className="cert-icon">{icon}</span>
                  {label}
                </span>
                <select
                  value={form.certifications[key]}
                  onChange={(e) => setCertification(key, e.target.value)}
                >
                  {/* TODO: 분야별 선택지 확정 후 옵션 채우기 */}
                  <option value="">비대상</option>
                </select>
              </div>
            ))}
          </div>
        </section>

        {/* ---------------- 5. 졸업시험/논문 (단일 선택) ---------------- */}
        <section className="grad-card card-exam">
          <h2>5. 졸업시험 / 논문</h2>

          {EXAM_OPTIONS.map((option) => (
            <label
              key={option}
              className={`exam-option ${form.examThesis === option ? "checked" : ""}`}
            >
              <input
                type="radio"
                name="examThesis"
                value={option}
                checked={form.examThesis === option}
                onChange={() => setForm((prev) => ({ ...prev, examThesis: option }))}
              />
              {option}
            </label>
          ))}
        </section>
      </div>

      <div className="button-section">
        {saveMessage && <span className="save-message">{saveMessage}</span>}
        <button className="btn-temp" onClick={handleTempSave}>
          임시 저장
        </button>
        <button className="btn-save" onClick={handleSave}>
          저장하기
        </button>
      </div>
    </div>
  );
}

export default Graduation;
