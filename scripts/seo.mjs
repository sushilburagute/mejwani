import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { loadEnv } from 'vite'
import { deployment } from './discovery.mjs'

const output=process.env.SEO_OUTPUT_DIR || 'dist'
const contents=new Map()
function read(file){
  if(!contents.has(file))contents.set(file,readFileSync(join(output,file),'utf8'))
  return contents.get(file)
}
const {site,indexable}=deployment(loadEnv('production',process.cwd(),['SITE_URL','VERCEL_']))
const pages=readdirSync(output,{recursive:true}).filter(path=>path.endsWith('index.html'))
const paths=pages.map(page=>'/'+page.replaceAll('\\','/').replace(/index\.html$/,''))

test('production domain selection never uses a preview hostname',()=>{
  const env={VERCEL_URL:'branch.test',VERCEL_PROJECT_PRODUCTION_URL:'production.test',VERCEL_ENV:'preview'}
  assert.deepEqual(deployment(env),{site:'https://production.test',indexable:false})
  assert.deepEqual(deployment({...env,VERCEL_ENV:'production',SITE_URL:'https://food.test/'}),
    {site:'https://food.test',indexable:true})
  assert.equal(deployment({}).indexable,false)
  assert.throws(()=>deployment({VERCEL_ENV:'production'}))
  for(const SITE_URL of ['http://food.test','https://food.test/mr','https://user:pass@food.test','https://food.test/?a=b']){
    assert.throws(()=>deployment({SITE_URL}))
  }
})

test('robots and sitemap cover exactly the canonical public pages',()=>{
  assert(paths.includes('/')&&paths.includes('/mr/'))
  assert(read('robots.txt').includes('Sitemap: '+site+'/sitemap.xml'))
  const locs=Array.from(read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1])
  assert.deepEqual(locs.sort(),paths.filter(p=>!p.endsWith('/saved/')).map(p=>site+p).sort())
})

test('each page has unique localized metadata, canonical links, reciprocal alternates and a real cover',()=>{
  const titles=new Set(),descriptions=new Set()
  for(const path of paths){
    const head=read(path.slice(1)+'index.html').split('</head>')[0]
    const mr=path.startsWith('/mr/')
    const unprefixed=mr?path.slice(3):path
    const canonical=site+path
    const meta=key=>head.split('="'+key+'" content="')[1]?.split('"')[0]
    const title=head.match(/<title>(.+?)<\/title>/)?.[1]
    const description=meta('description')
    assert(title&&description&&!titles.has(title)&&!descriptions.has(description),path)
    titles.add(title)
    descriptions.add(description)
    assert.equal((head.match(/rel="canonical"/g)??[]).length,1,path)
    assert(head.includes('rel="canonical" href="'+canonical+'"'),path)
    for(const code of ['en','mr','x-default']){
      const alternate=(code==='mr'?'/mr':'')+unprefixed
      assert(paths.includes(alternate)&&head.includes('hreflang="'+code+'" href="'+site+alternate+'"'),path)
    }
    assert.equal(meta('robots').startsWith('noindex'),!indexable||path.endsWith('/saved/'),path)
    assert.equal(meta('og:url'),canonical)
    assert.equal(meta('og:locale'),mr?'mr_IN':'en_IN')
    assert.equal(meta('twitter:image'),meta('og:image'))
    const image=new URL(meta('og:image'))
    assert.equal(image.origin,site)
    assert(existsSync(join(output,image.pathname))&&meta('og:image:alt'),path)
  }
})

test('recipe, breadcrumb and collection markup refers to visible content in the same language',()=>{
  for(const path of paths){
    const html=read(path.slice(1)+'index.html')
    const data=Array.from(html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs),m=>JSON.parse(m[1]))
    const schema=kind=>data.find(entry=>entry['@type']===kind)
    const prefix=path.startsWith('/mr/')?'/mr/':'/'
    if(path===prefix)assert.equal(schema('WebSite').url,site+'/')
    else if(path!==prefix+'saved/'){
      const crumbs=schema('BreadcrumbList').itemListElement
      assert.equal(crumbs[0].item,site+prefix)
      assert.equal(crumbs.at(-1).item,site+path)
    }
    if(path.startsWith(prefix+'dishes/')&&path!==prefix+'dishes/'){
      const dish=schema('Recipe')
      assert.equal(dish.url,site+path)
      assert.equal(dish.inLanguage,prefix==='/'?'en':'mr')
      assert.equal(dish.aggregateRating,undefined)
      assert(dish.recipeInstructions.every((s,i)=>s.position===i+1&&s.text.length>0))
      const image=new URL(dish.image.contentUrl)
      assert.equal(image.origin,site)
      assert(existsSync(join(output,image.pathname))&&dish.image.creditText,path)
      if(image.pathname.endsWith('.webp'))assert(dish.image.license&&dish.image.acquireLicensePage)
    }
    if(path===prefix+'dishes/')assert.equal(schema('ItemList').numberOfItems,JSON.parse(read('graph.json')).dishes.length)
    for(const entry of schema('ItemList')?.itemListElement??[]){
      const url=new URL(entry.url)
      assert.equal(url.origin,site)
      assert(url.pathname.startsWith(prefix+'dishes/')&&html.includes('href="'+url.pathname+'"'),path)
    }
  }
})
