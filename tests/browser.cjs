const {chromium}=require('playwright')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const {mkdirSync}=require('node:fs')
const shots='.check/coverage'
mkdirSync(shots,{recursive:true})

async function check(browser,origin,width,fixtures){
  const touch=width===390
  const p=await browser.newPage({viewport:{width,height:844},hasTouch:touch})
  const errors=[]
  const requests=[]
  p.on('request',r=>{if(r.url().endsWith('/strike')) requests.push(r.postDataJSON())})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(origin+'/practice')
  const shot=async state=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await p.screenshot({path:shots+'/'+width+'-'+state+'.png',fullPage:true})
  }
  const tabTo=async locator=>{
    for(let i=0;i<22;i++){
      if(await locator.evaluate(el=>document.activeElement===el))return
      await p.keyboard.press('Tab')
    }
    throw Error('Not reachable via Tab: '+locator)
  }
  const press=async selector=>{
    const b=p.locator(selector)
    assert.ok(await b.isEnabled(),selector)
    if(touch) await b.tap({timeout:3000})
    else {await tabTo(b);await p.keyboard.press('Enter')}
  }
  const B='#build', C='#cut', N='#test-disconnect', H='#test-large-file'
  const run=async(route,score,standing,name,fixture,skip=false)=>{
    const before=requests.length
    const promise=fixture?.input.promise??'Export a PDF, even offline.'
    const text=selector=>p.locator(selector).textContent()
    assert.equal(await text('#pledge'),'“'+promise+'”')
    assert.equal(await text('#source'),'Awaiting launch')
    assert.equal(await p.locator('.spent').count(),0)
    assert.equal(await p.locator('.safe').count(),0)
    for(const action of route){
      await press(action)
      if(action===N && await p.locator(N).count()) assert.ok(await p.locator(N).isDisabled())
      if(name==='network-win' && action===N) await shot('decision')
    }
    assert.equal(requests.length,before)
    assert.equal(await p.locator('.spent').count(),3)
    assert.equal(await p.locator('#quote').isVisible(),false)
    assert.equal(await p.locator('#tests .risk').count(),2)
    assert.match(await text('#tests'),/Network Lost.*Huge Attachment/)
    if(name==='double') await shot('double-ready')
    await press('#launch')
    if(skip) await press('#skip')
    await p.locator('#again').waitFor({timeout:5000})
    const strike=fixture?.strike
    const target=strike?.scenario==='large-file'?'Huge Attachment':'Network Lost'
    assert.equal(await text('#caption'),target)
    assert.equal(await text('#source'),strike?.source??'Scripted fallback')
    assert.equal(await text('#quote'),'“'+(strike?.phrase??'Export a PDF')+'”')
    assert.equal(await text('#heading'),score?'Export survived.':'Export collapsed.')
    assert.equal(await text('#score div:last-child strong'),String(score))
    const lines=await p.locator('#score strong').allTextContents()
    const lost=await p.locator('.block.collapsed').count()
    assert.deepEqual(lines,score?['+5','+'+(standing.length-1),lost?'−2':'0',String(score)]:['0','void','void','0'])
    const visible=await p.locator('.block').evaluateAll(blocks=>blocks.filter(b=>getComputedStyle(b).opacity==='1').map(b=>b.firstChild.textContent))
    assert.deepEqual(visible,standing)
    assert.deepEqual(requests.at(-1),{id:0,promise})
    await shot(name)
    console.log(width,name,'score',score,'PASS')
  }
  await press('#enter')
  await run([B,B,C],0,['Themes'],'fallback-loss')
  await press('#again')
  await run([B,N,C],5,['Export'],'fallback-win')
  assert.equal(requests.length,1)

  for(const [index,fixture] of fixtures.entries()){
    const before=requests.length
    await press('#reset')
    const field=p.locator('#promise')
    if(touch) await field.fill(fixture.input.promise)
    else{
      await tabTo(field)
      await p.keyboard.press('Control+a')
      await p.keyboard.type(fixture.input.promise)
    }
    await p.route('**/strike',r=>r.fulfill({json:fixture.strike}))
    await press('#enter')
    if(index===0){
      await run([B,B,C],0,['Themes'],'network-loss',fixture)
      await press('#again')
      await run([B,N,C],5,['Export'],'network-cut',fixture)
      await press('#again')
      await run([B,N,B],7,['Export','Themes','Badges'],'network-win',fixture)
      await press('#again')
      await run([B,H,B],0,['Themes','Badges'],'network-miss',fixture)
      await press('#again')
      await run([N,H,B],6,['Export','Themes'],'both',fixture)
    }else{
      await run([B,N,B],0,['Themes'],'file-miss',fixture)
      await press('#again')
      await run([B,H,B],4,['Export','Themes'],'file-win',fixture)
      await press('#again')
      await run([N,H,B],3,['Export'],'double',fixture)
      await press('#again')
      await run([B,H,'#deck button:nth-child(2)',H],6,['Export','Themes'],'extra-test',fixture)
    }
    assert.equal(requests.length,before+1)
    await p.unroute('**/strike')
  }
  await press('#reset')
  await press('#options button:first-child')
  await press('#enter')
  let release
  const gate=new Promise(done=>{release=done})
  await p.route('**/strike',async r=>{await gate;return r.abort().catch(()=>{})})
  await run([B,N,B],7,['Export','Themes','Badges'],'skip',null,true)
  release()
  assert.deepEqual(errors,[])
}

;(async()=>{
  const {gameServer}=await import('../server.mjs')
  const {serverConfig}=await import('../config.mjs')
  const {makePicker}=await import('../picker.mjs')
  const {fixtures}=await import('./recorded.mjs')
  const config=serverConfig({PORT:'52174'})
  const server=gameServer(config,makePicker(null))
  server.listen(config.port,config.host)
  await once(server,'listening')
  let browser
  try{
    browser=await chromium.launch({channel:'chrome'})
    await Promise.all([1280,390].map(width=>check(browser,config.origin,width,fixtures)))
  }finally{server.close();await browser?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
