/*
 * 엑셀/CSV 업로드 파싱 유틸
 *
 * 지원 양식 (1행 = 헤더):
 *   학기 | 구분 | 과목명 | 학점 | 성적 | 재수강
 *
 * - "학기" 열이 없으면 현재 선택된 학기로 들어갑니다.
 * - 헤더 순서는 자유이며, 이름으로 열을 찾습니다.
 */

import { CATEGORIES, GRADES } from "../constants/courses.js";

const CATEGORY_ALIASES = {
  전필: "전공필수",
  전선: "전공선택",
  전기: "전공기초",
  교필: "교양필수",
  교선: "교양선택",
  핵교: "핵심교양",
  일선: "일반선택",
};

/* "2026-1", "2026-1학기", "2026년 1학기" → "2026-1학기" */
export function normalizeSemesterName(raw) {
  const match = String(raw ?? "").match(/(\d{4})\D*([12])/);
  if (!match) return null;
  return `${match[1]}-${match[2]}학기`;
}

function normalizeCategory(raw) {
  const value = String(raw ?? "").trim();
  if (CATEGORIES.includes(value)) return value;
  if (CATEGORY_ALIASES[value]) return CATEGORY_ALIASES[value];
  return "일반선택";
}

function normalizeGrade(raw) {
  const value = String(raw ?? "").trim().toUpperCase();
  if (GRADES.includes(value)) return value;

  const letterMap = { A: "A0", B: "B0", C: "C0", D: "D0" };
  if (letterMap[value]) return letterMap[value];
  if (value === "PASS") return "P";
  if (value === "FAIL" || value === "NF") return "NP";
  return null;
}

function normalizeCredit(raw) {
  const n = Number(raw);
  if (Number.isInteger(n) && n >= 1 && n <= 4) return n;
  return null;
}

function normalizeRetake(raw) {
  const value = String(raw ?? "").trim().toUpperCase();
  return ["Y", "O", "1", "TRUE", "재수강"].includes(value);
}

/* 간단 CSV 파서 (따옴표 필드 지원) → 행 배열 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/*
 * 행 배열 → 학기별 과목 데이터
 * 반환: { bySemester: { "2026-1학기": [course, ...] }, imported, skipped }
 * course에는 id가 없으며, 호출하는 쪽에서 부여합니다.
 */
export function rowsToCourses(rows, fallbackSemesterName) {
  const result = { bySemester: {}, imported: 0, skipped: 0 };

  /* "과목명" 셀이 있는 행을 헤더로 사용 */
  const headerIndex = rows.findIndex((r) =>
    r.some((cell) => String(cell ?? "").trim() === "과목명")
  );
  if (headerIndex === -1) return result;

  const header = rows[headerIndex].map((cell) => String(cell ?? "").trim());
  const col = {
    semester: header.indexOf("학기"),
    category: header.indexOf("구분"),
    name: header.indexOf("과목명"),
    credit: header.indexOf("학점"),
    grade: header.indexOf("성적"),
    retake: header.indexOf("재수강"),
  };

  for (const row of rows.slice(headerIndex + 1)) {
    const name = String(row[col.name] ?? "").trim();
    if (name === "") continue; /* 빈 행은 조용히 무시 */

    const credit = col.credit === -1 ? null : normalizeCredit(row[col.credit]);
    const grade = col.grade === -1 ? null : normalizeGrade(row[col.grade]);

    if (credit === null || grade === null) {
      result.skipped++;
      continue;
    }

    const semesterName =
      (col.semester !== -1 && normalizeSemesterName(row[col.semester])) ||
      fallbackSemesterName;

    if (!result.bySemester[semesterName]) result.bySemester[semesterName] = [];
    result.bySemester[semesterName].push({
      category: normalizeCategory(col.category === -1 ? "" : row[col.category]),
      name,
      credit,
      grade,
      retake: col.retake === -1 ? false : normalizeRetake(row[col.retake]),
    });
    result.imported++;
  }

  return result;
}
