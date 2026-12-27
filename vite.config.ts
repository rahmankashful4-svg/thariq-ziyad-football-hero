import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base ensures assets work both locally and on GitHub Pages subpath or custom domain
export default defineConfig({
  base: './',
  plugins: [react()],
})
