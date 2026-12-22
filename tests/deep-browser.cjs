const {chromium}=require('playwright')
const {once}=require('node:events')
const {mkdirSync}=require('node:fs')
const assert=require('node:assert/strict')
const folder='.check/deep-run'
mkdirSync(folder,{recursive:true})

async function verify(browser,origin,width,height){
  const touch=width===390
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
  p.setDefaultTimeout(5000)
  const req=[],errors=[],scores=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('request',r=>{
    if(!r.url().startsWith(origin))errors.push('external request')
    if(r.url().endsWith('/deep-strike'))req.push(r.postDataJSON())
  })
  const get=s=>p.locator(s)
  const text=s=>get(s).textContent()
  const press=async s=>{
    const b=get(s)
    await b.waitFor()
    await p.waitForFunction(s=>!document.querySelector(s).disabled,s)
    if(touch)await b.tap()
    else{
      for(let i=0;i<30;i++){
        if(await b.evaluate(e=>e===document.activeElement))return p.keyboard.press('Enter')
        await p.keyboard.press('Tab')
      }
      throw Error('No keyboard access to '+s)
    }
  }
  const shot=async(name,pause=360)=>{
    if(pause)await p.waitForTimeout(pause)
    await p.waitForFunction(()=>getComputedStyle(document.querySelector('#panel > div:not([hidden])')).opacity==='1')
    const [w,h]=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight])
    await p.screenshot({fullPage:true,path:folder+'/'+width+'-'+name+'.png'})
    console.log(width,name,w+'x'+h)
    assert.ok(w<=width,'width overflow in '+name)
    assert.ok(h<=height,'height overflow in '+name)
  }
  await p.goto(origin)
  await press('.deep-link')
  await get('#begin').waitFor()
  await shot('entrance')
  await press('#audio')
  assert.equal(await get('#audio').getAttribute('aria-pressed'),'true')
  await press('#help')
  await press('#resume')
  await press('#begin')
  await shot('map')
  const B='#build',N='#test-disconnect',I='#test-empty-index',L='#test-rate-limit',M='#test-migration',C='#test-cold-start'
  const initial=[]
  async function room(i,type,actions,points,remaining,mode='gold',picture){
    await get('#offer').waitFor()
    const callCount=req.length
    assert.equal(await get('#scout>div').count(),2)
    assert.equal(await get('#progress .kept,#progress .lost').count(),i)
    if(mode==='replay')assert.ok(await get(type==='ambitious'?'#reliable':'#ambitious').isDisabled())
    if(i===3&&mode==='gold'){
      await shot('progress',700)
      assert.match(await text('#warning'),/Only two turns/)
    }
    await press('#'+type)
    assert.ok(await get('#launch').isDisabled())
    const promise=await text('#promise')
    assert.equal(await get('#tests .risk').count(),2)
    for(const [j,action] of actions.entries()){
      if(j===1 && mode==='gold')await shot('chamber-'+(i+1))
      await press(action)
      if(action.startsWith('#test')&&await get(action).count())assert.ok(await get(action).isDisabled())
    }
    if(mode==='gold'&&actions.length===1)await shot('chamber-'+(i+1))
    assert.equal(await text('#time'),remaining+' / 11 turns left')
    assert.equal(req.length,callCount)
    assert.ok(!await get('#outcome').isVisible())
    await press('#launch')
    if(picture){
      await get('#skip').waitFor({state:'hidden'})
      await p.waitForTimeout(552)
      await shot(picture,0)
    }
    await get('#next').waitFor()
    const actual={promise,quote:await text('#why q'),hit:await text('#hit')}
    assert.ok(promise.includes(actual.quote))
    assert.equal(await text('#source'),(mode==='replay'?'Replay · ':'')+'Scripted fallback')
    assert.equal(await text('#points div:last-child b'),String(points))
    assert.equal(await text('#verdict'),points?'Contract kept!':'Contract failed')
    if(mode==='gold')initial.push(actual)
    if(mode==='replay')assert.deepEqual(actual,initial[i])
    assert.equal(req.length,callCount+(mode==='replay'?0:1))
    if(mode==='replay'&&i===0){
      assert.match(await text('#why'),/Core saved, but no extra/)
      await shot('scope-missed')
    }
    if(i===2&&mode==='bronze'){
      assert.deepEqual(await get('#blocks .block').evaluateAll(bs=>bs.map(b=>getComputedStyle(b).opacity)),['1','0','1'])
      await shot('oldest-outcome')
    }
    if(i===4&&mode==='replay'){
      assert.deepEqual(await get('#blocks .block').evaluateAll(bs=>bs.map(b=>getComputedStyle(b).opacity)),['1','0','0'])
      await shot('multiple-outcome')
    }
    scores.push(points)
    await press('#next')
  }
  await room(0,'ambitious',[B,N,B],9,8,'gold','core-strike')
  await room(1,'ambitious',[I,B],8,6)
  await room(2,'ambitious',[B,N,'#blocks .block:nth-child(2)',N],8,3,'gold','newest-strike')
  await room(3,'reliable',[L],5,2)
  await room(4,'reliable',[M,C],5,0)
  await get('#grade').waitFor()
  assert.equal(await text('#grade'),'Gold')
  assert.equal(await text('#summary'),'35 points · 5 of 5 contracts kept')
  assert.deepEqual(req.map(r=>r.id),[0,1,2,3,4])
  await shot('victory',1080)
  await shot('results',1110)
  await press('#history details:first-child summary')
  assert.ok((await text('#history details:first-child')).includes(initial[0].quote))
  assert.match(await text('#history details:first-child'),/5 core .*2 standing .*2 bonus = 9/)
  await press('#audio')
  assert.equal(await get('#audio').getAttribute('aria-pressed'),'false')
  await press('#replay')
  await room(0,'ambitious',[N],0,10,'replay')
  await room(1,'ambitious',[B,'#test-slow-query'],0,8,'replay')
  await room(2,'ambitious',[B,N],0,6,'replay')
  await room(3,'reliable',[B,L,B],4,3,'replay')
  await room(4,'reliable',[B,M,B],1,0,'replay','multiple-strike')
  await get('#grade').waitFor()
  assert.equal(await text('#summary'),'5 points · 2 of 5 contracts kept')
  assert.equal(await text('#grade'),'Run failed')
  assert.equal(req.length,5)
  assert.match(await text('#pb'),/35/)
  await shot('defeat',2100)
  await press('#new')
  assert.equal(await text('#seed'),'Seed #1043')
  await room(0,'reliable',['#test-large-file'],5,10,'bronze')
  await room(1,'reliable',[I],5,9,'bronze')
  await room(2,'reliable',[B,'#test-conflict',B],4,6,'bronze','oldest-strike')
  await p.emulateMedia({reducedMotion:'reduce'})
  await room(3,'reliable',[B,L,B],4,3,'bronze')
  await room(4,'reliable',[B,C,B],7,0,'bronze')
  await get('#grade').waitFor()
  assert.equal(await text('#grade'),'Bronze')
  assert.equal(await text('#summary'),'25 points · 5 of 5 contracts kept')
  assert.equal(req.length,10)
  await p.reload()
  await get('#begin').waitFor()
  assert.match(await text('#record'),/35/)
  assert.equal(await text('#seed'),'Seed #1043')
  // Both invalid JSON content and an unreachable route must preserve the seed.
  const {scriptedDeep}=await import('../public/deep.mjs')
  await press('#begin')
  for(const [id,action,scenario] of [[0,'#test-large-file','Huge Attachment'],[1,I,'Index missing']]){
    await p.route('**/deep-strike',r=>id===0?r.fulfill({json:{
      scenario:'forged',target:'Badges',phrase:'bad',source:'Model selection'
    }}):r.abort(),{times:1})
    await press('#reliable')
    await press(action)
    await press('#launch')
    await get('#next').waitFor()
    assert.equal(await text('#source'),'Scripted fallback')
    assert.equal(await text('#hit'),scenario+' · Reliable')
    assert.equal(await text('#why q'),scriptedDeep(1043,id,'Reliable').phrase)
    assert.equal(await text('#points div:last-child b'),'5')
    await press('#next')
  }
  await get('#offer').waitFor()
  console.log(width,'PASS invalid selection and aborted request use labeled seeded fallback')
  await p.reload()
  await press('#welcome a[href="/practice"]')
  await get('#enter').waitFor()
  await press('.practiceNav a')
  await get('#play').waitFor()
  assert.deepEqual(errors,[])
  console.log(width,'PASS deep runs, replay, new seed, local best and mode navigation',scores)
}
;(async()=>{
  const {gameServer}=await import('../server.mjs')
  const {serverConfig}=await import('../config.mjs')
  const {makePicker}=await import('../picker.mjs')
  const config=serverConfig({PORT:'52179'})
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
