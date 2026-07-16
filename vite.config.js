import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// 개발 중엔 /api 요청을 프록시로 AWS 서버에 전달한다.
// → 브라우저는 same-origin(localhost:5173)으로 요청하므로 CORS가 발생하지 않는다.
//   (백엔드가 CORS 허용 헤더를 안 줘도 프론트에서 정상 동작)
//   ※ .env.local 의 VITE_API_BASE_URL 은 비워둬야 이 프록시를 탄다.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://15.164.84.176:8080',
        changeOrigin: true,
      },
    },
  },
})
