import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { Lang, Summary } from '../lib/catalog'

type Entry={id:string,name:string[]}
export default function SearchBox({lang,dishes,regions,pantry}:{lang:Lang,dishes:Summary[],regions:Entry[],pantry:Entry[]}) {
  const i=lang==='mr'?1:0, root=i?'/mr/':'/'
  const [value,setValue]=useState('')
  const [matches,setMatches]=useState<string[]>([])
  const q=value.trim().toLowerCase()
  useEffect(()=>{
    setMatches([])
    if(!q)return
    let active=true
    const timer=setTimeout(async()=>{
      try{
        const path='/pagefind/pagefind.js'
        const pagefind=await import(/* @vite-ignore */path)
        const search=await pagefind.search(q)
        const urls=await Promise.all(search.results.slice(0,30).map(async(r:{data:()=>Promise<{url:string}>})=>(await r.data()).url))
        if(active)setMatches(urls)
      }catch{ /* Astro dev has no generated index. Name search is always available. */ }
    },130)
    return ()=>{active=false;clearTimeout(timer)}
  },[q])
  const results=[...dishes.map(d=>({...d,path:root+'dishes/'+d.id+'/'})),...regions.map(r=>({...r,path:root+'regions/'+r.id+'/'})),...pantry.map(r=>({...r,path:root+'ingredients/'+r.id+'/'}))]
  const direct=results.filter(d=>d.name.join(' ').toLowerCase().includes(q))
  const list=Array.from(new Set([...direct,...matches.flatMap(path=>results.filter(d=>d.path===path))]))
  return <div className="finder">
    <div className="flex gap-3 items-center"><Search/><input aria-label={i?'शोधा':'Search'} type="search" placeholder={i?'पदार्थ, जिन्नस, प्रदेश शोधा':'Search dishes, ingredients, regions…'} value={value} onChange={e=>setValue(e.target.value)}/>
    <button aria-label={i?'बंद करा':'Close'} onClick={e=>e.currentTarget.closest('dialog')?.close()}><X/></button></div>
    <div className="results" aria-live="polite">
      {!list.length&&<p>{i?'काही सापडले नाही.':'No matches found.'}</p>}
      {list.map(d=><a key={d.path} href={d.path}>{d.name[i]} <small>{d.name[1-i]}</small></a>)}
    </div>
  </div>
}
