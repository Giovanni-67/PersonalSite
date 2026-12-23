import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// Local preview worktrees and screenshots are intentionally kept inside
// .local. Vite should not watch them: Windows can lock generated media there.
export default defineConfig({
  worker: { format: 'es' },
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ['**/.local/**'],
    },
  },
})
