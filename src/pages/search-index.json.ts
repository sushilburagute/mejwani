import aliases from '../data/aliases.json'
import { catalog } from '../lib/catalog'
import { communities } from '../lib/communities'
import { ingredients } from '../lib/ingredients'
import { regions } from '../lib/schema'
import type { Entry, Kind } from '../lib/search'

export async function GET(){
  const entries=await catalog()
  const index:Entry[]=[]
  function add(kind:Kind,id:string,name:string[],dishes?:string[]){
    const path=kind+'/'+id
    index.push({path,kind,name,aliases:aliases[path as keyof typeof aliases],dishes})
  }
  for(const d of entries)add('dishes',d.id,d.data.name)
  for(const r of regions)add('regions',r.id,r.name,entries.filter(d=>d.data.regions.includes(r.id)).map(d=>d.id))
  for(const c of communities(entries))add('communities',c.id,c.name,c.dishes.map(d=>d.id))
  for(const item of ingredients(entries))add('ingredients',item.id,item.name,item.dishes.map(d=>d.id))
  for(const path of Object.keys(aliases))if(!index.some(row=>row.path===path))throw Error('Unknown alias target '+path)
  return Response.json(index)
}
