import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getRequirements,
  saveRequirements,
  CREDIT_KEY_TO_SERVER,
  EXAM_LABEL_TO_CODE,
  EXAM_CODE_TO_LABEL,
} from "../../api/requirements";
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

/* 백엔드 credits(계약 키) → FE 폼 credits(FE 키) */
function creditsFromServer(beCredits = {}) {
  const out = { ...EMPTY_FORM.credits };
  for (const feKey of Object.keys(EMPTY_FORM.credits)) {
    const beKey = CREDIT_KEY_TO_SERVER[feKey] ?? feKey;
    if (beCredits[beKey] != null) out[feKey] = beCredits[beKey];
  }
  return out;
}

/* FE 폼 credits → 백엔드 credits(계약 키) */
function creditsToServer(feCredits = {}) {
  const out = {};
  for (const [feKey, v] of Object.entries(feCredits)) {
    const beKey = CREDIT_KEY_TO_SERVER[feKey] ?? feKey;
    out[beKey] = toNumber(v);
  }
  return out;
}

/*
 * 서버 응답(GET /requirements) → 폼.
 * source!=="user"(미입력·default)면 null → 호출 측이 빈 편집상태로 렌더(로드 실패 아님).
 * 핵심교양: coreLiberal[{areaNo,areaName,courseCount,credit,target}] ↔ coreAreas (areaNo 기준 위치 매핑).
 */
function fromServer(res) {
  if (!res || res.source !== "user") return null;
  const core = Array.isArray(res.coreLiberal) ? res.coreLiberal : [];
  return {
    ...EMPTY_FORM,
    credits: creditsFromServer(res.credits),
    coreAreas: EMPTY_FORM.coreAreas.map((base, i) => {
      const row = core.find((r) => Number(r.areaNo) === i + 1) ?? {};
      return {
        ...base,
        count: row.courseCount ?? "",
        credit: row.credit ?? "",
      };
    }),
    /* requiredCourseType / certification 구조는 BE 확정 전 — 로컬 기본값 유지 */
    examThesis: EXAM_CODE_TO_LABEL[res.graduationExam] ?? EMPTY_FORM.examThesis,
  };
}

/*
 * 폼 → 서버 저장 payload (PUT). draft 는 saveRequirements 가 부착.
 * coreAreas → coreLiberal[5]. credits/graduationExam 은 계약 키/enum 으로 변환.
 * ⚠ requiredCourseType(도메인) · certification(구조) 은 BE 확정 필요 → 최소 형태로 전송.
 */
function toServer(form) {
  return {
    credits: creditsToServer(form.credits),
    requiredCourseType: null,
    coreLiberal: form.coreAreas.map((a, i) => ({
      areaNo: i + 1,
      areaName: a.area,
      courseCount: toNumber(a.count),
      credit: toNumber(a.credit),
      target: true, // 5영역 모두 이수 대상 (FE에 개별 target 입력 없음)
    })),
    certification: {},
    graduationExam: EXAM_LABEL_TO_CODE[form.examThesis] ?? "NONE",
  };
}

function Graduation() {
  const navigate = useNavigate();

  const [form, setForm] = useState(loadForm); /* localStorage 로 낙관적 초기화 (서버 응답이 덮어씀) */
  const [saveMessage, setSaveMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  /* 최초 로드: 서버 졸업요건 조회 → source==="user" 면 폼 반영 (아니면 로컬/빈 폼 유지) */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await getRequirements();
        const serverForm = fromServer(res);
        if (alive && serverForm) setForm(serverForm);
      } catch {
        /* 서버 실패 → 로컬 폼 유지 */
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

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

  /* 임시 저장(draft=true): 부분 입력 허용. 서버 실패해도 로컬 캐시는 남긴다. */
  const handleTempSave = async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buildPayload())); /* 로컬 캐시(폴백·타 화면용) */
    setSaving(true);
    try {
      await saveRequirements(toServer(form), { draft: true });
      setSaveMessage("임시 저장되었습니다.");
    } catch (err) {
      setSaveMessage(err?.body?.message || "서버 임시 저장에 실패했어요(로컬에는 저장됨).");
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMessage(""), 2500);
    }
  };

  /* 최종 제출(draft=false): 핵심교양 5영역 미입력이면 백엔드 400 → 메시지 노출. */
  const handleSave = async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buildPayload()));
    setSaving(true);
    setSaveMessage("");
    try {
      await saveRequirements(toServer(form), { draft: false });
      navigate("/grade");
    } catch (err) {
      setSaveMessage(
        err?.body?.message ||
          "저장에 실패했어요. 핵심교양 5개 영역을 모두 입력했는지 확인해주세요."
      );
      setSaving(false);
    }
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
        <button className="btn-temp" onClick={handleTempSave} disabled={saving || loading}>
          임시 저장
        </button>
        <button className="btn-save" onClick={handleSave} disabled={saving || loading}>
          {saving ? "저장 중..." : "저장하기"}
        </button>
      </div>
    </div>
  );
}

export default Graduation;
