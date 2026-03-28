/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/bmsdashboard/',
  server: {
    host: '0.0.0.0',
    proxy: {
      // 🚀 DEV PROXY: Bypasses hospital network blocks and CORS during 'npm run dev'
      // When the browser calls /bms-proxy, Vite Node.js server fetches from the tunnel.
      '/bms-proxy': {
        target: 'https://11078-witsanu.tunnel.hosxp.net',
        changeOrigin: true,
        secure: false, // Bypass SSL cert errors during development
        rewrite: (path) => path.replace(/^\/bms-proxy/, ''),
      },
      // Proxy for standard BMS Session service
      '/session-proxy': {
        target: 'https://hosxp.net',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/session-proxy/, ''),
      }
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: [
      'tests/unit/**/*.test.{ts,tsx}',
      'tests/component/**/*.test.{ts,tsx}',
      'tests/integration/**/*.test.{ts,tsx}',
      'tests/api/**/*.test.{ts,tsx}',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/vite-env.d.ts', 'src/components/ui/**'],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
})
