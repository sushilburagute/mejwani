import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  integrations: [react()],
  i18n: { defaultLocale: 'en', locales: ['en', 'mr'], routing: { prefixDefaultLocale: false } },
  vite: { plugins: [tailwindcss()] }
})
