import { crop } from '../lib/catalog'
import { archive } from '../lib/graph'
import { variations } from '../lib/variations'
import { regions } from '../lib/schema'
import { communityId } from '../lib/communities'

export async function GET(){
  const {graph,dishes:entries,stories,groups,pantry}=await archive()
  return Response.json({
    languages:['en','mr'],
    ...graph,
    collections:stories.map(({id,data:f})=>({id,name:f.title,dishes:f.sections.map(s=>s.dish),sources:f.sources})),
    dishes:entries.map(({id,data:d})=>({id,name:d.name,regions:d.regions,communities:d.communities,
      communityIds:d.communities.map(c=>communityId(c[0])),variations:variations[id]??[],
      ingredients:d.ingredients.map(c=>c[0]),sources:d.sources})),
    communities:groups.map(({id,name,dishes})=>({id,name,dishes:dishes.map(d=>d.id)})),
    ingredients:pantry.map(({id,name})=>({id,name,derivedFrom:id===crop(id)?undefined:crop(id)})),
    regions:regions.map(r=>({id:r.id,name:r.name,crops:r.crops.map(c=>c[0]),historical:r.id==='mumbai',sources:r.sources}))
  })
}
