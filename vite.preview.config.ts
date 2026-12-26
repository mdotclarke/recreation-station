import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Builds the bed planner on its own, without sign-in or the database: npm run build:planner
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: 'dist-planner', modulePreload: false, rollupOptions: { input: 'preview.html' } },
})
