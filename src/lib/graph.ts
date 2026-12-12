import { catalog, crop, photo } from './catalog'
import { communities } from './communities'
import { ingredients } from './ingredients'
import { regions } from './schema'
import { features } from './features'
import { variations } from './variations'

type LinkKind='uses'|'region'|'community'|'grows'|'historical'|'derived'|'collection'|'variation'
export type FoodGraphData={
  nodes:{id:string,name:[string,string],image?:string,theme?:[string,string]}[]
  edges:{from:string,to:string,kind:LinkKind}[]
}

// Keep the public archive and interactive explorer on the same set of relationships.
export async function archive(){
  const dishes=await catalog()
  const stories=await features(dishes)
  const groups=communities(dishes)
  const pantry=ingredients(dishes)
  const graph:FoodGraphData={nodes:[],edges:[]}
  function node(id:string,name:[string,string],cover?:string,theme?:[string,string]){
    graph.nodes.push({id,name,theme,image:cover?photo(cover)??undefined:undefined})
  }
  function edge(from:string,to:string,kind:LinkKind){
    graph.edges.push({from,to,kind})
  }
  for(const d of dishes){
    const from='dishes/'+d.id
    node(from,d.data.name,d.id)
    for(const [ingredient] of d.data.ingredients)edge(from,'ingredients/'+ingredient,'uses')
    for(const region of d.data.regions){
      const documented=variations[d.id]?.some(v=>v.region===region)
      edge(from,'regions/'+region,documented?'variation':'region')
    }
  }
  for(const r of regions){
    node('regions/'+r.id,r.name,r.id)
    for(const [key] of r.crops)edge('regions/'+r.id,'ingredients/'+key,r.id==='mumbai'?'historical':'grows')
  }
  for(const c of groups){
    node('communities/'+c.id,c.name)
    for(const d of c.dishes)edge('dishes/'+d.id,'communities/'+c.id,'community')
  }
  for(const item of pantry){
    const key=item.id
    node('ingredients/'+key,item.name)
    if(crop(key)!==key)edge('ingredients/'+key,'ingredients/'+crop(key),'derived')
  }
  for(const f of stories){
    node('collections/'+f.id,f.data.title,f.data.cover,f.data.theme)
    for(const s of f.data.sections)edge('collections/'+f.id,'dishes/'+s.dish,'collection')
  }
  return {graph,dishes,stories,groups,pantry}
}
