import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {request} from 'node:http'
import {catalog,quests,move,start,targeted} from '../public/game.mjs'
import {beginDeep,sign,spend,allowance,settle,proceed,replayDeep,tally,deepInput,
  scriptedDeep,footprint,validStrike,types,rooms} from '../public/deep.mjs'
import {validate,validInput,createProvider,makePicker} from '../picker.mjs'
import {gameServer} from '../server.mjs'

const A='Ambitious',R='Reliable'
const pick=run=>scriptedDeep(run.seed,run.id,run.type)
function play(run,type,...actions){
  run=sign(run,type)
  for(const a of actions){
    const next=['Build','Cut'].includes(a)?spend(run,a):spend(run,'Test',0,a)
    assert.notEqual(next,run)
    run=next
  }
  return settle(run,pick(run))
}
test('Reliable and Ambitious are distinct contracts and promises',()=>{
  const reliable=play(beginDeep(),R,'disconnect').history[0]
  const missed=play(beginDeep(),A,'disconnect').history[0]
  const built=play(beginDeep(),A,'disconnect','Build').history[0]
  const cut=play(beginDeep(),A,'disconnect','Build','Cut').history[0]
  assert.notEqual(reliable.game.promise,missed.game.promise)
  assert.equal(reliable.points,5)
  assert.equal(missed.score.core,5)
  assert.equal(missed.met,false)
  assert.equal(missed.points,0)
  assert.equal(cut.met,false)
  assert.equal(built.bonus,2)
  assert.equal(built.points,8)
  assert.equal(play(beginDeep(),A,'Build').history[0].points,0)
})
test('ambitious obligation is evaluated after the strike, including a fallen extra penalty',()=>{
  const one=play(beginDeep(1043),A,'large-file','Build').history[0]
  assert.equal(one.met,false)
  assert.equal(one.score.lost,1)
  const two=play(beginDeep(1043),A,'large-file','Build','Build').history[0]
  assert.equal(two.points,6)
  assert.deepEqual(two.hits,['survived','untouched','collapsed'])
  const both=spend(spend(sign(beginDeep(1043),A),'Build'),'Test',1,'large-file')
  assert.equal(spend(both,'Test',1,'large-file'),both)
  const r=settle(spend(both,'Test',0,'large-file'),pick(both)).history[0]
  assert.equal(r.points,8)
})
test('oldest, newest and multiple footprints use actual build order and named coverage',()=>{
  const expected=[['core','newest'],['oldest','core'],['oldest','newest'],['newest','all'],['core','all']]
  const masks={core:[true,false,false],newest:[true,false,true],oldest:[true,true,false],all:[true,true,true]}
  for(const [id,q] of catalog.entries()){
    for(const [i,scenario] of q.events.entries()){
      const pattern=footprint(id,scenario)
      assert.equal(pattern,expected[id][i])
      const g=move(move(move(start(id,'test'),'Build'),'Build'),'Test',1,scenario)
      assert.deepEqual(g.blocks.map((_,k)=>targeted(pattern,k,3)),masks[pattern])
      const run={...beginDeep(),id,phase:'playing',type:R,game:{...g,promise:deepInput(1042,id,R).promise}}
      const lead=(run.seed>>id)&1
      const phrase=run.game.promise.slice(0,-1).split('. ')[lead===i?0:1]
      const strike={scenario,target:q.feature,source:'Model selection',phrase}
      const result=settle(run,strike).history[0]
      assert.deepEqual(result.hits,masks[pattern].map((hit,k)=>!hit?'untouched':k===1?'survived':'collapsed'))
    }
  }
  assert.throws(()=>footprint(0,'migration'))
})
test('all feasible turn schedules reserve one action per remaining chamber',t=>{
  let count=0
  function check(run){
    if(run.phase==='complete'){
      assert.equal(run.history.length,5)
      assert.equal(run.turns+run.history.reduce((n,r)=>n+r.game.turns.length,0),11)
      assert.equal(proceed(run),run)
      count++
      return
    }
    let current=sign(run,R)
    assert.throws(()=>settle(current,pick(current)))
    const limit=Math.min(3,run.turns-(4-run.id))
    assert.equal(allowance(current).available,limit)
    for(let i=1;i<=limit;i++){
      current=spend(current,'Build')
      assert.equal(current.turns,run.turns-i)
      const done=settle(current,pick(current))
      assert.throws(()=>settle(done,pick(current)))
      assert.equal(spend(done,'Build'),done)
      check(proceed(done))
    }
    assert.equal(spend(current,'Build'),current)
  }
  check(beginDeep())
  assert.equal(count,192)
  t.diagnostic(count+' five-room turn schedules')
})
const reliable=[R,'disconnect'],search=[R,'empty-index'],sync=[R,'disconnect'],api=[R,'rate-limit'],deploy=[R,'migration']
const route=[reliable,search,sync,api,deploy]
const finish=plan=>plan.reduce((run,args)=>proceed(play(run,...args)),beginDeep())
for(const [points,grade,plan] of [
  [25,'Bronze',route],
  [26,'Bronze',[[R,'disconnect','Build'],...route.slice(1)]],
  [27,'Silver',[[R,'disconnect','Build','Build'],...route.slice(1)]],
  [29,'Silver',[[A,'disconnect','Build','Build'],...route.slice(1)]],
  [30,'Gold',[[A,'disconnect','Build','Build'],[R,'empty-index','Build'],...route.slice(2)]]]){
  test(points+' points earns '+grade+' with five contracts',()=>{
    assert.deepEqual(tally(finish(plan)),{score:points,met:5,grade})
  })
}
test('failed scope does not block later chambers and replay restores signed terms and strikes',()=>{
  const lost=finish([[A,'disconnect'],...route.slice(1)])
  assert.deepEqual(tally(lost),{score:20,met:4,grade:null})
  let retry=replayDeep(lost)
  assert.throws(()=>sign(retry,R))
  for(const [id,room] of lost.history.entries()){
    let current=sign(retry,room.type)
    if(id===0)current=spend(current,'Build')
    current=spend(current,'Test',0,room.strike.scenario)
    retry=proceed(settle(current))
    assert.deepEqual(retry.history[id].strike,room.strike)
    assert.equal(retry.history[id].game.promise,room.game.promise)
  }
  assert.equal(tally(retry).score,28)
  assert.equal(tally(lost).met,4)
})
test('strict sources, targets, phrases, scenarios and correct seeded fallback for every contract',()=>{
  assert.equal(quests.length,3)
  for(const type of types)for(let id=0;id<rooms.length;id++){
    const input=deepInput(1042,id,type)
    const selected=scriptedDeep(1042,id,type)
    const {source,...choice}=selected
    assert.ok(validInput(input)&&validate(input,choice)&&validStrike(1042,id,type,selected))
    const unrelated=input.promise.slice(0,-1).split('. ').find(clause=>clause!==choice.phrase)
    assert.equal(validStrike(1042,id,type,{...choice,phrase:unrelated,source:'Model selection'}),false)
    assert.equal(validStrike(1042,99,type,selected),false)
    for(const invalid of [{source:'Groq'},{scenario:'bogus'},{phrase:'not quoted'},{target:'Themes'},{points:4},
        {scenario:catalog[id].events.find(s=>s!==choice.scenario)}]){
      assert.equal(validStrike(1042,id,type,{...selected,...invalid}),false)
    }
    for(let n=1000;n<10000;n++){
      const candidate=deepInput(n,id,type)
      const {source:label,...result}=scriptedDeep(n,id,type)
      assert.equal(label,'Scripted fallback')
      assert.ok(validInput(candidate)&&validate(candidate,result))
    }
  }
  assert.throws(()=>deepInput(1042,5,A))
  assert.throws(()=>deepInput(1042,0,'invalid'))
})
test('both new quests bind the existing strict provider schema using only a mock transport',async()=>{
  let run=finish(route.slice(0,3))
  for(const id of [3,4]){
    const input=deepInput(1042,id,A)
    // Choose the other eligible risk to make accidental reselection observable.
    const fallback=scriptedDeep(1042,id,A)
    const choice={target:catalog[id].feature,
      scenario:catalog[id].events.find(s=>s!==fallback.scenario),
      phrase:input.promise.slice(0,-1).split('. ').find(s=>s!==fallback.phrase)}
    const provider=createProvider({kind:'openai-compatible',model:'fixture'},async(_,options)=>{
      const req=JSON.parse(options.body)
      const schema=req.response_format.json_schema
      assert.equal(schema.strict,true)
      assert.equal(schema.schema.additionalProperties,false)
      assert.deepEqual(schema.schema.properties.target.enum,[catalog[id].feature])
      assert.deepEqual(schema.schema.properties.scenario.enum,catalog[id].events)
      assert.equal(JSON.parse(req.messages[1].content).promise,input.promise)
      return Response.json({choices:[{message:{content:JSON.stringify(choice)}}]})
    })
    const picked=await makePicker(provider)(input)
    assert.equal(picked.source,'Model selection')
    assert.ok(validStrike(1042,id,A,picked))
    assert.equal(validStrike(1042,id,A,{...picked,source:'Scripted fallback'}),false)
    run=spend(spend(sign(run,A),'Build'),'Test',0,picked.scenario)
    run=proceed(settle(spend(run,'Test',1,picked.scenario),picked))
  }
  let replay=replayDeep(run)
  for(const {type,strike,id} of run.history){
    // The caller cannot override a saved selection, even with an eligible fallback.
    replay=spend(sign(replay,type),'Test',0,strike.scenario)
    replay=proceed(settle(replay,scriptedDeep(1042,id,type)))
    assert.deepEqual(replay.history[id].strike,strike)
  }
})
test('HTTP contract derivation rejects forged inputs before the picker and isolates old routes',async t=>{
  const origin='https://test.invalid',calls=[]
  const server=gameServer({authority:'test.invalid',origin},makePicker(input=>{
    calls.push(input)
    return {scenario:'wrong',target:'Themes',phrase:'invalid'}
  }))
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  function post(body,path='/deep-strike'){
    return new Promise((resolve,reject)=>{
      const req=request({host:'127.0.0.1',port:server.address().port,path,method:'POST',
        headers:{host:'test.invalid',origin,'content-type':'application/json'}},res=>{
        let data=''
        res.on('data',d=>data+=d)
        res.on('end',()=>resolve(res.statusCode===200?JSON.parse(data):res.statusCode))
      })
      req.on('error',reject)
      req.end(JSON.stringify(body))
    })
  }
  const valid={id:4,seed:1042,type:A}
  for(const patch of [{id:-1},{type:'trusted'},{seed:0},{scenario:'migration'},{promise:'malicious'}])
    assert.equal(await post({...valid,...patch}),400)
  assert.equal(await post(deepInput(1042,4,A),'/strike'),400)
  assert.equal(calls.length,0)
  assert.deepEqual(await post(valid),scriptedDeep(1042,4,A))
  assert.deepEqual(calls,[deepInput(1042,4,A)])
})
