import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Bean, BookOpen, ChevronLeft, ChevronRight, Citrus, CookingPot, Droplet, Fish, Leaf, MapPin, Milk, Search, Sprout, UsersRound, Wheat } from 'lucide-react'
import type { Lang } from '../lib/catalog'
import type { FoodGraphData } from '../lib/graph'
import { thumbnail } from '../lib/display'
import aliases from '../data/aliases.json'
import '../graph.css'

type Node = FoodGraphData['nodes'][number]
type Edge = FoodGraphData['edges'][number]
type Pair = [string,string]
const types = {
  dishes: {label:['Dish','पदार्थ'], icon:CookingPot},
  regions: {label:['Region','प्रदेश'], icon:MapPin},
  ingredients: {label:['Ingredient','जिन्नस'], icon:Sprout},
  communities: {label:['Community','समुदाय'], icon:UsersRound},
  collections: {label:['Collection','विशेषांक'], icon:BookOpen}
}
const typeOf=(node:Node)=>types[node.id.split('/')[0] as keyof typeof types]
// Each pair reads from the current focus to its neighbour, in either direction.
const relations:Record<Edge['kind'],[Pair,Pair]>={
  uses:[['Made with','साहित्य'],['Used in','यापासून बनवतात']],
  region:[['Associated region','प्रदेश'],['Regional dish','प्रादेशिक पदार्थ']],
  community:[['Community','समुदाय'],['Community dish','समुदायातील पदार्थ']],
  grows:[['Local crop','स्थानिक पीक'],['Grown in','पिकाचा प्रदेश']],
  historical:[['Historic crop','पूर्वीचे पीक'],['Once grown in','पूर्वीची लागवड']],
  derived:[['Made from','मूळ पीक'],['Processed into','प्रक्रियेतून तयार होणारे जिन्नस']],
  collection:[['Featured dish','विशेषांकातील पदार्थ'],['Featured in','या विशेषांकात']],
  variation:[['Regional variation','प्रादेशिक प्रकार'],['Local variation of','स्थानिक प्रकार असलेला पदार्थ']]
}
const pageSize=6
const initial={id:'ingredients/kokum',filter:'',page:0}
const starters=['ingredients/kokum','dishes/misal-pav','regions/konkan','ingredients/rice']
const normalize=(s:string)=>s.normalize('NFC').toLowerCase().replace(/[\s\u200b-\u200d-]/g,'')

const ingredients:Record<string,typeof Sprout>={
  'moth-bean':Bean,'white-peas':Bean,'green-peas':Bean,'chana-dal':Bean,chickpea:Bean,soybean:Bean,
  wheat:Wheat,rice:Wheat,sorghum:Wheat,'pearl-millet':Wheat,'finger-millet':Wheat,
  'bay-leaf':Leaf,'curry-leaves':Leaf,'taro-leaves':Leaf,coriander:Leaf,
  fish:Fish,'bombay-duck':Fish,water:Droplet,oil:Droplet,lemon:Citrus,orange:Citrus,milk:Milk
}
function Portrait({node,large=false}:{node:Node,large?:boolean}){
  const [group,id]=node.id.split('/')
  const Icon=(group==='ingredients'&&ingredients[id])||typeOf(node).icon
  return <span className="fg-portrait" aria-hidden="true">
    {node.image?<img src={thumbnail(node.image,large?320:128)} width={large?112:66} height={large?112:66} alt=""/>
      :group==='dishes'?<span className="illustration" data-art={id}/>
      :node.id==='ingredients/kokum'?<svg viewBox="0 0 100 100" fill="none">
        <g stroke="#33573d" strokeWidth="2" strokeLinecap="round">
          <path d="M70 11Q58 28 41 34L20 36M58 25Q46 42 60 55M40 34Q27 43 32 53"/>
          <path d="M55 26Q40 7 17 23Q38 35 55 26M58 26Q90 11 91 49Q70 48 58 26" fill="#4d724a"/>
          <path d="M23 23Q41 20 53 26M60 26Q83 28 89 46" stroke="#c0c888" strokeWidth="1.5"/>
        </g>
        <path d="M32 45C6 39 4 74 25 77C53 84 60 45 32 45" fill="#8f2c41" stroke="#5d1d37"/>
        <path d="M61 49C35 39 29 83 57 87C89 92 92 42 61 49" fill="#641e35" stroke="#41152e"/>
        <path d="M59 52C48 43 32 73 54 81C48 66 67 63 59 52" fill="#91293f"/>
        <path d="M28 46Q31 39 37 42L34 45L43 49L32 48L26 52L27 47L20 46ZM58 50L54 44L62 48L71 46L67 50L72 54L62 52L56 56L55 52L47 52Z" fill="#597541"/>
        <path d="M17 59Q18 54 22 53M47 65Q48 60 51 59" stroke="#efb098" strokeWidth="3" strokeLinecap="round"/>
      </svg>:<Icon size={large?46:26} strokeWidth={1.4}/>}
  </span>
}

