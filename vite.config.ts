import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // css: the theme test reads index.css. exclude: agent worktrees hold stale copies of the tests.
  test: { css: true, exclude: [...configDefaults.exclude, '.claude/**'] },
})
