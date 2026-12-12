import { useEffect, useState } from 'react'
import { Bookmark, Clock3, SlidersHorizontal, ChefHat, Flame, Heart } from 'lucide-react'
import type { Summary, Lang } from '../lib/catalog'
import { readScores } from '../lib/scores'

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
type Place={id:string,name:string[]}
const noPlaces:Place[]=[]
const defaults={category:'',region:'',sort:''}
export default function DishList({lang,items,filter=false,saved=false,places=noPlaces}:{lang:Lang,items:Summary[],filter?:boolean,saved?:boolean,places?:Place[]}){
  const i=lang==='mr'?1:0
  const [filters,setFilters]=useState(defaults)
  const {category,region,sort}=filters
  const [love,setLove]=useState<Record<string,number>>({})
  const [ids,setIds]=useState<string[]>([])
  const [ready,setReady]=useState(false)
  const root=i?'/mr/dishes/':'/dishes/'
  useEffect(()=>{
    function sync(){
      try{if(saved)setIds(items.filter(d=>localStorage.getItem('saved:'+d.id)==='1').map(d=>d.id))}catch{}
      if(filter){
        const query=new URLSearchParams(location.search)
        const selected=query.get('sort')??''
        setFilters({
          category:items.find(d=>d.category===query.get('category'))?.category??'',
          region:places.find(p=>p.id===query.get('region'))?.id??'',
          sort:['time','ease','spice','love'].includes(selected)?selected:''
        })
      }
      if(filter||saved)setLove(Object.fromEntries(items.map(d=>[d.id,readScores(d.id)?.[0]??0])))
      setReady(true)
    }
    sync()
    window.addEventListener('popstate',sync)
    window.addEventListener('pageshow',sync)
    return ()=>{
      window.removeEventListener('popstate',sync)
      window.removeEventListener('pageshow',sync)
    }
  },[items,saved,filter,places])
  function apply(next:typeof defaults){
    setFilters(next)
    const url=new URL(location.href)
    for(const [key,value] of Object.entries(next)){
      if(value)url.searchParams.set(key,value)
      else url.searchParams.delete(key)
    }
    history.replaceState(history.state,'',url)
    window.dispatchEvent(new Event('filterschange'))
  }
  const cats:Record<string,string[]>={
    breakfast:['Breakfast','न्याहारी'],snack:['Snacks','खाऊ'],main:['Mains','मुख्य पदार्थ'],bread:['Breads','भाकरी व पोळ्या'],sweet:['Sweets','गोड पदार्थ'],drink:['Drinks','पेये'],side:['Sides','तोंडीलावणी']
  }
  const list=items.filter(d=>(!saved||ids.includes(d.id))&&(!category||d.category===category)&&(!region||d.regions.includes(region)))
  if(filter||saved)list.sort((a,b)=>a.name[i].localeCompare(b.name[i],lang))
  if(sort==='time')list.sort((a,b)=>a.minutes-b.minutes)
  if(sort==='ease')list.sort((a,b)=>b.ease-a.ease)
  if(sort==='spice')list.sort((a,b)=>b.spice-a.spice)
  if(sort==='love')list.sort((a,b)=>love[b.id]-love[a.id])
  const hasRatings=list.some(d=>love[d.id]>0)
  const num=(n:number)=>n.toLocaleString(i?'mr-IN':'en-IN')
  return <>
    {filter&&<div className="filters flex flex-wrap items-center gap-3">
      <SlidersHorizontal size={18}/>
      <select aria-label={i?'प्रकार':'Category'} value={category} onChange={e=>apply({...filters,category:e.target.value})}>
        <option value="">{i?'सर्व प्रकार':'All categories'}</option>
        {Object.entries(cats).filter(([k])=>items.some(d=>d.category===k)).map(([k,v])=><option key={k} value={k}>{v[i]}</option>)}
      </select>
      <select aria-label={i?'प्रदेश':'Region'} value={region} onChange={e=>apply({...filters,region:e.target.value})}>
        <option value="">{i?'सर्व प्रदेश':'All regions'}</option>
        {places.map(p=><option key={p.id} value={p.id}>{p.name[i]}</option>)}
      </select>
      <select aria-label={i?'क्रम':'Sort'} value={sort} onChange={e=>apply({...filters,sort:e.target.value})}>
        <option value="">{i?'नावानुसार':'By name'}</option>
        <option value="time">{i?'कमी वेळ':'Quickest'}</option>
        <option value="ease">{i?'सोपे':'Easiest'}</option>
        <option value="spice">{i?'जास्त तिखट':'Spiciest'}</option>
        <option value="love">{i?'माझी आवड':'My ratings'}</option>
      </select>
      {(category||region||sort)&&<button className="text-link" onClick={()=>apply(defaults)}>{i?'सर्व दाखवा':'Reset'}</button>}
      <span aria-live="polite">{num(list.length)} {i?'पदार्थ':list.length===1?'dish':'dishes'}</span>
    </div>}
    {sort==='love'&&list.length>0&&<p className="rating-help" role="status">{hasRatings
      ?(i?'या उपकरणावर सर्वाधिक आवडलेले पदार्थ आधी दिसतात.':'Dishes you rated most highly on this device appear first.')
      :(i?'या यादीतील पदार्थांना तुम्ही अजून गुण दिलेले नाहीत. पदार्थ उघडून ‘तुमचे मत’ या भागात गुण द्या.':'You haven’t rated any dishes in this list yet. Open a recipe and choose “Rate this dish” to rank it here.')}</p>}
    {ready&&!list.length&&<p className="empty">{saved?(i?'अजून कोणताही पदार्थ जपलेला नाही.':'No dishes saved on this device yet.'):(i?'या निवडीत सध्या पदार्थ नाहीत.':'No dishes match these filters.')} <a href={root}>{i?'सर्व पदार्थ पाहा':'Browse all dishes'}</a></p>}
    <div className="dish-grid">{list.map(d=><article key={d.id}>
      <a href={root+d.id+'/'}>
        <div className="still">{d.image?<img src={d.image} alt="" width="500" height="380" loading="lazy"/>:<span className="seal" aria-hidden="true" lang="mr">{d.name[1]}</span>}</div>
        <div className="meta"><span>{cats[d.category][i]}</span><span><Clock3 size={14}/> {num(d.minutes)} {i?'मि.':'min'}</span></div>
        <h3>{d.name[i]}</h3><p lang={i?'en':'mr'}>{d.name[1-i]}</p>
        {filter&&<div className="origins">{d.regions.map(id=>places.find(p=>p.id===id)?.name[i]).join(' · ')}</div>}
        {(filter||saved)&&<div className="scores">
          <span><Flame size={15}/>{i?'तिखटपणा':'Heat'} {num(d.spice)}/{num(5)}</span>
          <span><ChefHat size={15}/>{i?'सोपेपणा':'Ease'} {num(d.ease)}/{num(5)}</span>
          {love[d.id]>0&&<span><Heart size={15}/>{i?'माझी आवड':'My rating'} {num(love[d.id])}/{num(5)}</span>}
        </div>}
      </a>
      <Save id={d.id} name={d.name[i]} lang={lang} onToggle={id=>setIds(old=>old.filter(x=>x!==id))}/>
    </article>)}</div>
  </>
}
