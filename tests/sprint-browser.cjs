const {chromium}=require('playwright')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const {mkdirSync}=require('node:fs')
const folder='.check/final-sprint'
mkdirSync(folder,{recursive:true})

async function verify(browser,origin,width,height){
  const mobile=width===390
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile})
  page.setDefaultTimeout(4800)
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url().endsWith('/sprint-strike')) requests.push(r.postDataJSON())})
  page.on('response',r=>{if(!r.ok()) errors.push(r.status()+' '+r.url())})
  const get=selector=>page.locator(selector)
  const text=selector=>get(selector).textContent()
  const press=async selector=>{
    const b=get(selector)
    await b.waitFor({state:'visible'})
    assert.equal(await b.isEnabled(),true,selector)
    if(mobile) await b.tap()
    else{
      for(let i=0;i<20;i++){
        if(await b.evaluate(el=>document.activeElement===el))return page.keyboard.press('Enter')
        await page.keyboard.press('Tab')
      }
      throw Error('Keyboard cannot reach '+selector)
    }
  }
  const shot=async name=>{
    await page.screenshot({path:folder+'/'+width+'-'+name+'.png',fullPage:true})
    const bounds=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight])
    assert.ok(bounds[0]<=width && bounds[1]<=height,name+' overflow '+bounds)
    console.log(width,name,bounds.join('x'))
  }
  await page.goto(origin)
  await shot('entrance')
  await press('#play')
  assert.equal(await text('#left'),'7 / 7 turns left')
  assert.ok(await get('#launch').isDisabled())
  await press('#menuButton')
  await press('#resume')
  const results=[]
  async function room(id,actions,left,score,picture){
    const before=requests.length
    const promise=await text('#promise')
    for(const action of actions){
      await press('#'+action)
      if(picture==='decision'&&action==='test-disconnect')await shot('decision')
    }
    assert.equal(await text('#left'),left+' / 7 turns left')
    assert.equal(await get('#quote').isVisible(),false)
    assert.equal(requests.length,before)
    assert.equal(await get('#tests .test').count(),2)
    if(picture && picture!=='decision') await shot(picture)
    await press('#launch')
    if(picture==='decision'){
      await get('#arena.hit').waitFor()
      await page.waitForTimeout(430)
      await shot('strike')
    }
    await get('#next').waitFor()
    const actual={promise,phrase:await text('#quote'),risk:await text('#risk')}
    assert.ok(promise.includes(actual.phrase.slice(1,-1)))
    assert.equal(await text('#breakdown div:last-child b'),String(score))
    const visible=await get('#blocks button').evaluateAll(blocks=>blocks.map(b=>getComputedStyle(b).opacity==='1'))
    assert.equal(visible[0],score>0)
    const extras=visible.slice(1).reduce((sum,stood)=>sum+(stood?1:-2),0)
    assert.equal(visible[0]?5+extras:0,score)
    if(score===0)await shot('loss-impact')
    assert.equal(await text('#arenaFoot'),(results[id]?'Replay · ':'')+'Scripted fallback')
    if(results[id])assert.deepEqual(actual,results[id])
    else results.push(actual)
    if(picture)await shot(['impact','archive-impact','spire-impact'][id])
    await press('#next')
  }
  await shot('opening')
  await room(0,['build','test-disconnect','build'],4,7,'decision')
  await room(1,['test-empty-index'],3,5,'archive')
  await room(2,['test-disconnect','build','test-conflict'],0,6,'spire')
  await page.waitForTimeout(390)
  await shot('results')
  assert.equal(await text('#grade'),'Gold!')
  assert.equal(await text('#total'),'18 points · 3 of 3 saved')
  assert.deepEqual(requests,[0,1,2].map(id=>({id,seed:1042})))
  await press('#rooms .report:first-child summary')
  assert.equal(await text('#rooms .report:first-child p:first-of-type'),results[0].phrase)
  await press('#replay')
  await room(0,['build'],6,0)
  await room(1,['test-empty-index','build','cut'],3,5)
  await room(2,['test-disconnect'],2,5)
  assert.equal(await text('#grade'),'Sprint failed')
  assert.equal(await text('#total'),'10 points · 2 of 3 saved')
  assert.equal(requests.length,3)
  await shot('failed')
  await press('#new')
  assert.equal(await text('#runID'),'Seed #1043')
  assert.notEqual(await text('#promise'),results[0].promise)
  assert.equal(await text('#left'),'7 / 7 turns left')
  assert.equal(await text('#points'),'0')
  assert.equal(await get('#path .saved,#path .failed').count(),0)
  results.length=0
  await page.emulateMedia({reducedMotion:'reduce'})
  await room(0,['test-large-file','build','blocks .block:nth-child(2)','test-large-file'],4,6)
  await room(1,['test-empty-index','test-slow-query','build'],1,3)
  assert.equal(await text('#actionCount'),'0 / 1 actions')
  assert.ok(await get('#launch').isDisabled())
  await room(2,['test-conflict'],0,5)
  assert.equal(await text('#grade'),'Bronze!')
  assert.equal(await text('#total'),'14 points · 3 of 3 saved')
  assert.deepEqual(requests.slice(3),[0,1,2].map(id=>({id,seed:1043})))
  await shot('bronze')
  assert.equal(page.url(),origin+'/?seed=1043')
  await page.reload()
  await press('#play')
  assert.equal(await text('#runID'),'Seed #1043')
  const saved=results.splice(0)
  // Simulate a hung picker and a failed response. No provider is configured.
  let release
  const gate=new Promise(done=>{release=done})
  await page.route('**/sprint-strike',async r=>{
    if(r.request().postDataJSON().id===0)await gate
    return r.abort().catch(()=>{})
  })
  await press('#test-large-file')
  await press('#launch')
  await press('#skip')
  await get('#next').waitFor()
  release()
  assert.equal(await text('#arenaFoot'),'Scripted fallback')
  assert.equal(await text('#quote'),saved[0].phrase)
  assert.equal(await text('#breakdown div:last-child b'),'5')
  await press('#next')
  results.push(saved[0])
  await room(1,['test-empty-index'],5,5)
  await room(2,['test-conflict'],4,5)
  assert.deepEqual(results,saved)
  assert.equal(await text('#grade'),'Silver!')
  assert.equal(await text('#total'),'15 points · 3 of 3 saved')
  await shot('silver')
  await page.unroute('**/sprint-strike')
  await press('#receipt .practice')
  await get('#enter').waitFor()
  assert.equal(page.url(),origin+'/practice')
  await press('.practiceNav a')
  await get('#play').waitFor()
  assert.equal(page.url(),origin+'/')
  await press('#entrance .practice')
  await get('#enter').waitFor()
  await press('.practiceNav a')
  await press('#play')
  await press('#menuButton')
  await press('#menu a[href="/practice"]')
  await get('#enter').waitFor()
  assert.equal(page.url(),origin+'/practice')
  assert.deepEqual(errors,[])
  console.log(width,'PASS campaign, replay, failure, new seed, practice and return')
}
;(async()=>{
  const {gameServer}=await import('../server.mjs')
  const {serverConfig}=await import('../config.mjs')
  const {makePicker}=await import('../picker.mjs')
  const config=serverConfig({PORT:'52176'})
  const server=gameServer(config,makePicker(null))
  server.listen(config.port,config.host)
  await once(server,'listening')
  let browser
  try{
    browser=await chromium.launch({channel:'chrome'})
    const result=await Promise.allSettled([verify(browser,config.origin,1366,840),verify(browser,config.origin,390,844)])
    for(const entry of result)if(entry.status==='rejected'){console.error(entry.reason);process.exitCode=1}
  }finally{server.close();await browser?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


