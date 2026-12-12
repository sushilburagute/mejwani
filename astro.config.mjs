import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'
import { loadEnv } from 'vite'
import { deployment, discovery } from './scripts/discovery.mjs'
import { thumbnails } from './scripts/thumbnails.mjs'

const env = loadEnv(process.env.NODE_ENV || 'production', process.cwd(), ['SITE_URL','VERCEL_'])
const { site, indexable } = deployment(env)

export default defineConfig({
  site,
  integrations: [react(), discovery(site), thumbnails],
  i18n: { defaultLocale: 'en', locales: ['en', 'mr'], routing: { prefixDefaultLocale: false } },
  vite: {
    plugins: [tailwindcss()],
    define: { 'import.meta.env.INDEXABLE_BUILD': JSON.stringify(indexable) }
  }
})