function NodeSearch({nodes,choose,i}:{nodes:Node[],choose:(id:string)=>void,i:number}){
  const id=useId()
  const [query,setQuery]=useState('')
  const [active,setActive]=useState(0)
  const [open,setOpen]=useState(false)
  const term=normalize(query)
  const results=term?nodes.flatMap(node=>{
    const words=[...node.name,...node.theme??[],node.id.split('/')[1],...aliases[node.id as keyof typeof aliases]??[]].map(normalize)
    const rank=words.includes(term)?0:words.some(w=>w.startsWith(term))?1:words.some(w=>w.includes(term))?2:3
    return rank===3?[]:[{node,rank}]
  }).sort((a,b)=>a.rank-b.rank):[]
  const expanded=open&&Boolean(term)
  const label=i?'पदार्थ, जिन्नस किंवा प्रदेश शोधा':'Dish, ingredient or region'
  function pick(node:Node){
    setOpen(false)
    setQuery('')
    choose(node.id)
  }
  useEffect(()=>{
    if(expanded)document.getElementById(id+'-'+active)?.scrollIntoView({block:'nearest'})
  },[id,active,expanded,term])
  return <div className="fg-search">
    <Search size={19}/>
    <input type="search" role="combobox" value={query} autoComplete="off" placeholder={label}
      aria-label={i?'पदार्थ, जिन्नस, प्रदेश, समुदाय किंवा विशेषांक शोधा':'Find a dish, ingredient, region, community or collection'}
      aria-autocomplete="list" aria-controls={id} aria-expanded={expanded}
      aria-activedescendant={expanded&&results[active]?id+'-'+active:undefined}
      onFocus={()=>setOpen(true)} onBlur={()=>setOpen(false)}
      onChange={e=>{setQuery(e.target.value);setActive(0);setOpen(true)}}
      onKeyDown={e=>{
        if(e.nativeEvent.isComposing)return
        if(e.key==='Escape'&&expanded){e.preventDefault();setOpen(false)}
        if(!results.length)return
        if(e.key==='Enter'&&expanded){e.preventDefault();pick(results[active].node)}
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){
          e.preventDefault()
          setOpen(true)
          setActive((active+(e.key==='ArrowDown'?1:-1)+results.length)%results.length)
        }
      }}/>
    <div className="fg-options" hidden={!expanded} role="listbox" id={id} aria-label={i?'शोधाचे निकाल':'Search results'}
      onMouseDown={e=>e.preventDefault()}>
      {results.map(({node},index)=><div key={node.id} className="fg-option" data-node={node.id}
        role="option" aria-selected={active===index} id={id+'-'+index} onClick={()=>pick(node)}>
        <span>{node.name[i]} <small lang={i?'en':'mr'}>{node.name[1-i]}</small></span>
        <small>{typeOf(node).label[i]}</small>
      </div>)}
      {!results.length&&<p role="status">{i?'काही सापडलं नाही. दुसरं नाव वापरून पाहा.':'No matches. Try another name.'}</p>}
    </div>
  </div>
}

type Connection={node:Node,label:Pair}
function Branch({links,choose,i}:{links:Connection[],choose:(id:string)=>void,i:number}){
  return <div className="fg-branch" style={{gridTemplateRows:links.length?'repeat('+links.length+',1fr)':undefined}}>
    {links.length>0&&<svg className="fg-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {links.map(({node},n)=>{
        const y=(n+.5)*100/links.length
        return <path key={node.id} d={'M0 '+y+' C55 '+y+' 45 50 100 50'} vectorEffect="non-scaling-stroke"/>
      })}
    </svg>}
    {links.map(({node,label})=><button type="button" className="fg-neighbor" key={node.id} data-node={node.id} onClick={()=>choose(node.id)}>
      <Portrait node={node}/>
      <span><small>{label[i]}</small><strong>{node.name[i]}</strong></span>
    </button>)}
  </div>
}

