import test from 'node:test'
import assert from 'node:assert/strict'
import {fixtures} from './recorded.mjs'
import {seed,start,move,impact,quests} from '../public/game.mjs'

const net='disconnect', file='large-file'
const B='Build', C='Cut'
const cases=[
  [[B,B,C],0,['Themes'],0],
  [[B,net,C],0,['Export'],5],
  [[B,net,B],0,['Export','Themes','Badges'],7],
  [[B,net,B],1,['Themes'],0],
  [[B,file,B],1,['Export','Themes'],4],
  [[B,file,B],0,['Themes','Badges'],0],
  [[net,file,B],0,['Export','Themes'],6],
  [[net,file,B],1,['Export'],3],
  [[B,file,C],1,['Export'],5]
]
for(const [route,i,names,total] of cases){
  const {input,strike}=fixtures[i]
  test(strike.source+' / '+seed+' / '+route.join(' > ')+' scores '+total,()=>{
    const game=route.reduce((g,a)=>[B,C].includes(a)?move(g,a):move(g,'Test',0,a),start(0,input.promise))
    const result=impact(game,strike)
    assert.deepEqual(result.remaining.map(b=>b.name),names)
    assert.equal(result.score.total,total)
  })
}

test('both named tests consume separate turns, invalid and duplicate tests do nothing',()=>{
  const a=start(0,'Export')
  for(const risk of [undefined,'conflict',net+' ']) assert.equal(move(a,'Test',0,risk),a)
  const b=move(a,'Test',0,net)
  assert.equal(move(b,'Test',0,net),b)
  const c=move(b,'Test',0,file)
  assert.deepEqual(c.blocks[0].tests,[net,file])
  assert.equal(c.turns.length,2)
  assert.equal(move(c,'Test',0,file),c)
  assert.equal(move(move(c,B),B).blocks.length,2)
  assert.deepEqual(a.blocks[0].tests,[])
})
test('testing a named extra prevents its penalty without protecting other blocks',()=>{
  const game=move(move(move(start(0,'Export'),B),'Test',0,file),'Test',1,file)
  const result=impact(game,fixtures[1].strike)
  assert.deepEqual(result.score,{core:5,standing:1,lost:0,total:6})
  assert.deepEqual(impact(game,fixtures[0].strike).score,{core:0,standing:1,lost:0,total:0})
})
test('every legal three-turn route, both strikes, each quest: deterministic hits and arithmetic',t=>{
  let count=0
  function visit(game){
    const quest=quests[game.id]
    if(game.turns.length===3){
      for(const scenario of quest.events){
        const strike={scenario,target:quest.feature}
        const result=impact(game,strike)
        assert.deepEqual(impact(structuredClone(game),strike),result)
        const spill=['large-file','empty-index','conflict'].includes(scenario)
        const survivors=game.blocks.filter((b,i)=>
          b.tests.includes(scenario) || (i>0 && (!spill || i<game.blocks.length-1)))
        assert.deepEqual(result.remaining,survivors)
        const core=survivors.includes(game.blocks[0])?5:0
        const standing=survivors.filter(b=>b!==game.blocks[0]).length
        const lost=game.blocks.length-1-standing
        assert.deepEqual(result.score,{core,standing,lost,total:core?5+standing-2*lost:0})
        count++
      }
      return
    }
    const next=[move(game,B)]
    game.blocks.forEach((_,i)=>{
      next.push(move(game,C,i))
      for(const scenario of quest.events) next.push(move(game,'Test',i,scenario))
    })
    for(const g of next) if(g!==game) visit(g)
  }
  quests.forEach((q,id)=>visit(start(id,q.promise)))
  t.diagnostic(count+' route/strike combinations')
  assert.ok(count>0)
})
