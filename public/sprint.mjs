import {quests, seed as defaultSeed, start, move, impact} from './game.mjs'

export const budget=7
export const chambers=['Ember Keep','Crystal Archive','Storm Spire']

// Each column follows the quest's event order. Keep both clauses meaningful
// and separately quotable by the existing strict selection schema.
const clauses=[
  [
    ['Export the report offline','Save a PDF without Wi-Fi','Finish the export on a train'],
    ['Include every full-size photo','Attach the entire video archive','Bundle the high-res scans']
  ],[
    ['Find a note in under a second','Return results as I type','Search a million pages instantly'],
    ['Include notes just imported','Find files added a moment ago','Include every newly saved draft']
  ],[
    ['Merge simultaneous edits','Keep changes from both editors','Combine two edits to the same line'],
    ['Sync through a tunnel','Resume after the signal drops','Send changes over patchy Wi-Fi']
  ]
]

export function validSeed(n){
  return Number.isInteger(n) && n>=1000 && n<=9999
}
export function nextSeed(n){
  return n===9999?1000:n+1
}
export function mix(n){
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return (n^(n>>>16))>>>0
}
function contract(n,id){
  const variant=mix(n+71*id)
  const phrases=clauses[id].map((choices,i)=>choices[(i?(variant>>>4):variant)%choices.length])
  const lead=(n>>id)&1
  return {phrases,lead,promise:phrases[lead]+'. '+phrases[1-lead]+'.'}
}
export function contractInput(n,id){
  if(!validSeed(n)||!Number.isInteger(id)||!quests[id]) throw Error('Invalid contract')
  return {id,promise:contract(n,id).promise}
}
export function fallbackStrike(n,id){
  const {phrases,lead}=contract(n,id)
  // The leading claim is usually more exposed, but never a guarantee.
  const risk=mix(n+31*id+900)%4===0?1-lead:lead
  return {scenario:quests[id].events[risk],target:quests[id].feature,
    phrase:phrases[risk],source:'Scripted fallback'}
}

export function newRun(n=defaultSeed){
  const promises=quests.map((_,id)=>contractInput(n,id).promise)
  return {seed:n,promises,turns:budget,history:[],phase:'playing',game:start(0,promises[0])}
}
export function replay(run){
  if(run.phase!=='complete') throw Error('Run unfinished')
  return {...newRun(run.seed),promises:run.promises,game:start(0,run.promises[0]),
    recorded:run.history.map(room=>room.strike)}
}
export function allowance(run){
  const reserved=(run.roomCount??quests.length)-1-run.game.id
  const used=run.game.turns.length
  const available=run.phase==='playing'?Math.min(3-used,run.turns-reserved):0
  return {used,reserved,available,canLaunch:run.phase==='playing' && used>=1}
}
export function spend(run,action,index,scenario){
  if(!allowance(run).available) return run
  const game=move(run.game,action,index,scenario)
  return game===run.game?run:{...run,game,turns:run.turns-1}
}
export function finishChamber(run,strike){
  if(!allowance(run).canLaunch) throw Error('Cannot launch')
  const {game}=run
  const chosen=run.recorded?.[game.id]??strike
  const result=impact(game,chosen,1)
  const room={game,strike:chosen,...result}
  return {...run,phase:'impact',history:[...run.history,room]}
}
export function advance(run){
  if(run.phase!=='impact') return run
  const id=run.history.length
  if(id===quests.length) return {...run,phase:'complete'}
  return {...run,game:start(id,run.promises[id]),phase:'playing'}
}
export function summary(run){
  const saved=[], failed=[]
  let score=0
  for(const room of run.history){
    score+=room.score.total
    const list=room.score.core?saved:failed
    list.push(quests[room.game.id].feature)
  }
  const won=saved.length===quests.length
  const grade=won?(score>=17?'Gold':score>=15?'Silver':'Bronze'):null
  return {score,saved,failed,won,grade}
}
