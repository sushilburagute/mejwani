# Search and sharing

Mejwani builds canonical URLs, alternate languages, share previews and structured data directly into each page. English lives at the root and serves as the fallback for other languages. Marathi has its own canonical URLs under `/mr/`. Personal saved lists carry `noindex` and stay out of the sitemap.

## Set the production address

The build uses `SITE_URL` if set. Supply the final HTTPS origin without a path or query. Otherwise it uses [Vercel’s production project hostname](https://vercel.com/docs/environment-variables/system-environment-variables#vercel_project_production_url). If the project has several domains, set `SITE_URL` explicitly to the preferred one. Rebuild when changing domains.

Vercel preview builds point to production and carry `noindex`. An unconfigured local build uses `http://localhost:4321` with `noindex`. Before publishing a static export outside Vercel, build it with `SITE_URL` set. Keep Vercel system variables enabled so preview and production builds can be distinguished.

## Verify a release

1. Run `npm run build` and `node --test scripts/seo.mjs` in the same environment. The tests check generated HTML, JSON-LD, sitemap entries, image files and links between translations.
2. On the production host check `/robots.txt`, `/sitemap.xml` and the canonical URL of an English and Marathi recipe. Submit the sitemap to [Google Search Console](https://search.google.com/search-console).
3. Test both languages with Google’s [Rich Results Test](https://search.google.com/test/rich-results). Review the [recipe guidelines](https://developers.google.com/search/docs/appearance/structured-data/recipe) when adding content. A valid test cannot guarantee that Google will show a rich result.

The archive uses original illustrations for dishes awaiting a photograph. These are identified as illustrations in Recipe metadata. Reader votes stored on a device and editorial heat and ease estimates never count as aggregate reviews. Only add dates, author credits and nutrition values with supporting evidence.
