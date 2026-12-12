import type { Dish } from './catalog'

export function communityId(name:string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
}

export function communities(dishes:Dish[]) {
  const groups=new Map<string,{id:string,name:[string,string],dishes:Dish[]}>()
  for(const dish of dishes){
    for(const name of dish.data.communities){
      const id=communityId(name[0])
      const group=groups.get(id)??{id,name,dishes:[] as Dish[]}
      if(!id||group.name.some((label,i)=>name[i]!==label))throw Error('Conflicting community names in '+dish.id)
      group.dishes.push(dish)
      groups.set(id,group)
    }
  }
  return Array.from(groups.values())
}
