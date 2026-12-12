import { getCollection, type CollectionEntry } from 'astro:content'
import { regions } from './schema'
import credits from '../data/credits.json'
import { variations } from './variations'

export type Dish = CollectionEntry<'dishes'>
export const languages = ['en','mr'] as const
export type Lang = (typeof languages)[number]
export function local(lang: Lang) {
  const i = lang==='mr' ? 1 : 0
  const t = (en:string, mr:string) => i ? mr : en
  const url = (path='') => (i ? '/mr/' : '/') + (path ? path+'/' : '')
  const num = (n:number) => n.toLocaleString(i?'mr-IN':'en-IN')
  return { i, t, url, num }
}
export const locales = languages.map(lang=>({params:{lang:lang==='en'?undefined:lang},props:{lang}}))
export const photo = (id:string) => Object.hasOwn(credits,id) ? '/photos/'+id+'.webp' : null
export const region = (id:string) => regions.find(r=>r.id===id)!
export async function catalog() {
  const entries = await getCollection('dishes')
  for(const id of Object.keys(variations)){
    if(!entries.some(d=>d.id===id))throw Error('Variations refer to unknown dish '+id)
  }
  for (const d of entries) {
    const body = d.body?.split('<!-- mr -->')
    if (body?.length!==2 || !body[0].trim() || !/[ऀ-ॿ]/.test(body[1])) throw Error('Missing bilingual story in '+d.id)
    for(const variant of variations[d.id]??[]){
      if(!d.data.regions.includes(variant.region))throw Error('Unlisted variation region '+variant.region+' on '+d.id)
    }
  }
  return entries.sort((a,b)=>a.data.name[0].localeCompare(b.data.name[0]))
}
export function summary({id,data:d}: Dish) {
  return {id,name:d.name, regions:d.regions,category:d.category,minutes:d.minutes,spice:d.spice,ease:d.ease,image:photo(id),variants:variations[id]?.map(({id,region})=>({id,region}))??[]}
}
export type Summary = ReturnType<typeof summary>
export const cropOf: Record<string,string> = {
  'puffed-rice':'rice',sugar:'sugarcane',maida:'wheat',semolina:'wheat','roasted-gram':'chickpea',
  'chickpea-flour':'chickpea','chana-dal':'chickpea','jaggery':'sugarcane',
  'rice-flour':'rice','flattened-rice':'rice','sorghum-flour':'sorghum','wheat-flour':'wheat',
  'chilli-powder':'red-chilli','coconut-milk':'coconut','dry-coconut':'coconut'
}
export const crop = (key:string) => cropOf[key] ?? key
export function related(dish:Dish, all:Dish[]) {
  const ids = new Set(dish.data.ingredients.map(([id])=>crop(id)))
  return all.filter(d=>d.id!==dish.id).map(d=>({
    dish:d, score:d.data.ingredients.reduce((n,[key])=>n + Number(ids.has(crop(key)) && !['water','salt','oil'].includes(key)),0)
                + d.data.regions.filter(id=>dish.data.regions.includes(id)).length
  })).sort((a,b)=>b.score-a.score).slice(0,4).map(x=>x.dish)
}
