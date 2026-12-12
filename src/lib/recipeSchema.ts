import credits from '../data/credits.json'
import { local, photo, type Dish, type Lang } from './catalog'
import { photoCaptions } from './photoCaptions'

import { menu } from './categories'

export function recipeSchema({id,data:d}:Dish,lang:Lang,canonical:string){
  const {i,t}=local(lang)
  const path=photo(id)
  const credit=credits[id as keyof typeof credits]
  // The social fallback is a thali. Only describe the dish's own artwork here.
  const image=path?{
    '@type':'ImageObject',contentUrl:new URL(path,canonical).href,
    caption:photoCaptions[id]?.[i]??d.name[i],creditText:credit.author,
    license:credit.link,acquireLicensePage:credit.source
  }:['kat-vada','pej','dhapate'].includes(id)?{
    '@type':'ImageObject',contentUrl:new URL('/illustrations/'+id+'.svg',canonical).href,
    caption:d.name[i]+t(' illustration',' चित्र'),creditText:t('Mejwani','मेजवानी')
  }:undefined
  return {
    '@type':'Recipe','@id':canonical+'#recipe',url:canonical,mainEntityOfPage:canonical,
    name:d.name[i],alternateName:d.name[1-i],description:d.intro[i],image,inLanguage:lang,
    recipeCuisine:t('Maharashtrian','महाराष्ट्रीय'),recipeCategory:menu[d.category][i],
    totalTime:'PT'+d.minutes+'M',recipeYield:String(d.servings),
    recipeIngredient:d.ingredients.map(c=>c[i+1]),
    recipeInstructions:d.steps.map((step,n)=>({'@type':'HowToStep',position:n+1,text:step[i]})),
    citation:d.sources.map(s=>s[1])
  }
}
