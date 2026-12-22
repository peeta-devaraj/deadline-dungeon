// Run with Playwright and local Chrome, like tests/deep-browser.cjs.
// Only the loopback server participates. Replays must not ask for new strikes.
const {chromium}=require('playwright')
const {once}=require('node:events')
const {mkdirSync}=require('node:fs')
const assert=require('node:assert/strict')
const folder='.check/rival'
mkdirSync(folder,{recursive:true})

async function verify(browser,origin,width){
  const touch=width===390,height=touch?844:840
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
  p.setDefaultTimeout(5000)
  const errors=[],calls=[]
  p.on('pageerror',error=>errors.push(error.message))
  p.on('request',r=>{
    if(!r.url().startsWith(origin+'/'))errors.push('external request')
    if(r.url().endsWith('/deep-strike'))calls.push(r.postDataJSON())
  })
  const get=s=>p.locator(s)
  const text=s=>get(s).textContent()
  async function press(s){
    const button=get(s)
    await button.waitFor()
    if(touch)return button.tap()
    await button.focus()
    await p.keyboard.press('Enter')
  }
  async function shot(name,ms=600){
    await p.waitForTimeout(ms)
    await p.screenshot({path:folder+'/'+width+'-'+name+'.png',fullPage:true})
    const [w,h]=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight])
    console.log(width,name,w+'x'+h)
    assert.ok(w<=width&&h<=height,'overflow '+name+' '+w+'x'+h)
  }
  const b='#build',n='#test-disconnect',theme='#blocks .block:nth-child(2)'
  const routes=[[b,n,b],['#test-empty-index',b],[b,n],['#test-rate-limit'],['#test-migration','#test-cold-start']]
  const first=[]
  async function play(id,replay,saveExtra){
    await get('#offer').waitFor()
    assert.ok(!await get('#rival').isVisible())
    await press(id<3?'#ambitious':'#reliable')
    const promise=await text('#promise')
    const moves=routes[id].slice()
    if(id===2&&saveExtra)moves.push(theme,n)
    for(const step of moves)await press(step)
    assert.ok(!await get('#rival').isVisible())
    await press('#launch')
    await get('#next').waitFor()
    const record={promise,hit:await text('#hit'),quote:await text('#why q')}
    if(!replay){
      first.push(record)
      assert.ok(!await get('#switchView').isVisible())
      assert.ok(!await get('#rival').isVisible())
      assert.equal(await text('#source'),'Scripted fallback')
    }else{
      assert.deepEqual(record,first[id])
      assert.equal(calls.length,5)
      assert.equal(await text('#source'),'Replay · Scripted fallback')
      assert.ok(await get('#rival').isVisible())
      assert.deepEqual(await get('#rival .side>span').allTextContents(),['Previous Attempt','Current Replay'])
    }
  }
  await p.goto(origin+'/deep?seed=1042')
  await press('#begin')
  for(let i=0;i<5;i++){
    await play(i,false,false)
    if(i===2){
      assert.equal(first[i].hit,'Network Lost · Ambitious')
      assert.equal(await text('#points div:last-child b'),'0')
      await shot('first')
    }
    await press('#next')
  }
  await get('#grade').waitFor()
  assert.equal(await text('#summary'),'27 points · 4 of 5 contracts kept')
  assert.equal(calls.length,5)
  assert.ok(!await get('#runComparison').isVisible())
  await press('#replay')
  for(let i=0;i<5;i++){
    await play(i,true,true)
    if(i===2){
      assert.equal(await text('#rival h2'),'Contract rescued')
      assert.equal(await text('#rescue b'),'Themes saved')
      assert.ok(await get('#rescue').isVisible())
      assert.equal(await text('#rival .change'),'+8 pts')
      assert.deepEqual(await get('#rival .side b').allTextContents(),['0 pts','8 pts'])
      assert.deepEqual(await get('#rival .side strong').allTextContents(),['Failed','Kept'])
      assert.deepEqual(await get('#rival .echo>span').allTextContents(),['✓ Network Lost','✓ Network Lost','Untested','✓ Network Lost'])
      assert.equal(await text('#rival .collapsed b'),'Themes')
      assert.equal(await text('#rival .changed.survived b'),'Themes')
      assert.equal(await text('#rival .track button:last-child span:last-child'),'Test Themes Network Lost')
      await shot('sync',800)
      await press('#rival .track button:first-child')
      assert.equal(await get('#rival .built').count(),4)
      assert.equal(await get('#rival .boards').getByText('Untested',{exact:true}).count(),4)
      await press('#rival .track button:nth-child(2)')
      assert.equal(await get('#rival .boards').getByText('Untested',{exact:true}).count(),2)
      await press('#rival .track button:last-child')
      assert.equal(await get('#rival .boards').getByText('Untested',{exact:true}).count(),1)
      await shot('turn-3',100)
      await press('#rival .marker button')
      assert.equal(await get('#rival .collapsed').count(),1)
      await press('#switchView')
      assert.ok(await get('#receipt').isVisible())
      assert.equal(await text('#points div:last-child b'),'8')
      await press('#switchView')
      assert.ok(await get('#rival').isVisible())
      assert.equal(await text('#time'),'3 / 11 turns left')
    }
    await press('#next')
  }
  await get('#grade').waitFor()
  assert.equal(await text('#grade'),'Gold')
  assert.deepEqual(await get('#runComparison .side b').allTextContents(),['27 pts','35 pts'])
  assert.deepEqual(await get('#runComparison .side strong').allTextContents(),['4/5 kept','5/5 kept'])
  assert.deepEqual(await get('#runComparison .change').allTextContents(),['+8 pts','+1 kept'])
  await shot('summary',2100)
  const sync='#history details:nth-child(3)'
  await press(sync+' summary')
  await press(sync+' .track button:nth-child(2)')
  assert.equal(await text(sync+' .marker span'),'After turn 2')
  await press(sync+' summary')
  await p.emulateMedia({reducedMotion:'reduce'})
  await press('#replay')
  for(let i=0;i<5;i++){
    await play(i,true,false)
    if(i===2){
      assert.equal(await text('#rival h2'),'Contract lost')
      assert.equal(await text('#rival .change'),'−8 pts')
      await shot('reversal',50)
    }
    await press('#next')
  }
  await get('#grade').waitFor()
  assert.deepEqual(await get('#runComparison .change').allTextContents(),['−8 pts','−1 kept'])
  await press('#replay')
  await press('#ambitious')
  for(let i=0;i<3;i++)await press(b)
  await press('#launch')
  await get('#next').waitFor()
  assert.equal(await get('#rival .echo').count(),8)
  assert.equal(await text('#rival .echo:last-child b'),'Chat')
  await shot('full-scope',50)
  await press('#next')
  await press('#ambitious')
  for(const action of [b,theme,'#test-empty-index','#cut'])await press(action)
  await press('#launch')
  await get('#next').waitFor()
  assert.equal(await text('#rival .echo:last-child .row span'),'Cut')
  await press('#rival .track button:nth-child(2)')
  assert.equal(await text('#rival .echo:last-child>span'),'✓ Index missing')
  await press('#next')
  for(let i=2;i<5;i++){
    await play(i,true,false)
    await press('#next')
  }
  await get('#grade').waitFor()
  assert.equal(calls.length,5)
  await press('#new')
  assert.equal(await text('#seed'),'Seed #1043')
  assert.equal(await get('.side').count(),0)
  await press('#reliable')
  await press('#test-large-file')
  await press('#launch')
  await get('#next').waitFor()
  assert.ok(!await get('#rival').isVisible())
  assert.equal(calls.length,6)
  await p.goto(origin+'/deep?seed=1042')
  await p.reload()
  await press('#begin')
  await play(0,false,false)
  assert.equal(calls.length,7)
  assert.equal(await get('.side').count(),0)
  assert.deepEqual(errors,[])
  console.log(width,'PASS Sync 0 → 8 → 0, totals 27 → 35 → 27, named coverage, turn inspection, new run and reload')
  await p.close()
}
;(async()=>{
  const {gameServer}=await import('../server.mjs')
  const {serverConfig}=await import('../config.mjs')
  const {makePicker}=await import('../picker.mjs')
  const cfg=serverConfig({PORT:'52189'})
  const server=gameServer(cfg,makePicker(null))
  server.listen(cfg.port,cfg.host)
  await once(server,'listening')
  let browser
  try{
    browser=await chromium.launch({channel:'chrome'})
    const results=await Promise.allSettled([1366,390].map(w=>verify(browser,cfg.origin,w)))
    for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
  }finally{server.close();await browser?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
