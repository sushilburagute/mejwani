import { useEffect, useRef, useState } from 'react'
import { Search, X, ArrowRight, SearchX } from 'lucide-react'
import { entryIcon, icons } from '../lib/icons'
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
    const clear=()=>{if(!dialog.open)setValue('')}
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
  function reset(){
    setValue('')
    input.current?.focus()
  }
  return <div className="finder" onKeyDown={e=>{
    if(e.nativeEvent.isComposing)return
    if(e.key==='Escape'){
      e.preventDefault()
      e.currentTarget.closest('dialog')?.close()
      return
    }
    if(e.key==='Enter'&&e.target===input.current&&q){
      e.currentTarget.querySelector<HTMLAnchorElement>('.results a')?.click()
      return
    }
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
    <div className="finder-bar"><Search size={22}/>
      <input ref={input} onFocus={load} aria-label={i?'शोधा':'Search'} type="search" enterKeyHint="go" placeholder={i?'मेजवानीत शोधा…':'Search Mejwani…'} value={value} onChange={e=>setValue(e.target.value)}/>
      {value&&<button className="clear-query" aria-label={i?'शोध पुसा':'Clear search'} onClick={reset}>{i?'पुसा':'Clear'}</button>}
      <button aria-label={i?'बंद करा':'Close'} onClick={e=>e.currentTarget.closest('dialog')?.close()}><X/></button>
    </div>
    <div role="status" className="sr-only">{failed?(i?'शोध उपलब्ध नाही':'Search unavailable')
      :!entries.length||(!results.length&&pending)?(i?'शोधत आहोत…':'Searching…')
      :results.length.toLocaleString(lang)+' '+(i?'निकाल':'results')}</div>
    <div className="results" key={q}>
      {failed?<button className="text-link" onClick={load}>{i?'शोध पुन्हा सुरू करा':'Retry loading search'}</button>
        :!entries.length||(!results.length&&pending)?<p>{i?'शोधत आहोत…':'Searching…'}</p>
        :!results.length?<div className="no-matches">
          <SearchX size={30}/><h3>{i?'काही सापडले नाही.':'No matches found'}</h3>
          <p>{i?'पदार्थाचे किंवा जिनसाचे नाव मराठीत किंवा इंग्रजीत लिहा.':'Try a dish or ingredient in English or Marathi.'}</p>
          <button className="text-link" onClick={reset}>{i?'सुचवलेले पर्याय पाहा':'Show suggestions'}</button>
        </div>:null}
      {groups.map(kind=>{
        const GroupIcon=icons[kind]
        const rows=results.filter(d=>d.kind===kind)
        return <section key={kind}>
        <h3><GroupIcon size={17}/>{labels[kind]}{q&&<span>{rows.length.toLocaleString(lang)}</span>}</h3>
        {rows.map(d=>{
          const Icon=entryIcon(d.path)
          return <a key={d.path} href={root+d.path+'/'} data-default={q&&d===results[0]?true:undefined}>
          <span className="result-art" aria-hidden="true">
            {d.image?<img src={thumbnail(d.image,128)} width="54" height="50" alt="" loading="lazy"/>:
              d.kind==='dishes'?<span className="illustration" data-art={d.path.split('/')[1]}/>:
              <Icon size={22}/>}
          </span>
          <span>{d.name[i]} <small lang={i?'en':'mr'}>{d.name[1-i]}</small></span>
          <ArrowRight size={18}/>
        </a>})}
      </section>})}
    </div>
    <div className="finder-keys" aria-hidden="true">
      {results.length>0&&<span><kbd>↑</kbd><kbd>↓</kbd>{i?'निवडा':'Navigate'}</span>}
      {results.length>0&&<span className="open-key"><kbd>Enter</kbd>{i?'उघडा':'Open'}</span>}
      <span><kbd>Esc</kbd>{i?'बंद करा':'Close'}</span>
    </div>
  </div>
}
