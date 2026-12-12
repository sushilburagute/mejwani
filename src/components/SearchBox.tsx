import { useEffect, useRef, useState } from 'react'
import { Search, X, Sprout, UsersRound, ArrowUpRight } from 'lucide-react'
import type { Lang } from '../lib/catalog'
import { thumbnail } from '../lib/display'
import { findEntries, type Entry, type Kind } from '../lib/search'

export default function SearchBox({lang}:{lang:Lang}){
  const i=lang==='mr'?1:0, root=i?'/mr/':'/'
  const [entries,setEntries]=useState<Entry[]>([])
  const [failed,setFailed]=useState(false)
  const [value,setValue]=useState('')
  const [matches,setMatches]=useState<string[]>([])
  const [pending,setPending]=useState(false)
  const loading=useRef(false)
  const input=useRef<HTMLInputElement>(null)
  const q=value.trim()
  const labels:Record<Kind,string>=i
    ?{dishes:'पदार्थ',regions:'प्रदेश',ingredients:'जिन्नस',communities:'समुदाय',collections:'विशेषांक'}
    :{dishes:'Dishes',regions:'Regions',ingredients:'Ingredients',communities:'Communities',collections:'Collections'}

  async function load(){
    if(loading.current||entries.length)return
    loading.current=true
    setFailed(false)
    try {
      const res=await fetch('/search-index.json')
      if(!res.ok)throw Error()
      setEntries(await res.json())
    }catch{setFailed(true)}
    finally{loading.current=false}
  }
  useEffect(()=>{
    // The dialog can receive focus before this island has hydrated.
    const el=input.current!
    if(document.activeElement===el){setValue(el.value);void load()}
    const dialog=el.closest('dialog')!
    const clear=()=>setValue('')
    dialog.addEventListener('close',clear)
    return ()=>dialog.removeEventListener('close',clear)
  },[])
  useEffect(()=>{
    setMatches([])
    setPending(Boolean(q)&&!import.meta.env.DEV)
    if(!q||import.meta.env.DEV)return
    let active=true
    const timer=setTimeout(async()=>{
      try{
        const path='/pagefind/pagefind.js'
        const pagefind=await import(/* @vite-ignore */path)
        const search=await pagefind.search(q)
        const urls:string[]=await Promise.all(search.results.slice(0,30).map(async(r:{data:()=>Promise<{url:string}>})=>(await r.data()).url))
        if(active)setMatches(urls.filter(url=>url.startsWith(root)).map(url=>url.slice(root.length).replace(/\/$/,'')))
      }catch{ /* Direct names, aliases and linked dishes work without the full-text index. */ }
      finally{if(active)setPending(false)}
    },150)
    return ()=>{active=false;clearTimeout(timer)}
  },[q,root])

  const results=findEntries(entries,q,matches)
  const groups=[...new Set(results.map(row=>row.kind))]
  return <div className="finder" onKeyDown={e=>{
    if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return
    const links=Array.from(e.currentTarget.querySelectorAll<HTMLAnchorElement>('.results a'))
    if(!links.length)return
    const current=links.findIndex(a=>a===document.activeElement)
    if(current===-1&&document.activeElement!==input.current)return
    e.preventDefault()
    const target=current+(e.key==='ArrowDown'?1:-1)
    if(target===-2)links.at(-1)?.focus()
    else (links[target]??input.current)?.focus()
  }}>
    <div className="flex gap-3 items-center"><Search/>
      <input ref={input} onFocus={load} aria-label={i?'शोधा':'Search'} type="search" placeholder={i?'मेजवानीत शोधा…':'Search Mejwani…'} value={value} onChange={e=>setValue(e.target.value)}/>
      <button aria-label={i?'बंद करा':'Close'} onClick={e=>e.currentTarget.closest('dialog')?.close()}><X/></button>
    </div>
    <div className="results" key={q}>
      <div role="status">
        {failed?<button className="text-link" onClick={load}>{i?'शोध पुन्हा सुरू करा':'Retry loading search'}</button>
        :!entries.length||(!results.length&&pending)?(i?'शोधत आहोत…':'Searching…')
        :!results.length?(i?'काही सापडले नाही.':'No matches found.')
        :<span className="sr-only">{results.length.toLocaleString(lang)} {i?'निकाल':'results'}</span>}
      </div>
      {groups.map(kind=><section key={kind}>
        <h3>{labels[kind]}</h3>
        {results.filter(d=>d.kind===kind).map(d=><a key={d.path} href={root+d.path+'/'}>
          <span className="result-art" aria-hidden="true">
            {d.image?<img src={thumbnail(d.image,128)} width="54" height="50" alt="" loading="lazy"/>:
              d.kind==='dishes'?<span className="illustration" data-art={d.path.split('/')[1]}/>:
              d.kind==='ingredients'?<Sprout size={22}/>:<UsersRound size={22}/>}
          </span>
          <span>{d.name[i]} <small lang={i?'en':'mr'}>{d.name[1-i]}</small></span>
          <ArrowUpRight size={18}/>
        </a>)}
      </section>)}
    </div>
  </div>
}
