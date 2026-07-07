# PassPort - FrontEnd

멋쟁이사자처럼 14기 미니프로젝트 3팀 · 졸업요건 진단 & AI 과목 추천 학사 대시보드 (프론트엔드 레포)

## 서비스 소개
수강 이력을 입력하면 졸업까지 무엇이 부족한지 규칙 기반으로 진단하고, 다음 학기 들을 과목을 AI가 이유와 함께 추천해주는 개인화 학사 대시보드입니다. 이 저장소는 홈 / 성적·학점 / AI 분석·추천 / 마이페이지 화면을 담당하는 프론트엔드 코드입니다.

## 팀 구성
| 이름 | 역할 | 담당 영역 |
| --- | --- | --- |
| 송원석 | PM + BE | 파운데이션·Auth/JWT·Course·AI 연동/추천 |
| 이은종 | BE | Profile·Certification·진단/GPA 규칙·Dashboard 집계 |
| 황인서 | FE | 화면 구현 전체 |
| 임신영 | Design | UI/UX, 여권 스탬프 컨셉 |

## 기술 스택
협업 도구는 Notion, GitHub, Slack을 사용하며, 백엔드는 Spring Boot 3.3.4 기반 REST API(JWT 인증)와 연동합니다.

## 핵심 원칙
사실 판정(졸업 가능 여부, 학점 계산 등)은 백엔드 규칙 기반 API 응답을 그대로 표시하며, 프론트에서 임의로 재계산하지 않습니다. AI 과목 추천 결과는 추천 사유(reason)를 함께 노출합니다. API 명세서(Notion)가 SSOT이며, 화면에서 쓰는 API가 바뀌면 명세서부터 갱신합니다.

## Git 브랜치 전략
| 브랜치 | 역할 | 규칙 |
| --- | --- | --- |
| main | 항상 배포 가능한 상태 유지 | 직접 push 절대 금지. develop을 거쳐서만(PR 승인 후 merge) 반영. GitHub에서 main 보호 설정(force push·직접 push 차단) 켠다. |
| develop | 안정성 검증 단계 | feature/* 브랜치들을 먼저 병합해 검증. main에는 develop을 거쳐서만 반영. main과 동일하게 보호 설정 권장. |
| feature/* | 모든 작업 브랜치(신규 기능 + 버그 수정 공통) | develop에서 분기, develop으로 merge. 신규 기능과 버그 수정을 브랜치 종류로 나누지 않고, 커밋 메시지 타입(feat:/fix:)으로 구분한다. |

### 브랜치 이름 규칙: feature/도메인-기능
```
feature/auth-login        (로그인 API)
feature/course-crud        (수강 이력 CRUD)
feature/diagnosis-rule     (졸업 진단 규칙)
feature/home-dashboard-ui  (FE, 홈 대시보드 화면)
feature/gpa-null-handling  (GPA 계산 null 처리 버그 수정, 커밋은 fix: 로)
```

### 작업 시작 표준 순서
```
git checkout develop
git pull origin develop
git checkout -b feature/course-crud
git add . && git commit -m "feat: 수강 이력 CRUD 구현"
git push origin feature/course-crud
```
항상 최신 develop에서 시작해서 작업 브랜치를 만들고, 작업 후 원격에 올려 develop으로 PR을 생성합니다.

## 커밋 컨벤션
형식은 type: 요약 이며 요약은 한글로 써도 됩니다. 작은 단위로 자주 커밋합니다.

| type | 의미 | 예시 |
| --- | --- | --- |
| feat | 새 기능 | feat: 회원가입 API 구현 |
| fix | 버그수정 | fix: GPA 계산에서 P/NP 제외 누락 수정 |
| refactor | 동작 변화 없는 구조 개선 | refactor: CourseService 책임 분리 |
| docs | 문서 | docs: API 명세 응답 예시 보완 |
| chore | 설정·빌드·자잘한 것 | chore: gitignore에 application-local.yml 추가 |

### 커밋 금지 사항
여러 기능을 한 커밋에 묶지 않습니다. "수정", "ㅇㅇ" 같은 모호한 메시지는 쓰지 않습니다. API 키, 비밀번호, JWT 서명키 등 시크릿은 절대 커밋하지 않으며, 실수로 올렸다면 즉시 BE 채널에 알리고 키를 폐기·재발급합니다.
