export type Kind='dishes'|'regions'|'ingredients'|'communities'|'collections'
export interface Entry {
  path:string
  kind:Kind
  name:string[]
  image?:string
  aliases?:string[]
  dishes?:string[]
}

const suggestions=['dishes/ukadiche-modak','dishes/misal-pav','regions/konkan','ingredients/kokum']
const normal=(s:string)=>s.normalize('NFC').toLowerCase().replace(/[\s\u200b-\u200d-]/g,'')

export function findEntries(entries:Entry[],value:string,fullText:string[]){
  const q=normal(value)
  const byPath=new Map(entries.map(row=>[row.path,row]))
  const found=new Set<Entry>()
  function include(path:string){
    const item=byPath.get(path)
    if(item)found.add(item)
  }
  if(!q)suggestions.forEach(include)
  else {
    const ranked=entries.map(row=>{
      const terms=[...row.name,...row.aliases??[],row.path.split('/')[1]].map(normal)
      const rank=terms.includes(q)?0:terms.some(s=>s.startsWith(q))?1:terms.some(s=>s.includes(q))?2:3
      return {row,rank}
    }).filter(({rank})=>rank<3).sort((a,b)=>a.rank-b.rank)
    for(const {row} of ranked)found.add(row)
    for(const {row,rank} of ranked){
      if(rank===0)row.dishes?.forEach(id=>include('dishes/'+id))
    }
    fullText.forEach(include)
  }
  return [...found]
}
