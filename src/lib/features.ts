import { getCollection, type CollectionEntry } from 'astro:content'
import { photo, type Dish } from './catalog'

export type Feature=CollectionEntry<'features'>
export async function features(dishes:Dish[]){
  const stories=await getCollection('features')
  const ids=new Set(dishes.map(d=>d.id))
  for(const f of stories){
    const body=f.body?.split('<!-- mr -->')
    if(body?.length!==2||!body[0].trim()||!/[ऀ-ॿ]/.test(body[1]))throw Error('Missing collection story in '+f.id)
    for(const s of f.data.sections){
      if(!ids.has(s.dish))throw Error('Unknown dish '+s.dish+' in '+f.id)
    }
    if(!photo(f.data.cover))throw Error('Missing cover photograph for '+f.id)
  }
  // Keep the featured issue first and new editions discoverable automatically.
  return stories.sort((a,b)=>Number(b.id==='diwali')-Number(a.id==='diwali')||a.id.localeCompare(b.id))
}
