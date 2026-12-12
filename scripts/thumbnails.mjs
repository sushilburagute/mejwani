import sharp from 'sharp'
import { mkdir, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// Keep the full frame so each layout can position the subject independently.
export const thumbnails = {
  name: 'mejwani-thumbnails',
  hooks: {
    async 'astro:build:done'({ dir }) {
      const originals = new URL('photos/', dir)
      const files = (await readdir(originals)).filter(name => name.endsWith('.webp'))
      for (const width of [128, 320, 640]) {
        const target = new URL('thumbs/' + width + '/', dir)
        await mkdir(target, { recursive: true })
        for (const file of files) {
          await sharp(fileURLToPath(new URL(file, originals)))
            .resize({ width, withoutEnlargement: true }).webp({ quality: 83 })
            .toFile(fileURLToPath(new URL(file, target)))
        }
      }
    }
  }
}
