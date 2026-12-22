import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const apiUrl = loadEnv(mode, process.cwd()).VITE_API_URL
  return {
    plugins: [react()],
    // While developing, /api goes through this server. Browsers don't send the
    // sign-in cookie from localhost straight to an API on another address.
    server: {
      proxy: { '/api': { target: new URL(apiUrl).origin, changeOrigin: true } }
    }
  }
})
