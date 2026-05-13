import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Нужно для Electron (file://) — относительные пути к JS/CSS
  base: './',
})