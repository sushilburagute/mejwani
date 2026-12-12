# Mejwani · मेजवानी

A Marathi and English reference for Maharashtrian cooking, built by [Sushil Buragute](https://sush.dev).

![Mejwani’s bilingual masthead, Pune misal pav and featured Kanda Bhaji story](docs/homepage.jpg)

[Marathi on mobile](docs/marathi.jpg) · [Cook along](docs/cooking.jpg) · [Dish catalogue](docs/catalogue.jpg) · [Food map](docs/map.jpg) · [Photography credits and licences](src/data/credits.json)

See [Misal Pav in Pune](docs/misal-pav.jpg) and [Batata Vada in Panvel](docs/batata-vada.jpg) for examples of restaurant photography on desktop and mobile.

The collection covers 50 dishes, seven culinary regions and 98 ingredients and crops. Open a dish to read its history, follow a measured recipe or explore the places and crops behind it. The map includes overlapping traditions. Mumbai’s crop list describes historical cultivation.

## Three ways to explore

- [Regional variations](docs/variations.jpg) bring together 20 accounts across seven dishes. Select **Regional variations** at `/dishes/?variations=1` and choose a region to jump to the local account. Each has its own source. The measured recipe is one preparation of the dish.
- The [food graph](docs/graph.jpg) connects dishes, ingredients, regions, communities and collections. Start with `/graph/?node=ingredients/kokum`, follow a link to Solkadhi, then find the Konkan collection. Select **Regional variation** on Misal Pav to [compare local accounts](docs/graph-comparison.jpg). The URL preserves the centre, relationship filter and page in both languages.
- [Editorial collections](docs/collections.jpg) at `/collections/` tell four stories through 16 dishes. Open a [Marathi chapter](docs/collection-marathi.jpg), save the recipe or jump straight to its variations. A link in the recipe history returns to that chapter.

[New in the kitchen](docs/kitchen.jpg) and [नव्या पाककृती](docs/marathi-kitchen.jpg) feature Kanda Bhaji, Karanji, Saoji Chicken and Amrakhand. Open the [photo viewer](docs/photo-viewer.jpg) on a recipe to see the full frame, caption and photographer’s credit. The build makes smaller WebP copies for browsing and search.

Select **Cook along** on a recipe to follow one step at a time. Open Ingredients to check items off as you prepare them. The guide keeps your place when you close and reopen it on the same page. Use the arrow keys to move between steps or Escape to return to the recipe. A print button beside Ingredients prints the recipe without the navigation or photos.

## Run locally

See the [SEO and deployment guide](docs/seo.md) for production URLs, preview indexing and sitemap checks.

Use Node 24.6 or newer and npm.

```sh
npm ci
npm run dev
```

For the full bilingual Pagefind index, run a production build.

```sh
npm run check
npm run build
npm test
npm run test:browser
npm run preview
```

The browser tests use a local Chrome installation and run against the production files without starting a server.

English starts at `/`, Marathi at `/mr/`. Press `/` to search. Names, [aliases](src/data/aliases.json) and related dishes are available in both languages. Production builds also search full recipe text, history and regional descriptions. Try `तांदूळ` on the English site or `jowar` in Marathi. Language switching preserves map selections and dish filters.

## How the archive fits together

```mermaid
graph LR
  D[Dish] -->|associated with| R[Region]
  D -->|documented in| C[Community]
  D -->|uses| I[Ingredient]
  F[Collection] -->|features| D
  D -->|has local account| V[Variation]
  V -->|documented in| R
  V --> S[Sources]
  F --> S
  I -->|made from| P[Crop]
  R -->|grows or grew| P
  D --> S
  R --> S
```

Astro reads [Markdown recipes](src/content/dishes) and [regional records](src/data/regions.json). Zod validates the YAML frontmatter and regional keys. [The pantry](src/lib/ingredients.ts) supplies bilingual names. Each build publishes a machine-readable archive at `/graph.json` and Recipe JSON-LD on dish pages. React handles filtering, search, the map and personal collections.

The site pairs Newsreader with Tiro Devanagari Marathi for headings and DM Sans with Mukta for body text. All four fonts are served locally. [Original illustrations](public/illustrations) accompany Dhapate, Kat Vada and Pej while we look for photographs with verified reuse rights.

### Add a dish

1. Copy [Misal Pav](src/content/dishes/misal-pav.md) to a stable kebab-case filename. Supply both languages for every field. Separate the English and Marathi histories with `<!-- mr -->`. A step can include a third field listing up to three ingredient IDs. Cook along displays their measured amounts beside that step. Only reference ingredients used in full at that step. Write divided amounts directly in the instructions.
2. Use existing region and ingredient IDs where possible. Add new ingredient names to the pantry. Record an association only when a source supports it. Keep competing histories visible.
3. Link the original sources and write the recipe in your own words. Follow the [research plan](docs/research.md) for oral histories, attribution and testing. The initial recipes are editorial adaptations pending kitchen and local-language review.
4. For a licensed photo, add `public/photos/<id>.webp` and record its author, file page, licence and licence URL in [credits](src/data/credits.json). Explain variations in the [bilingual captions](src/lib/photoCaptions.ts). Without a photo the catalogue uses an illustration or the Mejwani mark. Rebuild and run the tests.

### Document a variation or publish a collection

Add local accounts to [variations.json](src/data/variations.json) under an existing dish ID. Include at least two distinct places, stable local IDs, the linked region, bilingual text and a source per account. Credit the specific cook, shop or publication when the evidence is local. Include each region on the dish. The [graph builder](src/lib/graph.ts) marks those regional links as variations and retains each account in `graph.json`.

Use [the Diwali feature](src/content/collections/diwali.md) as a template for a new Markdown file under [collections](src/content/collections). Pick a photographed dish from its chapters for the cover. Give each chapter a different dish ID, a bilingual heading and a short passage. Separate the English and Marathi introductions with `<!-- mr -->`. The build checks the references and generates chapter links, recipe backlinks, search records and graph connections.

## Vercel

Import this repository using the Astro preset, Node 24 and the committed [configuration](vercel.json). The build writes static files and Pagefind indexes to `dist`. No database is required to browse the archive.

Bookmarks and ratings default to this browser. Readers can score love, spice and ease from 1 to 5. Editorial spice and ease remain separate from reader scores.

For shared ratings, connect Upstash Redis and set the two server-only REST variables in [.env.example](.env.example) and `PUBLIC_SHARED_RATINGS=true` before rebuilding. The [Vercel function](api/ratings.mjs) updates totals atomically. A random browser ID replaces that browser’s previous vote per dish. A short-lived hashed network key limits writes. Clearing browser data creates a new identity. Anonymous scores cannot establish unique people. The static Astro preview does not run Vercel Functions.

## Credits

Photographs come from Wikimedia Commons, Unsplash, Pexels and Flickr. The [credit register](src/data/credits.json) and the site’s `/credits/` page identify each photographer and licence. WebP versions and display crops retain their respective terms. Some images show other servings of the dish or a full thali. The map uses a simplified [Natural Earth](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/) state outline. Markers indicate representative locations. Individual recipes and region pages cite their historical and culinary sources.
