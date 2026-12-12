import { useEffect, useState } from 'react'
import { Bookmark, Clock3, SlidersHorizontal } from 'lucide-react'
import type { Summary, Lang } from '../lib/catalog'

export function Save({id,name,lang,onToggle}:{id:string,name:string,lang:Lang,onToggle?:(id:string)=>void}) {
  const [saved,setSaved]=useState(false)
  const [error,setError]=useState(false)
  const key='saved:'+id
  useEffect(()=>{try{setSaved(localStorage.getItem(key)==='1')}catch{}},[key])
  const label=lang==='mr'?(saved?'काढा':'जपा'):(saved?'Remove':'Save')
  return <button className="save" aria-label={label+' '+name} title={label} aria-pressed={saved} onClick={()=>{
    try{
      if(saved)localStorage.removeItem(key)
      else localStorage.setItem(key,'1')
      setSaved(!saved)
      onToggle?.(id)
    }catch{setError(true)}
  }}><Bookmark size={18} fill={saved?'currentColor':'none'}/>{error&&<small>{lang==='mr'?'साठवता आले नाही':'Storage unavailable'}</small>}</button>
}
export default function DishList({lang,items,filter=false,saved=false}:{lang:Lang,items:Summary[],filter?:boolean,saved?:boolean}){
  const i=lang==='mr'?1:0
  const [category,setCategory]=useState('')
  const [sort,setSort]=useState('')
  const [ids,setIds]=useState<string[]>([])
  const [ready,setReady]=useState(false)
  const root=i?'/mr/dishes/':'/dishes/'
  useEffect(()=>{
    try{if(saved)setIds(items.filter(d=>localStorage.getItem('saved:'+d.id)==='1').map(d=>d.id))}catch{}
    setReady(true)
  },[items,saved])
  const cats:Record<string,string[]>={
    breakfast:['Breakfast','न्याहारी'],snack:['Snacks','खाऊ'],main:['Mains','मुख्य पदार्थ'],bread:['Breads','भाकरी व पोळ्या'],sweet:['Sweets','गोड पदार्थ'],drink:['Drinks','पेये'],side:['Sides','तोंडीलावणी']
  }
  const list=items.filter(d=>(!saved||ids.includes(d.id))&&(!category||d.category===category))
  if(sort==='time')list.sort((a,b)=>a.minutes-b.minutes)
  if(sort==='ease')list.sort((a,b)=>b.ease-a.ease)
  if(sort==='spice')list.sort((a,b)=>b.spice-a.spice)
  const num=(n:number)=>n.toLocaleString(i?'mr-IN':'en-IN')
  return <>
    {filter&&<div className="filters flex flex-wrap items-center gap-3">
      <SlidersHorizontal size={18}/>
      <select aria-label={i?'प्रकार':'Category'} value={category} onChange={e=>setCategory(e.target.value)}>
        <option value="">{i?'सर्व प्रकार':'All categories'}</option>
        {Object.entries(cats).filter(([k])=>items.some(d=>d.category===k)).map(([k,v])=><option key={k} value={k}>{v[i]}</option>)}
      </select>
      <select aria-label={i?'क्रम':'Sort'} value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="">{i?'नावानुसार':'By name'}</option>
        <option value="time">{i?'कमी वेळ':'Quickest'}</option>
        <option value="ease">{i?'सोपे':'Easiest'}</option>
        <option value="spice">{i?'जास्त तिखट':'Spiciest'}</option>
      </select>
      <span aria-live="polite">{num(list.length)} {i?'पदार्थ':'dishes'}</span>
    </div>}
    {ready&&!list.length&&<p className="empty">{i?'अजून कोणताही पदार्थ जपलेला नाही.':'No dishes saved on this device yet.'} <a href={root}>{i?'पदार्थ पाहा':'Explore dishes'}</a></p>}
    <div className="dish-grid">{list.map(d=><article key={d.id}>
      <a href={root+d.id+'/'}>
        <div className="still">{d.image?<img src={d.image} alt="" width="500" height="380" loading="lazy"/>:<span className="seal" aria-hidden="true" lang="mr">{d.name[1]}</span>}</div>
        <div className="meta"><span>{cats[d.category][i]}</span><span><Clock3 size={14}/> {num(d.minutes)} {i?'मि.':'min'}</span></div>
        <h3>{d.name[i]}</h3><p>{d.name[1-i]}</p>
      </a>
      <Save id={d.id} name={d.name[i]} lang={lang} onToggle={id=>setIds(old=>old.filter(x=>x!==id))}/>
    </article>)}</div>
  </>
}
