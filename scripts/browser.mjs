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
    await page.evaluate(()=>document.fonts.ready)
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

  for(const prefix of ['/','/mr/']){
    await visit(prefix+'map/')
    for(const width of [320,375,768,1024,1440]){
      await page.setViewportSize({width,height:840})
      const buttons=await page.locator('.map button').evaluateAll(els=>els.map(el=>{
        const {left,right,top,bottom,height,width}=el.getBoundingClientRect()
        const {x,y}=el.querySelector('i').getBoundingClientRect()
        return {left,right,top,bottom,height,width,name:el.textContent,
          size:parseFloat(getComputedStyle(el).fontSize),ownsPin:el.contains(document.elementFromPoint(x+5,y+5))}
      }))
      assert.equal(buttons.length,7)
      for(const [index,b] of buttons.entries()){
        const context=prefix+'map/ '+width+' '+b.name
        assert(b.size>=14&&b.height>=40&&b.width>=40&&b.left>=0&&b.right<=width,context)
        assert(b.ownsPin,context+' marker unreachable')
        for(const other of buttons.slice(index+1)){
          assert(b.left>=other.right||other.left>=b.right||b.top>=other.bottom||other.top>=b.bottom,
            context+' overlaps '+other.name)
        }
      }
    }
    await page.setViewportSize({width:320,height:840})
    await page.locator('.cartography select').selectOption('kolhapur')
    await visible('.atlas h2 a[href="'+prefix+'regions/kolhapur/"]')
    assert.equal(new URL(page.url()).hash,'#kolhapur')
    await page.goBack()
    await page.waitForFunction(()=>document.querySelector('.cartography select').value==='konkan')
    await visit(prefix+'dishes/pandhra-rassa/')
    const facts=await page.locator('.facts span').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().top))
    assert.equal(facts.length,4)
    assert(facts[0]===facts[1]&&facts[1]<facts[2]&&facts[2]===facts[3],prefix+'recipe facts')
  }
  console.log('Map label spacing, pin targets, region selector, history and mobile recipe facts passed')
  for(const prefix of ['/','/mr/']){
    await visit(prefix)
    assert.equal(await page.locator('.menu-items a').count(),8)
    const featured=await page.locator('.arch image').getAttribute('href')
    assert.equal(await page.locator('link[rel="preload"][as="image"]').getAttribute('href'),featured)
    assert.equal(new URL(await page.locator('meta[property="og:image"]').getAttribute('content')).pathname,featured)
    await page.locator('.arch').click()
    await visible('.zoom')
    assert.equal(await page.locator('.zoom img').getAttribute('src'),featured)
    await visit(prefix)
    await page.locator('.lead-dish .still').click()
    await page.locator('.zoom').click()
    await visible('#photograph[open]')
    assert.equal(await page.locator('#photograph img').getAttribute('src'),await page.locator('.zoom img').getAttribute('src'))
    assert.equal(await page.locator('#photograph a').getAttribute('href'),await page.locator('figcaption a').getAttribute('href'))
    await key('/')
    assert(!await page.locator('#search').isVisible())
    await key('Escape')
    assert(await focused('.zoom'))
    await visit(prefix)
    await page.locator('.menu-items a[href$="?category=sweet"]').click()
    await page.waitForFunction(()=>document.querySelector('select[aria-label="Category"],select[aria-label="प्रकार"]')?.value==='sweet')
    await page.locator('.dish-grid a[href$="/ukadiche-modak/"]').click()
    await visible('#cook')
    await page.evaluate(()=>document.fonts.ready)
    const actionRows=await page.locator('.controls :is(#cook,.jump,.save)').evaluateAll(buttons=>
      buttons.map(button=>button.getBoundingClientRect().top))
    assert.equal(actionRows.length,3)
    assert(Math.max(...actionRows)-Math.min(...actionRows)<6,prefix+'mobile recipe controls wrapped')
    await page.locator('#cook').click()
    await visible('#guide[open]')
    const steps=await page.locator('#method .instruction').allTextContents()
    assert(steps.length>1)
    assert.equal(await page.locator('.guide-text').textContent(),steps[0])
    await visible('.prev [data-list]')
    assert.deepEqual(await page.locator('.amounts li').allTextContents(),
      await page.locator('[data-item="coconut"],[data-item="jaggery"],[data-item="cardamom"]').allTextContents())
    await key('ArrowRight')
    assert.equal(await page.locator('.guide-text').textContent(),steps[1])
    await page.locator('[aria-controls="prep"]').click()
    const ingredients=page.locator('#prep input')
    assert.equal(await ingredients.count(),await page.locator('#method li a').count())
    await ingredients.first().check()
    await key('Escape')
    assert(await focused('#cook'))
    await page.locator('#cook').click()
    assert(await ingredients.first().isChecked())
    await page.locator('.next').click()
    for(const step of steps.slice(1)){
      assert.equal(await page.locator('.guide-text').textContent(),step)
      await page.locator('.next').click()
    }
    await visible('#finished')
    await page.locator('.next').click()
    await page.locator('#cook').click()
    assert(!await ingredients.first().isChecked())
    assert.equal(await page.locator('.guide-text').textContent(),steps[0])
    for(const _ of steps)await page.locator('.next').click()
    await page.locator('.again').click()
    assert.equal(await page.locator('.guide-text').textContent(),steps[0])
    assert(!await ingredients.first().isChecked())
    await key('Escape')
    await page.emulateMedia({media:'print'})
    assert(!await page.locator('header').isVisible())
    await visible('#method')
    await page.emulateMedia({media:'screen'})
    await visit(prefix+'ingredients/')
    const filter=page.locator('.pantry-head input')
    await filter.fill(prefix==='/'?'हिंग':'Asafoetida')
    assert.equal(await page.locator('.glossary a:visible').count(),1)
    await visible('.glossary a[href$="/asafoetida/"]')
    await filter.fill('non-existent')
    await visible('.pantry-head + p')
    await filter.fill('')
    assert(await page.locator('.glossary a:visible').count()>70)
  }
  console.log('Category shortcuts, guided steps, checklists, print layout and bilingual pantry passed')
  await visit('/dishes/?region=western-maharashtra')
  await page.waitForFunction(()=>document.querySelector('.region-filter select').value==='western-maharashtra')
  for(const width of [320,375]){
    await page.setViewportSize({width,height:840})
    for(const field of await page.locator('.filters select').all()){
      const fits=await field.evaluate(el=>{
        const ctx=document.createElement('canvas').getContext('2d')
        const style=getComputedStyle(el)
        ctx.font=style.font
        return ctx.measureText(el.selectedOptions[0].text).width<=el.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)
      })
      assert(fits,'Truncated filter at '+width)
    }
  }
  await visit('/mr/dishes/')
  const titles=await page.locator('.dish-grid h3').allTextContents()
  assert.deepEqual(titles,[...titles].sort((a,b)=>a.localeCompare(b,'mr')))
  await page.locator('select').nth(2).selectOption('love')
  await visible('.rating-help')
  assert.equal(await page.locator('.scores .lucide-heart').count(),0)
  await page.getByRole('combobox',{name:'प्रदेश'}).selectOption('konkan')
  await page.getByRole('combobox',{name:'प्रकार'}).selectOption('drink')
  await page.locator('select').nth(2).selectOption('spice')
  assert.equal(await page.locator('.dish-grid article').count(),3)
  await visible('.dish-grid a[href="/mr/dishes/kairiche-panhe/"]')
  await page.locator('#locale').click()
  await visible('.dish-grid a[href="/dishes/solkadhi/"]')
  await page.waitForFunction(()=>document.querySelector('select[aria-label="Category"]')?.value==='drink')
  assert.deepEqual(await page.locator('select').evaluateAll(els=>els.map(e=>e.value)),['konkan','drink','spice'])
  assert.equal(await page.locator('.dish-grid .scores').count(),3)
  await page.locator('.dish-grid a').first().click()
  await page.goBack()
  await page.waitForFunction(()=>document.querySelectorAll('.dish-grid article').length===3)
  console.log('Marathi ordering, compound filters, back navigation and shareable state passed')

  for(const [prefix,examples] of [
    ['/',[['तांदूळ','ukadiche-modak'],['wada pav','vada-pav'],['Dadar','vada-pav'],['Koli','narali-bhat'],['Undre','ukadiche-modak'],['आंबा श्रीखंड','amrakhand'],['savji chicken','saoji-chicken']]],
    ['/mr/',[['jowar','bhakri'],['kokum','solkadhi'],['pohe','tarri-poha'],['पुरीची','misal-pav'],['onion pakora','kanda-bhaji'],['aam panna','kairiche-panhe']]]
  ]){
    await visit(prefix)
    await key('/')
    const input=page.locator('#search input')
    await visible('.results a')
    assert.equal(await page.locator('.results a').count(),4)
    await key('ArrowDown')
    assert(await focused('.results a'))
    await key('ArrowUp')
    assert(await focused('#search input'))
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
