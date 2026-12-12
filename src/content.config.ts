import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { pair, source, slug, regions, categories, triple, step } from './lib/schema'

const rating = z.number().int().min(1).max(5)
const dishes = defineCollection({
  loader: glob({base:'./src/content/dishes', pattern:'*.md'}),
  schema: z.object({
    name: pair, intro: pair,
    regions: z.array(slug.refine(id => regions.some(r => r.id === id), 'Unknown region')).min(1),
    communities: z.array(pair).default([]), category: z.enum(categories),
    minutes: z.number().int().positive(), servings: z.number().int().positive(),
    spice: rating, ease: rating,
    ingredients: z.array(triple).min(1),
    steps: z.array(step).min(1), sources: z.array(source).min(1)
  }).refine(dish=>{
    const ids=dish.steps.flatMap(row=>row[2]??[])
    return new Set(ids).size===ids.length&&ids.every(id=>dish.ingredients.some(row=>row[0]===id))
  },'Step quantities must refer to unique ingredients in this recipe.')
})
export const collections = { dishes }
