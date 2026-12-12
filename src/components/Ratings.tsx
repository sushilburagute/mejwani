import { useEffect, useRef, useState } from 'react'
import { Heart, Flame, ChefHat } from 'lucide-react'
import type { Lang } from '../lib/catalog'
import { readScores } from '../lib/scores'

const shared=import.meta.env.PUBLIC_SHARED_RATINGS==='true'
type Aggregate={count:number,averages:number[]}
export default function Ratings({id,lang}:{id:string,lang:Lang}){
  const mr=lang==='mr'
  const key='rating:'+id
  const [scores,setScores]=useState([0,0,0])
  const [stats,setStats]=useState<Aggregate>()
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  const initialRead=useRef<AbortController|null>(null)
  const num=(n:number)=>n.toLocaleString(lang,{maximumFractionDigits:1})
  useEffect(()=>{
    setScores(readScores(id)??[0,0,0])
    if(!shared)return
    const controller=new AbortController()
    initialRead.current=controller
    fetch('/api/ratings?id='+id,{signal:controller.signal}).then(async res=>{
      if(!res.ok)throw Error()
      const data=await res.json()
      if(!controller.signal.aborted)setStats(data)
    }).catch(()=>{
      if(!controller.signal.aborted)setStatus(mr?'वाचकांची मते मिळाली नाहीत.':'Reader ratings unavailable.')
    })
    return ()=>controller.abort()
  },[id,mr])
  const axes=mr?['आवड','तिखटपणा','सोपेपणा']:['Overall love','Spice level','Ease of making']
  const icons=[Heart,Flame,ChefHat]
  async function save(){
    initialRead.current?.abort()
    setBusy(true)
    let local=false
    try{
      localStorage.setItem(key,JSON.stringify(scores))
      local=true
      if(shared){
        const voter=localStorage.getItem('voter')||crypto.randomUUID()
        localStorage.setItem('voter',voter)
        const res=await fetch('/api/ratings?id='+id,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({voter,scores})})
        if(!res.ok)throw Error()
        setStats(await res.json())
      }
      setStatus(shared?(mr?'मत नोंदवले.':'Rating submitted.'):(mr?'या उपकरणावर जतन केले.':'Saved on this device.'))
    }catch{
      setStatus(local?(mr?'फक्त या उपकरणावर जतन केले. पुन्हा प्रयत्न करा.':'Saved locally only. Please retry.'):(mr?'मत जतन करता आले नाही.':'Unable to save rating.'))
    }finally{setBusy(false)}
  }
  return <section className="rating">
    <h3>{mr?'तुमचे मत':'Rate this dish'}</h3>
    <p>{mr?'५ म्हणजे सर्वाधिक आवड, सर्वात तिखट किंवा सर्वात सोपे.':'Five means most loved, hottest or easiest.'}</p>
    {stats&&<p>{stats.count? (mr?'वाचकांची सरासरी':'Reader averages')+' ('+num(stats.count)+')':(mr?'अजून मते नाहीत.':'No reader ratings yet.')}</p>}
    {axes.map((label,k)=>{
      const Icon=icons[k]
      return <div className="axis" key={label} role="radiogroup" aria-label={label}>
        <span>{label} {stats&&stats.count>0&&<b>{num(stats.averages[k])}/{num(5)}</b>}</span>
        {[1,2,3,4,5].map(n=><label key={n}>
          <input type="radio" name={'score-'+k} value={n} disabled={busy} aria-label={label+' '+num(n)} checked={scores[k]===n}
            onChange={()=>{setScores(scores.map((s,j)=>k===j?n:s));setStatus('')}}/>
          <Icon size={21} aria-hidden="true" fill={scores[k]>=n?'currentColor':'none'}/>
        </label>)}
      </div>
    })}
    <button className="primary" disabled={busy||scores.includes(0)} onClick={save}>{mr?'मत नोंदवा':'Save rating'}</button>
    <small role="status">{status||(!shared?(mr?'फक्त या उपकरणावर':'On this device only'):'')}</small>
  </section>
}
