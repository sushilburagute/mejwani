import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import ratings from '../api/ratings.mjs'
import sharp from 'sharp'

const read=path=>readFileSync(path,'utf8')
const graph=JSON.parse(read('dist/graph.json'))
const pages=readdirSync('dist',{recursive:true}).filter(path=>path.endsWith('.html'))
test('published bilingual recipes and graph edges',()=>{
  const credits=JSON.parse(read('src/data/credits.json'))
  const names=new Set(graph.ingredients.map(row=>row.id))
  for(const ingredient of graph.ingredients){
    if(ingredient.derivedFrom)assert(names.has(ingredient.derivedFrom),ingredient.id)
  }
  for(const region of graph.regions){
    assert(graph.dishes.some(d=>d.regions.includes(region.id)),region.id)
    for(const crop of region.crops)assert(names.has(crop),crop)
  }
  for(const dish of graph.dishes){
    assert(dish.regions.length>0)
    assert(dish.sources.length>0)
    for(const id of dish.ingredients)assert(names.has(id),id)
    for(const prefix of ['','mr/']){
      const html=read('dist/'+prefix+'dishes/'+dish.id+'/index.html')
      const json=html.match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)
      assert(json,dish.id)
      const recipe=JSON.parse(json[1])
      const photo=credits[dish.id]
      if(photo){
        assert.equal(recipe.image.creditText,photo.author,dish.id)
        assert.equal(recipe.image.license,photo.link,dish.id)
        assert.equal(recipe.image.acquireLicensePage,photo.source,dish.id)
        assert.equal(new URL(recipe.image.contentUrl).pathname,'/photos/'+dish.id+'.webp')
        assert(html.includes('href="/'+prefix+'credits/#'+dish.id+'"'),dish.id)
      }
      assert.equal(recipe.name,dish.name[prefix?1:0])
      assert.equal(recipe.recipeIngredient.length,dish.ingredients.length)
      assert(recipe.recipeInstructions.length)
    }
  }
  assert.equal(graph.ingredients.find(x=>x.id==='chilli-powder').derivedFrom,'red-chilli')
})
test('ingredient forms, community links and search records match both languages',()=>{
  const index=JSON.parse(read('dist/search-index.json'))
  const targets=new Set(index.map(row=>row.path))
  assert.equal(index.length,targets.size)
  for(const item of index){
    for(const prefix of ['','mr/'])assert(existsSync('dist/'+prefix+item.path+'/index.html'),item.path)
    for(const id of item.dishes??[])assert(targets.has('dishes/'+id),id)
  }
  for(const group of graph.communities){
    assert(targets.has('communities/'+group.id))
    const dishes=graph.dishes.filter(d=>d.communityIds.includes(group.id)).map(d=>d.id)
    assert.deepEqual(group.dishes,dishes)
  }
  for(const [id,form,parent] of [['tarri-poha','flattened-rice','rice'],['ukadiche-modak','rice-flour','rice'],['solkadhi','coconut-milk','coconut']]){
    const dish=graph.dishes.find(d=>d.id===id)
    assert(dish.ingredients.includes(form))
    assert.equal(graph.ingredients.find(c=>c.id===form).derivedFrom,parent)
    assert(index.find(c=>c.path==='ingredients/'+parent).dishes.includes(id))
  }
})
test('built links, local assets, developer backlink and language counterparts',()=>{
  assert(pages.length>0)
  assert(existsSync('dist/pagefind/pagefind.js'))
  for(const page of pages){
    const html=read('dist/'+page)
    assert(html.includes('https://sush.dev'),page)
    const route=page.replaceAll('\\','/').replace(/index\.html$/,'')
    const other=route.startsWith('mr/')?route.slice(3):'mr/'+route
    assert(html.includes('href="/'+other+'" id="locale"'),page)
    for(const [,href] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)){
      const path=href.split(/[?#]/)[0]
      assert(existsSync('dist'+path+(path.endsWith('/')?'index.html':'')),page+' → '+href)
    }
  }
})
test('every photograph has a credit, a matching source file and responsive derivatives',async()=>{
  const credits=JSON.parse(read('src/data/credits.json'))
  const files=readdirSync('public/photos')
  assert.equal(Object.keys(credits).length,files.length)
  assert.equal(new Set(Object.values(credits).map(c=>c.source)).size,files.length)
  for(const file of files){
    const entry=credits[file.replace('.webp','')]
    assert(entry?.title&&entry.author&&entry.license&&entry.link&&entry.source,file)
    assert.equal(new URL(entry.link).protocol,'https:')
    const source=await sharp('dist/photos/'+file).metadata()
    for(const width of [128,320,640]){
      const thumb=await sharp('dist/thumbs/'+width+'/'+file).metadata()
      assert.equal(thumb.width,Math.min(width,source.width),file)
      assert(Math.abs(thumb.width*source.height/source.width-thumb.height)<=1,file)
    }
  }
})
test('shared rating validation and Redis REST response handling',async t=>{
  process.env.UPSTASH_REDIS_REST_URL='https://example.invalid'
  process.env.UPSTASH_REDIS_REST_TOKEN='test-value'
  const calls=[]
  t.mock.method(globalThis,'fetch',async (_,init)=>{
    calls.push(JSON.parse(init.body))
    return Response.json({result:['2','9','6','5']})
  })
  const id=graph.dishes[0].id
  const send=(id,scores)=>ratings.fetch(new Request('https://example.invalid/api/ratings?id='+id,scores?{
    method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({scores,voter:'e5b1d982-9793-4241-8c7a-ab759d80511e'})
  }:{}))
  assert.equal((await send('unknown')).status,404)
  for(const scores of [[0,1,1],[5,5,6],[2.1,4,4],[4,4]])assert.equal((await send(id,scores)).status,400)
  assert.equal(calls.length,0)
  assert.deepEqual(await (await send(id)).json(),{count:2,averages:[4.5,3,2.5]})
  assert.equal(calls[0][0],'HMGET')
  assert.equal((await send(id,[3,4,5])).status,200)
  assert.equal(calls[1][0],'EVAL')
  assert.deepEqual(calls[1].slice(-3),[3,4,5])
})
