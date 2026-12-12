import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',headless:true})
const origin='https://mejwani.test'
const problems=[]
try {
  const page=await browser.newPage({viewport:{width:375,height:840}})
  page.setDefaultTimeout(7000)
  page.on('pageerror',e=>problems.push(e.message))
  page.on('console',m=>{if(m.type()==='error')problems.push(m.text())})
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    const file='dist'+url.pathname+(url.pathname.endsWith('/')?'index.html':'')
    if(url.origin!==origin||!existsSync(file)){
      problems.push('Unexpected request '+url)
      return route.abort()
    }
    return route.fulfill({path:file})
  })
  async function visit(path){
    await page.goto(origin+path)
    await page.waitForSelector('astro-island[client="load"][ssr]',{state:'detached'})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false,path)
  }
  const focused=selector=>page.evaluate(sel=>document.activeElement.matches(sel),selector)
  const visible=selector=>page.locator(selector).first().waitFor({state:'visible'})
  const key=k=>page.keyboard.press(k)
  await visit('/map/')
  await page.locator('#menu').click()
  assert(await focused('nav a:first-child'))
  await key('Tab')
  assert(await focused('nav a:nth-child(2)'))
  await key('Escape')
  assert(await focused('#menu'))
  await page.getByRole('button',{name:'Mumbai',exact:true}).click()
  await visible('#locale[href="/mr/map/#mumbai"]')
  await page.locator('#locale').click()
  await visible('.map button[aria-pressed="true"]:has-text("मुंबई")')
  console.log('Mobile keyboard navigation and map language switch passed')

  await visit('/mr/dishes/')
  const titles=await page.locator('.dish-grid h3').allTextContents()
  assert.deepEqual(titles,[...titles].sort((a,b)=>a.localeCompare(b,'mr')))
  await page.locator('select').nth(2).selectOption('love')
  await visible('.rating-help')
  assert.equal(await page.locator('.scores .lucide-heart').count(),0)
  await page.locator('select').nth(1).selectOption('konkan')
  await page.locator('select').first().selectOption('drink')
  await page.locator('select').nth(2).selectOption('spice')
  assert.equal(await page.locator('.dish-grid article').count(),2)
  await page.locator('#locale').click()
  await visible('.dish-grid a[href="/dishes/solkadhi/"]')
  await page.waitForFunction(()=>document.querySelector('select')?.value==='drink')
  assert.deepEqual(await page.locator('select').evaluateAll(els=>els.map(e=>e.value)),['drink','konkan','spice'])
  assert.equal(await page.locator('.dish-grid .scores').count(),2)
  await page.locator('.dish-grid a').first().click()
  await page.goBack()
  await page.waitForFunction(()=>document.querySelectorAll('.dish-grid article').length===2)
  console.log('Marathi ordering, compound filters, back navigation and shareable state passed')

  for(const [prefix,examples] of [
    ['/',[['तांदूळ','ukadiche-modak'],['wada pav','vada-pav'],['Dadar','vada-pav'],['Koli','narali-bhat'],['Undre','ukadiche-modak']]],
    ['/mr/',[['jowar','bhakri'],['kokum','solkadhi'],['pohe','tarri-poha'],['पुरीची','misal-pav']]]
  ]){
    await visit(prefix)
    await key('/')
    const input=page.locator('#search input')
    await visible('.results a')
    assert.equal(await page.locator('.results a').count(),4)
    for(const [term,id] of examples){
      await input.fill(term)
      await visible('.results a[href="'+prefix+'dishes/'+id+'/"]')
    }
    await key('Escape')
  }
  console.log('Direct, cross-script, ingredient and Pagefind results passed')

  await page.setViewportSize({width:1280,height:900})
  await visit('/dishes/narali-bhat/')
  await visible('.story a[href="/communities/koli/"]')
  await page.locator('.story summary').click()
  await visible('.story details a')
  await page.locator('.controls .save').click()
  await page.locator('.rating').scrollIntoViewIfNeeded()
  await page.waitForSelector('.rating input[type=radio]')
  await page.waitForFunction(()=>!document.querySelector('.rating').closest('astro-island').hasAttribute('ssr'))
  const first=page.getByRole('radio',{name:'Overall love 4'})
  await first.check()
  await key('ArrowRight')
  await key('Tab')
  assert(await focused('input[name="score-1"]'))
  await key('Space')
  await key('Tab')
  assert(await focused('input[name="score-2"]'))
  await key('Space')
  await page.getByRole('button',{name:'Save rating'}).click()
  assert.equal(await page.evaluate(()=>localStorage.getItem('rating:narali-bhat')),'[5,1,1]')
  await visit('/mr/saved/')
  await visible('.dish-grid a[href="/mr/dishes/narali-bhat/"]')
  await page.locator('.save').click()
  await visible('.empty')
  await visit('/dishes/?sort=love')
  assert.equal(await page.locator('.dish-grid a').first().getAttribute('href'),'/dishes/narali-bhat/')
  assert.deepEqual(problems,[])
  console.log('History, community, reader scores, sorting and saved recipes passed')
}finally{await browser.close()}
