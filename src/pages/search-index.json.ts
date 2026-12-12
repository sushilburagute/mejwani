import aliases from '../data/aliases.json'
import { catalog, photo } from '../lib/catalog'
import { communities } from '../lib/communities'
import { ingredients } from '../lib/ingredients'
import { regions } from '../lib/schema'
import { features } from '../lib/features'
import { variations } from '../lib/variations'
import type { Entry, Kind } from '../lib/search'

export async function GET(){
  const entries=await catalog()
  const index:Entry[]=[]
  function add(kind:Kind,id:string,name:string[],dishes?:string[],cover?:string,extra:string[]=[]){
    const path=kind+'/'+id
    const image=cover||kind==='regions'||kind==='dishes'?photo(cover??id)??undefined:undefined
    const terms=[...aliases[path as keyof typeof aliases]??[],...extra]
    index.push({path,kind,name,aliases:terms.length?terms:undefined,dishes,image})
  }
  for(const d of entries){
    const terms=(variations[d.id]??[]).flatMap(v=>v.place.flatMap((place,i)=>[place,place+' '+d.data.name[i],d.data.name[i]+' '+place]))
    add('dishes',d.id,d.data.name,undefined,undefined,terms)
  }
  for(const f of await features(entries))add('collections',f.id,f.data.title,f.data.sections.map(s=>s.dish),f.data.cover,[f.id,...f.data.theme])
  for(const r of regions)add('regions',r.id,r.name,entries.filter(d=>d.data.regions.includes(r.id)).map(d=>d.id))
  for(const c of communities(entries))add('communities',c.id,c.name,c.dishes.map(d=>d.id))
  for(const item of ingredients(entries))add('ingredients',item.id,item.name,item.dishes.map(d=>d.id))
  for(const path of Object.keys(aliases))if(!index.some(row=>row.path===path))throw Error('Unknown alias target '+path)
  return Response.json(index)
}
