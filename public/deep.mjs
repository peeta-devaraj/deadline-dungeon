import {catalog,seed,start,impact} from './game.mjs'
import {chambers,mix,validSeed,allowance,spend as spendTurn} from './sprint.mjs'

export {allowance,nextSeed,validSeed} from './sprint.mjs'
export const rooms=[...chambers,'Firewall Foundry','The Release Throne']
export const turns=11
export const types=['Reliable','Ambitious']
const patterns=[
  ['core','newest'],['oldest','core'],['oldest','newest'],['newest','all'],['core','all']
]
export const patternText={
  core:'Core only', newest:'Core + newest extra', oldest:'Core + oldest extra', all:'Core + all extras'
}
export function footprint(id,scenario){
  const result=patterns[id]?.[catalog[id]?.events.indexOf(scenario)]
  if(!result) throw Error('Unknown risk')
  return result
}

// Clause order supplies a clue, not a preselected strike. Scope is part of
// one of the two clauses, so every allowed quote is verbatim contract text.
const claims=[
  [['export a report offline','save a PDF without Wi-Fi'],['include every full-size image','attach high-res scans']],
  [['find a million records in seconds','return results as I type'],['find just-imported notes','include every new draft']],
  [['merge simultaneous changes','keep edits from two writers'],['sync through a tunnel','recover from a lost signal']],
  [['handle a burst of requests','keep API calls under quota'],['read new response fields','accept a changed API format']],
  [['start instantly after idle time','boot the app in one second'],['move old data to the new release','upgrade every saved record']]
]
function terms(n,id,type){
  if(!validSeed(n)||!Number.isInteger(id)||!catalog[id]||!types.includes(type)) throw Error('Invalid contract')
  const v=mix(n+71*id)
  const clauses=claims[id].map((pair,i)=>pair[(v>>i)&1])
  const lead=(n>>id)&1
  const cap=s=>s[0].toUpperCase()+s.slice(1)
  clauses[lead]=cap(clauses[lead])
  clauses[1-lead]=type==='Ambitious'?'Ship an extra and '+clauses[1-lead]:cap(clauses[1-lead])
  return {clauses,lead}
}
export function deepInput(n,id,type){
  const {clauses,lead}=terms(n,id,type)
  return {id,promise:clauses[lead]+'. '+clauses[1-lead]+'.'}
}
export function scriptedDeep(n,id,type){
  const {clauses,lead}=terms(n,id,type)
  const risk=mix(n+31*id+900)%4===0?1-lead:lead
  return {scenario:catalog[id].events[risk],target:catalog[id].feature,phrase:clauses[risk],source:'Scripted fallback'}
}
export function validStrike(n,id,type,choice){
  if(!validSeed(n)||!Number.isInteger(id)||!catalog[id]||!types.includes(type))return false
  if(!choice || typeof choice!=='object' || Array.isArray(choice) || Object.keys(choice).length!==4 ||
     !['source','scenario','target','phrase'].every(key=>Object.hasOwn(choice,key)))return false
  const risk=catalog[id].events.indexOf(choice.scenario)
  if(risk<0 || choice.target!==catalog[id].feature || terms(n,id,type).clauses[risk]!==choice.phrase)return false
  if(choice.source==='Model selection')return true
  if(choice.source!=='Scripted fallback')return false
  const expected=scriptedDeep(n,id,type)
  return choice.phrase===expected.phrase && choice.scenario===expected.scenario
}
export function beginDeep(n=seed){
  if(!validSeed(n))throw Error('Invalid seed')
  return {seed:n,roomCount:rooms.length,turns,history:[],phase:'map',id:0}
}
export function sign(run,type){
  if(run.phase!=='map'||!types.includes(type))throw Error('Cannot sign')
  const {id}=run
  const record=run.recorded?.[id]
  if(record && type!==record.type)throw Error('Replay keeps the signed contract')
  const promise=record?.promise??deepInput(run.seed,id,type).promise
  return {...run,phase:'playing',type,game:{...start(id,promise),steps:[]}}
}
// move() replaces arrays and changed blocks. Keep the actual board after
// each accepted action, including tests on blocks that get cut later.
export function spend(run,action,index,scenario){
  const next=spendTurn(run,action,index,scenario)
  if(next===run)return run
  const {blocks,steps}=next.game
  const block=action==='Build'?blocks.at(-1):run.game.blocks[index??(action==='Cut'?run.game.blocks.length-1:0)]
  const step={action,name:block.name,blocks}
  if(action==='Test')step.scenario=scenario
  return {...next,game:{...next.game,steps:[...steps,step]}}
}
export function settle(run,response){
  if(run.phase!=='playing'||!allowance(run).canLaunch)throw Error('Launch unavailable')
  const {id,game,type}=run
  const strike=run.recorded?.[id].strike??response
  if(!validStrike(run.seed,id,type,strike))throw Error('Invalid selection')
  const pattern=footprint(id,strike.scenario)
  const {score,hits,remaining}=impact(game,strike,1,pattern)
  const met=!!score.core && (type==='Reliable'||score.standing>=1)
  const bonus=met && type==='Ambitious'?2:0
  const points=met?score.total+bonus:0
  const room={id,game,type,strike,pattern,score,hits,remaining,met,bonus,points}
  return {...run,phase:'outcome',history:[...run.history,room]}
}
export function proceed(run){
  if(run.phase!=='outcome')return run
  const id=run.history.length
  return {...run,id,phase:id===rooms.length?'complete':'map',game:undefined,type:undefined}
}
export function replayDeep(run){
  if(run.phase!=='complete')throw Error('Finish the run first')
  // One predecessor only. Never restore comparisons from a URL or personal best.
  const previous={seed:run.seed,history:run.history}
  const recorded=run.history.map(({game,type,strike})=>({promise:game.promise,type,strike:{...strike}}))
  return {...beginDeep(run.seed),previous,recorded}
}
export function tally(run){
  const score=run.history.reduce((sum,r)=>sum+r.points,0)
  const met=run.history.filter(r=>r.met).length
  const grade=met!==rooms.length?null:score>=30?'Gold':score>=27?'Silver':'Bronze'
  return {score,met,grade}
}

export function compareRoom(run,id){
  const before=run.previous?.history[id],after=run.history[id]
  if(!before||!after||run.previous.seed!==run.seed||!run.recorded)return null
  if(before.type!==after.type||before.game.promise!==after.game.promise)return null
  for(const room of [before,after]){
    if(room.id!==id||room.game.id!==id||!validStrike(run.seed,id,room.type,room.strike))return null
    if(room.game.steps?.length!==room.game.turns.length)return null
  }
  if(before.game.promise!==deepInput(run.seed,id,before.type).promise)return null
  if(['scenario','target','phrase','source'].some(key=>before.strike[key]!==after.strike[key]))return null
  const standing=room=>room.remaining.map(b=>b.name)
  const old=standing(before),now=standing(after)
  const gained=now.filter(name=>!old.includes(name)),lost=old.filter(name=>!now.includes(name))
  return {before,after,delta:after.points-before.points,gained,lost}
}
export function compareRun(run){
  if(run.phase!=='complete'||run.history.length!==rooms.length||
     run.previous?.history.length!==rooms.length||!rooms.every((_,i)=>compareRoom(run,i)))return null
  const before=tally(run.previous),after=tally(run)
  return {before,after,delta:after.score-before.score,kept:after.met-before.met}
}
