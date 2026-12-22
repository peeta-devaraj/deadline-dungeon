import test from 'node:test'
import assert from 'node:assert/strict'
import {beginDeep,sign,spend,settle,proceed,replayDeep,scriptedDeep,
  validStrike,compareRoom,compareRun} from '../public/deep.mjs'

const testCore=['Test',0,'disconnect'],testThemes=['Test',1,'disconnect']
function play(run,steps,type='Reliable',source='Scripted fallback'){
  run=sign(run,type)
  for(const action of steps)run=spend(run,...action)
  const strike={...scriptedDeep(run.seed,run.id,type),source}
  return proceed(settle(run,strike))
}
function attempt(run,protect,source){
  run=play(run,[testCore])
  run=play(run,[['Test',0,'empty-index']])
  run=play(run,protect?[['Build'],testCore,testThemes]:[['Build'],testCore],'Ambitious',source)
  run=play(run,[['Test',0,'rate-limit']])
  return play(run,[['Test',0,'migration']])
}
const first=attempt(beginDeep(1042),false)
const second=attempt(replayDeep(first),true)
test('Sync 1042 retains two real Network Lost boards and the 0 → 8 reversal',()=>{
  const {before,after,delta,gained,lost}=compareRoom(second,2)
  assert.deepEqual(before.strike,after.strike)
  assert.equal(after.strike.scenario,'disconnect')
  assert.deepEqual([before.met,after.met,before.points,after.points,delta],[false,true,0,8,8])
  assert.deepEqual([gained,lost],[['Themes'],[]])
  assert.deepEqual(before.hits,['survived','collapsed'])
  assert.deepEqual(after.hits,['survived','survived'])
  assert.deepEqual(after.game.steps.map(s=>[s.action,s.name,s.scenario]),[
    ['Build','Themes',undefined],['Test','Sync','disconnect'],['Test','Themes','disconnect']])
  assert.deepEqual(after.game.steps.map(s=>s.blocks.map(b=>b.tests)),[
    [[],[]],[['disconnect'],[]],[['disconnect'],['disconnect']]])
  assert.deepEqual(compareRun(second),{before:{score:20,met:4,grade:null},
    after:{score:28,met:5,grade:'Silver'},delta:8,kept:1})
})
test('A retry compares only to the immediate predecessor and supports losses and draws',()=>{
  const third=attempt(replayDeep(second),false)
  assert.equal(third.previous.previous,undefined)
  assert.equal(compareRun(third).kept,-1)
  assert.equal(compareRun(third).delta,-8)
  assert.deepEqual(compareRoom(third,2).lost,['Themes'])
  assert.equal(compareRoom(third,2).before.points,8)
  assert.equal(compareRun(attempt(replayDeep(third),false)).delta,0)
  assert.equal(first.history[2].points,0)
})
test('No comparison until settlement, no total before completion or on a fresh seed',()=>{
  for(const r of [first,beginDeep(1042),beginDeep(1043),replayDeep(first),sign(replayDeep(first),'Reliable')]){
    assert.equal(compareRoom(r,0),null)
    assert.equal(compareRun(r),null)
  }
  const one=play(replayDeep(first),[testCore])
  assert.equal(compareRoom(one,0).delta,0)
  assert.equal(compareRoom(one,1),null)
  assert.equal(compareRun(one),null)
})
test('Every identity field gates the room and the entire run total',()=>{
  for(const change of [
    r=>r.previous.seed++,r=>r.seed++,r=>r.history[2].id++,r=>r.history[2].game.id++,
    r=>r.history[2].type='Reliable',r=>r.history[2].game.promise+=' ',
    r=>r.history[2].strike.scenario='conflict',r=>r.history[2].strike.target='Export',
    r=>r.history[2].strike.phrase+=' ',r=>r.history[2].strike.source='Model selection',
    r=>r.previous.history[2].strike.source='Unknown',r=>r.history[2].game.steps.pop()
  ]){
    const copy=structuredClone(second)
    change(copy)
    assert.equal(compareRoom(copy,2),null,String(change))
    assert.equal(compareRun(copy),null,String(change))
  }
})
test('Even two individually valid selections must agree on provenance, scenario and exact phrase',()=>{
  const model=attempt(beginDeep(1042),false,'Model selection')
  const replay=attempt(replayDeep(model),true)
  assert.equal(compareRoom(replay,2).after.strike.source,'Model selection')
  const room=replay.history[2]
  room.strike.source='Scripted fallback'
  assert.equal(validStrike(1042,2,room.type,room.strike),true)
  assert.equal(compareRoom(replay,2),null)
  const other=room.game.promise.split('. ')[0]
  room.strike={...room.strike,scenario:'conflict',phrase:other,source:'Model selection'}
  assert.equal(validStrike(1042,2,room.type,room.strike),true)
  assert.equal(compareRoom(replay,2),null)
})
test('Cut preserves the original test recipient, build order and snapshots. Invalid actions are ignored',()=>{
  let r=sign(beginDeep(1042),'Reliable')
  assert.equal(spend(r,'Cut'),r)
  r=spend(spend(r,'Build'),...testThemes)
  assert.equal(spend(r,...testThemes),r)
  r=spend(r,'Cut')
  assert.deepEqual(r.game.steps.map(s=>s.name),['Themes','Themes','Themes'])
  assert.deepEqual(r.game.steps[1].blocks[1].tests,['disconnect'])
  assert.equal(r.game.blocks.length,1)
  const two=play(beginDeep(1042),[['Build'],['Build'],['Cut',1]])
  assert.deepEqual(two.history[0].game.steps.map(s=>s.name),['Themes','Badges','Themes'])
  assert.deepEqual(two.history[0].hits,['collapsed','untouched'])
})
