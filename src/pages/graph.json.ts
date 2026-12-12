import { catalog, crop } from '../lib/catalog'
import { ingredients } from '../lib/ingredients'
import { regions } from '../lib/schema'
import { communities, communityId } from '../lib/communities'

export async function GET(){
  const entries=await catalog()
  return Response.json({
    languages:['en','mr'],
    dishes:entries.map(({id,data:d})=>({id,name:d.name,regions:d.regions,communities:d.communities,
      communityIds:d.communities.map(c=>communityId(c[0])),
      ingredients:d.ingredients.map(c=>c[0]),sources:d.sources})),
    communities:communities(entries).map(({id,name,dishes})=>({id,name,dishes:dishes.map(d=>d.id)})),
    ingredients:ingredients(entries).map(({id,name})=>({id,name,derivedFrom:id===crop(id)?undefined:crop(id)})),
    regions:regions.map(r=>({id:r.id,name:r.name,crops:r.crops.map(c=>c[0]),historical:r.id==='mumbai',sources:r.sources}))
  })
}