export default function FoodGraph({lang,graph}:{lang:Lang,graph:FoodGraphData}){
  const i=lang==='mr'?1:0
  const num=(n:number)=>n.toLocaleString(i?'mr-IN':'en-IN')
  const nodes=useMemo(()=>new Map(graph.nodes.map(node=>[node.id,node])),[graph.nodes])
  const [state,setState]=useState(initial)
  const center=useRef<HTMLAnchorElement>(null)
  const refocus=useRef(false)
  useLayoutEffect(()=>{
    if(!refocus.current)return
    refocus.current=false
    center.current?.focus({preventScroll:true})
    center.current?.scrollIntoView({block:'nearest'})
  },[state])
  const selected=nodes.get(state.id)??nodes.get(initial.id)!
  const groups=new Map<string,Connection[]>()
  for(const edge of graph.edges){
    if(edge.from!==selected.id&&edge.to!==selected.id)continue
    const reverse=edge.to===selected.id
    const node=nodes.get(reverse?edge.from:edge.to)!
    const label=relations[edge.kind][reverse?1:0]
    const key=edge.kind+(reverse?'-in':'')
    if(!groups.has(key))groups.set(key,[])
    groups.get(key)!.push({node,label})
  }
  // Interleave relationships so a dish with many ingredients still shows its region.
  const filter=groups.has(state.filter)?state.filter:''
  const compare=filter==='variation'
  const links=filter?groups.get(filter)!:[...groups.values()].flatMap(group=>group.map((link,n)=>({...link,n}))).sort((a,b)=>a.n-b.n)
  const pages=Math.ceil(links.length/pageSize)
  const page=state.page>=0&&state.page<pages?state.page:0
  const visible=links.slice(page*pageSize,(page+1)*pageSize)
  const middle=Math.floor(visible.length/2)
  useEffect(()=>{
    function sync(){
      const params=new URLSearchParams(location.search)
      const page=Number(params.get('page'))-1
      setState({id:params.get('node')||initial.id,filter:params.get('via')??'',page:Number.isInteger(page)?page:0})
    }
    sync()
    window.addEventListener('popstate',sync)
    window.addEventListener('pageshow',sync)
    return ()=>{window.removeEventListener('popstate',sync);window.removeEventListener('pageshow',sync)}
  },[])
  function navigate(id:string,via='',page=0){
    const url=new URL(location.href)
    url.searchParams.set('node',id)
    if(via)url.searchParams.set('via',via)
    else url.searchParams.delete('via')
    if(page)url.searchParams.set('page',String(page+1))
    else url.searchParams.delete('page')
    if(url.href!==location.href)history.pushState(history.state,'',url)
    window.dispatchEvent(new Event('filterschange'))
    refocus.current=true
    setState({id,filter:via,page})
  }
  return <section className="food-graph" data-pagefind-ignore aria-label={i?'खाद्यसंस्कृतीतील नाती':'Food connections'}>
    <div className="fg-tools">
      <NodeSearch nodes={graph.nodes} choose={navigate} i={i}/>
      <div className="fg-start">
        <span>{i?'इथून सुरुवात करा':'Start with'}</span>
        {starters.map(id=>nodes.get(id)).map(node=>node&&<button type="button" key={node.id}
          aria-pressed={node.id===selected.id} onClick={()=>navigate(node.id)}>{node.name[i]}</button>)}
      </div>
    </div>
    <div className="fg-panel">
      <div className="fg-toolbar">
        <p role="status">{selected.name[i]} · {num(links.length)} {i?'संबंध':links.length===1?'connection':'connections'}</p>
        {groups.size>1&&<label className="fg-filter">
          <select aria-label={i?'संबंधानुसार पाहा':'Filter connections'} value={filter}
            onChange={e=>navigate(selected.id,e.target.value)}>
            <option value="">{i?'सर्व संबंध':'All connections'}</option>
            {[...groups].map(([key,group])=><option key={key} value={key}>{group[0].label[i]} ({num(group.length)})</option>)}
          </select>
        </label>}
      </div>
      <div className="fg-network" data-single={visible.length<=1}>
        <div className="fg-center" data-node={selected.id}>
          <a ref={center} href={(i?'/mr/':'/')+selected.id+'/'+(compare?'#variations':'')}>
            <Portrait node={selected} large/>
            <div>
              <small>{typeOf(selected).label[i]}</small>
              <h2>{selected.name[i]}</h2>
              <span className="fg-alt" lang={i?'en':'mr'}>{selected.name[1-i]}</span>
              <span className="fg-open">{compare?(i?'प्रकारांची तुलना करा':'Compare variations'):(i?'वाचा':'Read more')} <ArrowUpRight size={17}/></span>
            </div>
          </a>
        </div>
        <Branch links={visible.slice(0,middle)} choose={navigate} i={i}/>
        <Branch links={visible.slice(middle)} choose={navigate} i={i}/>
      </div>
      {pages>1&&<div className="fg-pager">
        <button type="button" aria-label={i?'मागील संबंध':'Previous connections'} disabled={!page}
          onClick={()=>navigate(selected.id,filter,page-1)}><ChevronLeft size={20}/></button>
        <span aria-live="polite">{num(page*pageSize+1)}–{num(page*pageSize+visible.length)} / {num(links.length)}</span>
        <button type="button" className="fg-next" aria-label={i?'पुढील संबंध':'Next connections'} disabled={page===pages-1}
          onClick={()=>navigate(selected.id,filter,page+1)}><ChevronRight size={20}/></button>
      </div>}
    </div>
  </section>
}
