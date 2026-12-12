import { z } from 'astro/zod'
import { pair, regions, slug, source } from './schema'
import records from '../data/variations.json'

const variant=z.object({
  id:slug, place:pair, detail:pair,
  region:slug.refine(id=>regions.some(r=>r.id===id),'Unknown culinary region'),
  sources:z.array(source).min(1)
})
const versions=z.array(variant).min(2)
  .refine(rows=>new Set(rows.map(r=>r.id)).size===rows.length,'Duplicate variation id')
  .refine(rows=>new Set(rows.map(r=>r.place[0])).size>1,'Name distinct localities')
export const variations=z.record(slug,versions).parse(records)
