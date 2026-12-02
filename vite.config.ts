import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: mode === 'production' ? '/sigabemgestor/' : '/',
    plugins: [react(), tailwindcss()],
    server: { proxy: {
      '/sigabem/api': { target: env.DEV_JAVA_TARGET || 'https://labgeo3.recife.ifpe.edu.br', changeOrigin: true },
      '/api/dashboard': { target: env.DEV_FASTAPI_TARGET || 'http://192.168.0.77:8090', changeOrigin: true },
      '/api/buses': { target: env.DEV_FASTAPI_TARGET || 'http://192.168.0.77:8090', changeOrigin: true },
      '/apictm': { target: env.DEV_CTM_TARGET || 'https://labgeo3.recife.ifpe.edu.br', changeOrigin: true },
    } },
  }
})
