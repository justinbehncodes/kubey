import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      proxy: {
        '/api': {
          changeOrigin: true,
          secure: false,
          target: `http://${env.API_HOST}:${env.API_PORT}`,
        },
        '/auth': {
          changeOrigin: true,
          secure: false,
          target: `http://${env.API_HOST}:${env.API_PORT}`,
        },
      },
    },
  }
})
