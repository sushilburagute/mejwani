import { z } from 'astro/zod'
import raw from '../data/regions.json'
const words = z.string().trim().min(1)
export const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
const bilingual = [words, words.regex(/[ऀ-ॿ]/)] as const
export const pair = z.tuple(bilingual)
// Show selected quantities beside the instruction in either language.
export const step = z.union([pair,z.tuple([...bilingual,z.array(slug).min(1).max(3)])])
export const triple = z.tuple([slug, words, words.regex(/[ऀ-ॿ]/)])
export const source = z.tuple([words, z.url({protocol: /^https?$/})])
export const categories = ['breakfast','main','bread','snack','sweet','drink','side'] as const
export const regions = z.array(z.object({
  id: slug, name: pair, description: pair, crops: z.array(triple).min(1), sources: z.array(source).min(1)
})).refine(rs => new Set(rs.map(r => r.id)).size === rs.length).parse(raw)
