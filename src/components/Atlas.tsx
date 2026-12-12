import { useEffect, useState } from 'react'
import outline from '../data/outline.json'
import type { Lang, Summary } from '../lib/catalog'
import type { regions } from '../lib/schema'

// Representative locations, projected to match the Natural Earth outline.
const positions:Record<string,number[]>={
  konkan:[88,384], mumbai:[57,248], 'western-maharashtra':[173,322],
  kolhapur:[150,423],khandesh:[224,105],marathwada:[296,232],vidarbha:[476,133]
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
  return <div className="atlas">
    <div className="map">
      <svg viewBox="0 0 660 530" aria-hidden="true"><path d={outline} fill="#e1dfbd" stroke="#858a56" strokeWidth="1.7"/></svg>
      {places.map(r=><button key={r.id} style={{left:positions[r.id][0]/6.6+'%',top:positions[r.id][1]/5.3+'%'}}
        aria-pressed={selected===r.id} onClick={()=>{location.hash=r.id;setSelected(r.id)}}>{r.name[i]}</button>)}
    </div>
    <section aria-live="polite">
      <h2><a href={root+'regions/'+selected+'/'}>{current.name[i]} ↗</a></h2>
      <p>{current.description[i]}</p>
      <h3>{selected==='mumbai'?(i?'पूर्वीची पिके':'Historically grown'):(i?'भागातील पिके':'Regional crops')}</h3>
      <div className="tags">{current.crops.map(c=><a className="chip" key={c[0]} href={root+'ingredients/'+c[0]+'/'}>{c[i+1]}</a>)}</div>
      <h3>{i?'पदार्थ':'Dishes'}</h3>
      <div className="dish-links">{dishes.map(d=><a key={d.id} href={root+'dishes/'+d.id+'/'}>{d.name[i]}</a>)}</div>
    </section>
  </div>
}
