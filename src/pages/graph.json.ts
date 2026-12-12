import { catalog, crop } from '../lib/catalog'
import { ingredients } from '../lib/ingredients'
import { regions } from '../lib/schema'

export async function GET(){
  const entries=await catalog()
  return Response.json({
    languages:['en','mr'],
    dishes:entries.map(({id,data:d})=>({id,name:d.name,regions:d.regions,communities:d.communities,
      ingredients:d.ingredients.map(c=>c[0]),sources:d.sources})),
    ingredients:ingredients(entries).map(({id,name})=>({id,name,derivedFrom:id===crop(id)?undefined:crop(id)})),
    regions:regions.map(r=>({id:r.id,name:r.name,crops:r.crops.map(c=>c[0]),historical:r.id==='mumbai',sources:r.sources}))
  })
}
