import { useEffect, useState } from 'react'
import { Bookmark, Clock3, ChefHat, Flame, Heart, ChevronDown } from 'lucide-react'
import type { Summary, Lang } from '../lib/catalog'
import { readScores } from '../lib/scores'
import { thumbnail, duration } from '../lib/display'
import { menu as cats } from '../lib/categories'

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
const defaults={category:'',region:'',sort:'',variations:''}
export default function DishList({lang,items,filter=false,saved=false,places=noPlaces}:{lang:Lang,items:Summary[],filter?:boolean,saved?:boolean,places?:Place[]}){
  const i=lang==='mr'?1:0
  const [filters,setFilters]=useState(defaults)
  const {category,region,sort,variations}=filters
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
          variations:query.get('variations')==='1'?'1':'',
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
  const list=items.filter(d=>(!saved||ids.includes(d.id))&&(!category||d.category===category)
    &&(variations?d.variants.some(v=>!region||v.region===region):!region||d.regions.includes(region)))
  if(filter||saved)list.sort((a,b)=>a.name[i].localeCompare(b.name[i],lang))
  if(sort==='time')list.sort((a,b)=>a.minutes-b.minutes)
  if(sort==='ease')list.sort((a,b)=>b.ease-a.ease)
  if(sort==='spice')list.sort((a,b)=>b.spice-a.spice)
  if(sort==='love')list.sort((a,b)=>love[b.id]-love[a.id])
  const hasRatings=list.some(d=>love[d.id]>0)
  const num=(n:number)=>n.toLocaleString(i?'mr-IN':'en-IN')
  return <>
    {filter&&<div className="filters">
      <label className="region-filter"><span>{i?'प्रदेश':'Region'}</span>
      <select aria-label={i?'प्रदेश':'Region'} value={region} onChange={e=>apply({...filters,region:e.target.value})}>
        <option value="">{i?'सर्व प्रदेश':'All regions'}</option>
        {places.map(p=><option key={p.id} value={p.id}>{p.name[i]}</option>)}
      </select><ChevronDown size={16}/></label>
      <label><span>{i?'प्रकार':'Category'}</span>
      <select aria-label={i?'प्रकार':'Category'} value={category} onChange={e=>apply({...filters,category:e.target.value})}>
        <option value="">{i?'सर्व प्रकार':'All types'}</option>
        {Object.entries(cats).filter(([k])=>items.some(d=>d.category===k)).map(([k,v])=><option key={k} value={k}>{v[i]}</option>)}
      </select><ChevronDown size={16}/></label>
      <label><span>{i?'क्रम':'Sort by'}</span>
      <select aria-label={i?'क्रम':'Sort'} value={sort} onChange={e=>apply({...filters,sort:e.target.value})}>
        <option value="">{i?'नावानुसार':'By name'}</option>
        <option value="time">{i?'कमी वेळ':'Quickest'}</option>
        <option value="ease">{i?'सोपे':'Easiest'}</option>
        <option value="spice">{i?'जास्त तिखट':'Spiciest'}</option>
        <option value="love">{i?'माझी आवड':'My ratings'}</option>
      </select><ChevronDown size={16}/></label>
      <label className="variant-filter"><input type="checkbox" checked={!!variations}
        onChange={e=>apply({...filters,variations:e.target.checked?'1':''})}/>{i?'प्रादेशिक प्रकार':'Regional variations'}</label>
      <div className="match-count">
        {(category||region||sort||variations)&&<button className="text-link" onClick={()=>apply(defaults)}>{i?'सर्व दाखवा':'Reset'}</button>}
        <span aria-live="polite">{num(list.length)} {i?'पदार्थ':list.length===1?'dish':'dishes'}</span>
      </div>
    </div>}
    {sort==='love'&&list.length>0&&<p className="rating-help" role="status">{hasRatings
      ?(i?'या उपकरणावर सर्वाधिक आवडलेले पदार्थ आधी दिसतात.':'Dishes you rated most highly on this device appear first.')
      :(i?'या यादीतील पदार्थांना तुम्ही अजून गुण दिलेले नाहीत. पदार्थ उघडून ‘तुमचे मत’ या भागात गुण द्या.':'You haven’t rated any dishes in this list yet. Open a recipe and choose “Rate this dish” to rank it here.')}</p>}
    {ready&&!list.length&&<p className="empty">{saved?(i?'अजून कोणताही पदार्थ जपलेला नाही.':'No dishes saved on this device yet.'):(i?'या निवडीत सध्या पदार्थ नाहीत.':'No dishes match these filters.')} <a href={root}>{i?'सर्व पदार्थ पाहा':'Browse all dishes'}</a></p>}
    <div className="dish-grid">{list.map(d=>{
      const variant=variations&&d.variants.find(v=>v.region===region)
      const regions=variations?[...new Set(d.variants.map(v=>v.region))]:d.regions
      const names=regions.map(id=>places.find(p=>p.id===id)?.name[i])
      const selected=region?places.find(p=>p.id===region)?.name[i]:names[0]
      return <article key={d.id}>
      <a href={root+d.id+'/'+(variant?'#variation-'+variant.id:variations?'#variations':'')}>
        <div className="still" data-photo={d.id}>{d.image?<img src={thumbnail(d.image,320)}
          srcSet={thumbnail(d.image,320)+' 320w, '+thumbnail(d.image,640)+' 640w'}
          sizes="(max-width: 580px) 260px, (max-width: 870px) 60vw, 480px"
          alt="" width="500" height="380" loading="lazy"/>:<div className="illustration" data-art={d.id} aria-hidden="true"/>}
          {d.id==='thecha'&&<span className="ingredient-label">{i?'साहित्य':'Ingredients'}</span>}
        </div>
        <div className="dish-info">
          <h3>{d.name[i]}</h3><p className="second-name" lang={i?'en':'mr'}>{d.name[1-i]}</p>
          <div className="meta"><span>{variations?num(d.variants.length)+(i?' प्रकार':' variations'):cats[d.category][i]}</span>
            {filter&&<span className="origin" title={names.join(', ')}>
              <span aria-hidden="true">{selected}{names.length>1?' +'+num(names.length-1):''}</span>
              <span className="sr-only">{names.join(', ')}</span>
            </span>}
          </div>
          <div className="scores">
            <span><Clock3 size={17}/>{duration(d.minutes,lang)}</span>
            {(filter||saved)&&<>
              <span title={i?'तिखटपणा':'Heat'}><Flame size={17}/><span className="score-label">{i?'तिखटपणा':'Heat'}</span>{num(d.spice)}/{num(5)}</span>
              <span title={i?'सोपेपणा':'Ease'}><ChefHat size={17}/><span className="score-label">{i?'सोपेपणा':'Ease'}</span>{num(d.ease)}/{num(5)}</span>
              {love[d.id]>0&&<span><Heart size={17}/><span className="score-label">{i?'माझी आवड':'My rating'}</span>{num(love[d.id])}/{num(5)}</span>}
            </>}
          </div>
        </div>
      </a>
      <Save id={d.id} name={d.name[i]} lang={lang} onToggle={id=>setIds(old=>old.filter(x=>x!==id))}/>
    </article>})}</div>
  </>
}
