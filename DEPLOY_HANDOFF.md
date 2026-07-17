# FE 배포 인수인계 (→ 인서님)

**빌드 기준:** `feature/auth-api` (베이스 커밋 `dff9f88` + 이후 작업 트리 반영)
**산출물:** `passport-frontend-dist-20260717-1801.tar.gz` (847K, 압축 해제 시 `dist/` 1.1M)
**sha256:** `28aa97b8af649b264f2a395f29cae34ba078e389d6fa85814cfd2ba2a483ab64`

> 이전 빌드 `passport-frontend-dist-20260717.tar.gz`(444K)는 **구버전이니 전달하지 마세요.**
> 이번 빌드에 로그인 자동완성 차단·회원가입·홈/AI분석 상태 화면(빈/오류/로딩) 등 최신 작업이 포함됩니다.

---

## ⚠️ 먼저 확인 부탁 — `VITE_API_BASE_URL`는 **빈 값**으로 빌드했습니다

문서 101의 `VITE_API_BASE_URL=/api/v1` 지시는 **지금 코드엔 맞지 않습니다.**

현재 FE 코드는 API 경로에 이미 `/api/v1`이 들어 있습니다:

```js
// src/api/client.js
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
fetch(`${BASE_URL}${path}`, ...)   // path 예: "/api/v1/auth/login"
```

- `VITE_API_BASE_URL=` (빈 값) → 브라우저가 `/api/v1/auth/login` 을 **same-origin** 으로 호출 ✅
- `VITE_API_BASE_URL=/api/v1` → `/api/v1/api/v1/auth/login` **이중경로 → 전부 404** ❌

그래서 `.env.production`은 빈 값 그대로 두고 빌드했습니다.
빌드 산출물에서 이중경로가 없음을 확인했습니다 (`grep /api/v1/api/v1 → 0건`).

---

## 배포 방법

1. tar.gz 를 EC2로 전송 후 압축 해제
   ```bash
   tar -xzf passport-frontend-dist-20260717.tar.gz
   # → dist/ 생성
   ```
2. nginx 웹 루트로 교체 (기존 "준비 중" 임시 페이지 대체)
   ```bash
   sudo rm -rf /usr/share/nginx/html/*      # 경로는 서버 설정에 맞게
   sudo cp -r dist/* /usr/share/nginx/html/
   ```
3. nginx 설정에 아래 두 가지 필수 (아래 섹션 참고)
4. `sudo nginx -t && sudo systemctl reload nginx`

---

## nginx 설정 (필수 2가지)

FE는 `BrowserRouter`(HTML5 history routing)를 씁니다. `/login`, `/signup`, `/home` 같은
경로를 **직접 접속하거나 새로고침** 하면 nginx가 그 파일을 찾다가 404가 납니다.
→ **SPA fallback** 이 반드시 필요합니다.

```nginx
server {
    listen 80;
    server_name 15.164.84.176;

    root /usr/share/nginx/html;
    index index.html;

    # (1) SPA fallback — 모든 경로를 index.html 로 (라우팅은 브라우저가 처리)
    location / {
        try_files $uri $uri/ /index.html;
    }

    # (2) API 프록시 — /api/v1/* 를 백엔드(8080)로 전달
    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

> `location /api/` 의 `proxy_pass` 백엔드 주소/포트는 실제 서버 구성에 맞게 조정.
> FE가 same-origin으로 `/api/v1/...` 을 호출하므로 이 프록시만 있으면 **CORS 설정 불필요**합니다.

---

## 배포 후 검증 체크리스트

```bash
# 1. 홈 로딩 (200, "준비 중" 아닌 실제 앱)
curl -I http://15.164.84.176/

# 2. SPA fallback 동작 확인 (직접 접속해도 200 + index.html)
curl -I http://15.164.84.176/login

# 3. API 프록시 동작 확인 (200/401 등 정상 응답, 404 아니면 OK)
curl -i http://15.164.84.176/api/v1/auth/me
```

브라우저에서:
- `http://15.164.84.176/` → 로그인 화면 렌더
- 로그인/회원가입 정상 동작 (네트워크 탭에서 `/api/v1/auth/login` 호출이 **200**, `/api/v1/api/v1/...` 아님)
- `/home` 새로고침해도 404 안 남

---

## 참고
- 소스에 하드코딩된 서버 주소 없음 (dev용 vite 프록시 `:8080`은 빌드에 포함 안 됨).
- 재빌드 필요 시: `npm run build` (Node 24 / npm 11 환경에서 빌드함).
