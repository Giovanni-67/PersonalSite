import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Local preview worktrees and screenshots are intentionally kept inside
// .local. Vite should not watch them: Windows can lock generated media there.
export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      ignored: ['**/.local/**'],
    },
  },
})
