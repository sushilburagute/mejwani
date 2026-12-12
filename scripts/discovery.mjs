import { writeFile } from 'node:fs/promises'

// VERCEL_URL is the deploy-specific address. Only publish links to the production host.
export function deployment({ SITE_URL, VERCEL_PROJECT_PRODUCTION_URL: host, VERCEL_ENV: env }) {
  const configured = SITE_URL?.trim() || (host && 'https://' + host)
  if (!configured) {
    if (env === 'production') throw Error('Set SITE_URL or enable the Vercel production hostname.')
    return { site: 'http://localhost:4321', indexable: false }
  }
  const url = new URL(configured)
  if (url.protocol !== 'https:' || url.href !== url.origin + '/' || url.hostname === 'localhost') {
    throw Error('SITE_URL must be a public HTTPS origin without a path, credentials, query or fragment.')
  }
  return { site: url.origin, indexable: !env || env === 'production' }
}

// Derive the sitemap from the real static routes, including future content collections.
export function discovery(site) {
  return {
    name: 'mejwani-discovery',
    hooks: {
      async 'astro:build:done'({ dir, pages }) {
        const paths = pages.map(({ pathname }) => pathname.replace(/^\/+|\/+$/g, ''))
          .filter(path => !/^(?:mr\/)?(?:saved|404|500)$/.test(path) && !path.includes('.'))
          .sort()
        const entries = paths.map(path => {
          const href = new URL('/' + path + (path ? '/' : ''), site).href.replaceAll('&','&amp;')
          return '  <url><loc>' + href + '</loc></url>'
        })
        const xml = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries, '</urlset>', '']
        const robots = ['User-agent: *', 'Allow: /', 'Sitemap: ' + site + '/sitemap.xml', '']
        await writeFile(new URL('sitemap.xml', dir), xml.join('\n'))
        await writeFile(new URL('robots.txt', dir), robots.join('\n'))
      }
    }
  }
}
