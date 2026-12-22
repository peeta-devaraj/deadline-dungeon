export const seed = 1042
export const quests = [
  {feature:'Export', promise:'Export a PDF, even offline.', events:['disconnect','large-file']},
  {feature:'Search', promise:'Find any note in seconds.', events:['slow-query','empty-index']},
  {feature:'Sync', promise:'Sync edits across devices.', events:['conflict','disconnect']}
]
// Practice and Final Sprint deliberately keep their original three quests.
export const catalog = [...quests,
  {feature:'API integration', events:['rate-limit','schema-change']},
  {feature:'Deployment', events:['cold-start','migration']}
]
export const extras = ['Themes','Badges','Chat']
export const scenarios = {
  disconnect:'Network Lost', 'large-file':'Huge Attachment',
  'slow-query':'Query timed out', 'empty-index':'Index missing', conflict:'Conflicting edits',
  'rate-limit':'Rate limit', 'schema-change':'Schema change',
  'cold-start':'Cold start', migration:'Data migration'
}
export function hitsExtra(scenario) {
  return ['large-file','empty-index','conflict'].includes(scenario)
}
export function start(id, promise) {
  return {id, promise, turns:[], blocks:[{name:catalog[id].feature, tests:[]}]}
}
export function move(game, action, index=action==='Cut'?game.blocks.length-1:0, scenario) {
  if (game.turns.length >= 3) return game
  const blocks = game.blocks.slice()
  if (action === 'Build') {
    blocks.push({name:extras.find(name=>!blocks.some(b=>b.name===name)),tests:[]})
  } else if (action === 'Test' && blocks[index] && catalog[game.id].events.includes(scenario)
             && !blocks[index].tests.includes(scenario)) {
    blocks[index] = {...blocks[index], tests:[...blocks[index].tests,scenario]}
  } else if (action === 'Cut' && index > 0 && blocks[index]) {
    blocks.splice(index,1)
  } else return game
  return {...game,blocks,turns:[...game.turns,action==='Test'?scenario:action]}
}
export function scripted({id,promise}) {
  const quest = catalog[id]
  return {scenario:quest.events[seed % quest.events.length], target:quest.feature,
    phrase:promise.split(/[,!.?]/)[0].trim() || promise, source:'Scripted fallback'}
}
// Positions always follow build order. Cutting a block closes the gap.
export function targeted(pattern,i,count){
  if(i===0)return true
  if(pattern==='all')return true
  if(pattern==='oldest')return i===1
  return pattern==='newest' && i===count-1
}
export function impact(game, strike, minimum=3, pattern=hitsExtra(strike.scenario)?'newest':'core') {
  const quest=catalog[game.id]
  if (game.turns.length < minimum || game.turns.length > 3 || strike.target !== game.blocks[0].name ||
      !quest.events.includes(strike.scenario)) throw Error('Invalid launch')
  const hits=game.blocks.map(({tests},i)=>{
    if(!targeted(pattern,i,game.blocks.length)) return 'untouched'
    return tests.includes(strike.scenario)?'survived':'collapsed'
  })
  const remaining=game.blocks.filter((_,i)=>hits[i]!=='collapsed')
  const lost=hits.slice(1).filter(hit=>hit==='collapsed').length
  const standing=hits.length-1-lost
  const core=hits[0]==='survived'?5:0
  const score={core,standing,lost,total:core?core+standing-2*lost:0}
  return {hits,remaining,score}
}
export function resolve(game,strike) {
  return impact(game,strike).hits[0]
}
