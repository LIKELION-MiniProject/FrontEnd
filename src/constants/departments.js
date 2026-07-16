/**
 * 학과(주전공) 코드 ↔ 라벨
 * - 프로필 생성/수정 시 백엔드에는 code(예: "BIGDATA_AI")를 보낸다.
 * - 현재 백엔드에서 확인된 코드는 BIGDATA_AI 하나. 다른 학과 코드가 확정되면 여기에만 추가하면 된다.
 */
export const DEPARTMENTS = [
  { code: "BIGDATA_AI", label: "빅데이터인공지능전공" },
];

export function deptLabelToCode(label) {
  return DEPARTMENTS.find((d) => d.label === label)?.code ?? "";
}
