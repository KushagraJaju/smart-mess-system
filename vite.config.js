import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Plain Vite + React setup. No backend, no proxies, no extra plugins.
export default defineConfig({
  plugins: [react()],
  base: './',
})
