import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { thumbnail } from '../lib/display'
import outline from '../data/outline.json'
import type { Lang, Summary } from '../lib/catalog'
import type { regions } from '../lib/schema'

// Representative locations on the Natural Earth outline, then label centres.
const positions:Record<string,[number,number,number,number]>={
  konkan:[88,384,85,337], mumbai:[57,248,90,195], 'western-maharashtra':[173,322,313,302],
  kolhapur:[150,423,254,451],khandesh:[224,105,201,54],
  marathwada:[296,232,328,177],vidarbha:[476,133,509,62]
}
export default function Atlas({lang,items,places}:{lang:Lang,items:Summary[],places:typeof regions}){
  const i=lang==='mr'?1:0
  const root=i?'/mr/':'/'
  const [selected,setSelected]=useState(places[0].id)
  useEffect(()=>{
    const sync=()=>setSelected(places.find(r=>r.id===location.hash.slice(1))?.id??places[0].id)
    sync()
    window.addEventListener('hashchange',sync)
    return ()=>window.removeEventListener('hashchange',sync)
  },[places])
  const current=places.find(r=>r.id===selected)!
  const dishes=items.filter(d=>d.regions.includes(selected))
  function choose(id:string){
    location.hash=id
    setSelected(id)
  }
  return <div className="atlas">
    <div className="cartography">
    <select value={selected} onChange={e=>choose(e.target.value)} aria-label={i?'प्रदेश निवडा':'Choose a region'}>
      {places.map(r=><option key={r.id} value={r.id}>{r.name[i]}</option>)}
    </select>
    <div className="map">
      <svg viewBox="0 0 660 530" aria-hidden="true">
        <defs>
          <path id="land" d={outline}/>
          <linearGradient id="hills" x1="0" y1="1" x2="1" y2="0">
            <stop stopColor="#9eb590"/><stop offset=".48" stopColor="#c1cfab"/><stop offset="1" stopColor="#d8dbb5"/>
          </linearGradient>
        </defs>
        <g stroke="#829a76" strokeLinejoin="round" fill="none">
          {[48,26,10].map(w=><use key={w} href="#land" strokeWidth={w} opacity=".09"/>)}
          <use href="#land" fill="url(#hills)" strokeWidth="2"/>
        </g>
        <g transform="translate(556 421)" stroke="#697c61">
          <circle r="26" fill="none"/><path d="M-38 0H38M0 36V-35M-10 14 0-33 10 14 0 7Z" fill="#fffbef"/>
          <path d="M0-33V7L-10 14Z" fill="#697c61"/>
          <text y="-47" textAnchor="middle" fill="#42553f" stroke="none" fontSize="23">{i?'उ':'N'}</text>
        </g>
        {places.map(({id})=>{
          const [x,y,lx,ly]=positions[id]
          return <line key={id} x1={x} y1={y} x2={lx} y2={ly} stroke="#445b40" strokeWidth="1.6"/>
        })}
      </svg>
      {places.map(r=>{
        const [x,y,lx,ly]=positions[r.id]
        return <button key={r.id} aria-pressed={selected===r.id} onClick={()=>choose(r.id)}
          style={{left:lx/6.6+'%',top:ly/5.3+'%'}}>
          <span>{r.name[i]}</span>
          <i style={{left:'calc(50% + '+(x-lx)/6.6+'cqw)',top:'calc(50% + '+(y-ly)/6.6+'cqw)'}}/>
        </button>
      })}
    </div>
    </div>
    <section aria-live="polite">
      <h2><a href={root+'regions/'+selected+'/'}>
        <img src={thumbnail('/photos/'+selected+'.webp',320)} width="110" height="96" alt=""/>
        <span>{current.name[i]}<span className="second-name" lang={i?'en':'mr'}>{current.name[1-i]}</span></span>
        <ArrowUpRight size={24}/>
      </a></h2>
      <p>{current.description[i]}</p>
      <h3>{selected==='mumbai'?(i?'पूर्वीची पिके':'Historically grown'):(i?'भागातील पिके':'Regional crops')}</h3>
      <div className="tags">{current.crops.map(c=><a className="chip" key={c[0]} href={root+'ingredients/'+c[0]+'/'}>{c[i+1]}</a>)}</div>
      <h3>{i?'पदार्थ':'Dishes'}</h3>
      <div className="dish-links">{dishes.map(d=><a key={d.id} href={root+'dishes/'+d.id+'/'}>{d.name[i]}</a>)}</div>
    </section>
  </div>
}
