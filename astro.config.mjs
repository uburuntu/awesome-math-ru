import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://awesome-math-ru.rmbk.me',
  output: 'static',
  build: { format: 'file', assets: 'static' },
  devToolbar: { enabled: false },
})
