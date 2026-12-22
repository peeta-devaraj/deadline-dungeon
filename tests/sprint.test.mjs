import test from 'node:test'
import assert from 'node:assert/strict'
import {request as httpRequest} from 'node:http'
import {once} from 'node:events'
import {start,move,impact,quests} from '../public/game.mjs'
import {budget,newRun,replay,spend,advance,allowance,finishChamber,summary,nextSeed,
  contractInput,fallbackStrike} from '../public/sprint.mjs'
import {gameServer} from '../server.mjs'
import {makePicker,validate,validInput} from '../picker.mjs'

const build=run=>spend(run,'Build')
const cover=(run,risk,i=0)=>spend(run,'Test',i,risk)
const launch=run=>finishChamber(run,fallbackStrike(run.seed,run.game.id))
const deliver=run=>advance(launch(run))
const expected=['disconnect','empty-index','disconnect']

test('Sprint accepts early launch, while Practice still requires three actions',()=>{
  const initial=newRun()
  assert.equal(initial.turns,7)
  assert.throws(()=>launch(initial))
  assert.throws(()=>replay(initial))
  assert.equal(advance(initial),initial)
  const run=cover(initial,'disconnect')
  assert.equal(run.turns,6)
  assert.equal(cover(run,'disconnect'),run)
  assert.equal(cover(run,'empty-index'),run)
  assert.equal(spend(run,'Cut',0),run)
  assert.throws(()=>impact(run.game,fallbackStrike(1042,0)))
  const saved=launch(run)
  assert.equal(saved.history[0].score.total,5)
  assert.equal(saved.turns,6)
  assert.throws(()=>launch(saved))
  assert.equal(build(saved),saved)
  const second=advance(saved)
  assert.equal(second.turns,6)
  assert.deepEqual(second.game,start(1,second.promises[1]))
})
test('DD-03 moves, hits, extra loss and room scores are shared',()=>{
  const run=newRun(1043)
  const a=build(cover(build(run),'large-file'))
  const b=move(move(move(start(0,run.promises[0]),'Build'),'Test',0,'large-file'),'Build')
  assert.deepEqual(a.game,b)
  const strike=fallbackStrike(1043,0)
  const room=launch(a).history[0]
  assert.deepEqual(room,{game:b,strike,...impact(b,strike)})
  assert.equal(room.score.total,4)
  assert.equal(build(a),a)
})
test('all legal chamber lengths respect reserves, carryover and completion',()=>{
  const seen=[]
  function visit(run,path){
    if(run.phase==='complete'){
      assert.equal(run.history.length,3)
      assert.equal(budget-run.turns,path.reduce((a,b)=>a+b))
      assert.equal(advance(run),run)
      assert.equal(build(run),run)
      assert.equal(summary(run).saved.length,0)
      assert.equal(summary(run).grade,null)
      seen.push(path.join(''))
      return
    }
    const limit=Math.min(3,run.turns-(2-path.length))
    assert.equal(allowance(run).available,limit)
    let current=run
    for(let i=1;i<=limit;i++){
      current=build(current)
      assert.equal(current.turns,run.turns-i)
      assert.ok(current.turns>=2-path.length)
      visit(deliver(current),path.concat(i))
    }
    assert.equal(build(current),current)
  }
  visit(newRun(),[])
  assert.equal(seen.length,23)
  assert.ok(seen.includes('331')&&seen.includes('111')&&!seen.includes('332'))
})

function complete(actions,n=1042){
  let run=newRun(n)
  for(const list of actions){
    for(const action of list)run=action==='B'?build(run):cover(run,action)
    run=deliver(run)
  }
  assert.equal(run.phase,'complete')
  return run
}

for(const [score,grade,lists] of [
  [13,'Bronze',[['disconnect'],['empty-index','B'],['disconnect']]],
  [14,'Bronze',[['disconnect','B'],['empty-index','B'],['disconnect']]],
  [15,'Silver',[['disconnect'],['empty-index'],['disconnect']]],
  [16,'Silver',[['disconnect','B'],['empty-index'],['disconnect']]],
  [17,'Gold',[['B','disconnect','B'],['empty-index'],['disconnect']]],
  [19,'Gold',[['B','disconnect','B'],['empty-index'],['B','disconnect','B']]]
]){
  test('saving every feature at '+score+' points earns '+grade,()=>{
    const run=complete(lists)
    assert.deepEqual(summary(run),{grade,score,won:true,saved:['Export','Search','Sync'],failed:[]})
  })
}
test('failed rooms persist, later saves count, no medal and replay resets state',()=>{
  const run=complete([['B'],['empty-index'],['disconnect']])
  assert.deepEqual(summary(run),{grade:null,score:10,won:false,saved:['Search','Sync'],failed:['Export']})
  let retry=replay(run)
  assert.equal(retry.turns,7)
  assert.deepEqual(retry.history,[])
  assert.deepEqual(retry.promises,run.promises)
  for(const risk of expected){
    retry=advance(finishChamber(cover(retry,risk)))
  }
  assert.deepEqual(retry.history.map(r=>r.strike),run.history.map(r=>r.strike))
  assert.equal(summary(retry).grade,'Silver')
  assert.equal(summary(run).grade,null)
})
test('replay retains actual selections even if the scripted alternative differs',()=>{
  let run=newRun()
  const custom={target:'Export',scenario:'large-file',phrase:run.promises[0].split('. ')[1].slice(0,-1),source:'Model selection'}
  run=advance(finishChamber(build(run),custom))
  run=deliver(build(run))
  run=deliver(build(run))
  const retry=launch(cover(replay(run),'large-file'))
  assert.deepEqual(retry.history[0].strike,custom)
  assert.equal(retry.history[0].score.total,5)
})
test('every seed produces repeatable, strictly eligible two-clause contracts and quotes',()=>{
  const variations=quests.map(()=>new Set())
  const risks=quests.map(()=>new Set())
  for(let n=1000;n<=9999;n++){
    const run=newRun(n)
    assert.notEqual(nextSeed(n),n)
    assert.notDeepEqual(run.promises,newRun(nextSeed(n)).promises)
    for(let id=0;id<3;id++){
      const input=contractInput(n,id)
      const {source,...strike}=fallbackStrike(n,id)
      assert.equal(run.promises[id],input.promise)
      assert.equal(source,'Scripted fallback')
      assert.deepEqual(fallbackStrike(n,id),{source,...strike})
      assert.ok(validInput(input)&&validate(input,strike))
      assert.equal(new Set(input.promise.split('.').filter(Boolean)).size,2)
      variations[id].add(input.promise)
      risks[id].add(strike.scenario)
    }
  }
  assert.deepEqual(variations.map(v=>v.size),[18,18,18])
  assert.deepEqual(risks.map(s=>s.size),[2,2,2])
  assert.throws(()=>newRun(0))
  assert.throws(()=>contractInput(1042,3))
})
test('sprint HTTP route derives contracts, shares validated picker and substitutes seeded fallback',async t=>{
  let count=0
  const pick=makePicker(input=>{
    count++
    assert.deepEqual(input,contractInput(1042,input.id))
    if(input.id===0)return {scenario:'disconnect',target:'Export',phrase:'Finish the export on a train'}
    return {scenario:'disconnect',target:'Search',phrase:'forged'}
  })
  const origin='https://play.example.invalid'
  const authority=new URL(origin).host
  const server=gameServer({origin,authority},pick)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const request=(body,from=origin)=>new Promise((resolve,reject)=>{
    const req=httpRequest({host:'127.0.0.1',port:server.address().port,path:'/sprint-strike',method:'POST',
      headers:{host:authority,'content-type':'application/json',origin:from}
    },res=>{
      let data=''
      res.on('data',chunk=>data+=chunk)
      res.on('end',()=>resolve({status:res.statusCode,json:()=>JSON.parse(data)}))
    })
    req.on('error',reject)
    req.end(JSON.stringify(body))
  })
  for(const body of [{id:0},{id:3,seed:1042},{id:0,seed:1042,scenario:'disconnect'},{id:0,seed:10000}])
    assert.equal((await request(body)).status,400)
  assert.equal((await request({id:0,seed:1042},'https://example.invalid')).status,403)
  assert.equal(count,0)
  const result=await (await request({id:0,seed:1042})).json()
  assert.equal(result.source,'Model selection')
  assert.deepEqual(await (await request({id:1,seed:1042})).json(),fallbackStrike(1042,1))
  assert.equal(count,2)
})
