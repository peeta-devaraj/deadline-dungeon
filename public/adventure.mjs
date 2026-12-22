import {catalog,seed,extras,scenarios,targeted} from './game.mjs'
import {beginDeep,rooms,types,turns,sign,spend,allowance,settle,proceed,replayDeep,tally,
  deepInput,scriptedDeep,validStrike,footprint,patternText,nextSeed,validSeed} from './deep.mjs'
import {wordmark,sites,atlas,landscape,animateBoss,bosses,emblem} from './scenes.mjs'
import {toggle,sound,attack,finale,travel,stopEffect} from './effects.mjs'

const $=id=>document.getElementById(id)
const put=(id,s)=>$(id).textContent=s
function el(tag,text,cls){
  const e=document.createElement(tag)
  if(text!==undefined)e.textContent=text
  if(cls)e.className=cls
  return e
}
const focus=id=>$(id).focus({preventScroll:true})
const storageKey='deadline-dungeon.deep.highscore.1'
function best(){
  try{
    const n=Number(localStorage.getItem(storageKey))
    if(Number.isInteger(n)&&n>=0&&n<=45)return n
  }catch{}
  return 0
}
function saveBest(n){
  try{
    const old=best()
    if(n>old)localStorage.setItem(storageKey,String(n))
    return n>old?'New personal best · '+n+' points':'Personal best · '+old+' points'
  }catch{return 'Personal best unavailable in this browser'}
}
const initial=Number(new URLSearchParams(location.search).get('seed'))
let run=beginDeep(validSeed(initial)?initial:seed)
let selected=0,busy=false,stopBoss
const feature=()=>catalog[run.id].feature
const risks=()=>catalog[run.id].events
const short={disconnect:'Network','large-file':'Huge file','slow-query':'Timeout','empty-index':'Index',
  conflict:'Conflicts','rate-limit':'Limit','schema-change':'Schema','cold-start':'Startup',migration:'Migration'}
const coreNames=['Export','Search','Sync','API','Deploy']
const pad=n=>String(n).padStart(2,'0')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const delay=t=>new Promise(done=>setTimeout(done,reduced.matches?0:t))
function panel(id){
  for(const child of $('panel').children)child.hidden=child.id!==id
  $('panel').dataset.page=id
}
function status(){
  const {score,met}=tally(run)
  const done=run.phase==='complete'
  put('seed',(run.recorded?'Replay #':'Seed #')+run.seed)
  put('time',run.turns+' / '+turns+' turns left')
  put('total',score+' pts')
  const reserve=run.phase==='playing'||run.phase==='map'?rooms.length-run.id-1:0
  put('reserve',done?met+' of 5 kept':run.phase==='outcome'?(run.id===4?'Run complete':'Carry forward'):
    reserve?reserve+' reserved':'Final chamber')
  $('ticks').replaceChildren(...Array.from({length:turns},(_,i)=>el('i','',
    i>=run.turns?'spent':i>=run.turns-reserve?'reserved':'open')))
  $('progress').replaceChildren(...rooms.map((name,i)=>{
    const room=run.history[i]
    const state=room?(room.met?'kept':'lost'):run.id===i?'current':'future'
    const node=el('span',room?(room.met?'✓':'×'):String(i+1),state)
    node.title=name+' · '+state
    node.setAttribute('aria-label',node.title)
    return node
  }))
}
function map(landing=false){
  selected=0
  $('view').className='atlas theme'+run.id
  $('boss').hidden=$('blocks').hidden=$('bossName').hidden=$('source').hidden=true
  $('pins').hidden=false
  stopEffect($('effect'))
  atlas($('world'),run.history)
  $('pins').replaceChildren(...rooms.map((name,i)=>{
    const old=run.history[i]
    const state=old?(old.met?'kept':'lost'):!landing&&i===run.id?'current':'future'
    const label=el('div',undefined,'pin '+state)
    label.append(el('b',old?(old.met?'✓':'×'):i+1),el('span',name))
    return label
  }))
  status()
  if(landing){
    panel('welcome')
    put('record',best()?'Personal best · '+best()+' pts':'Gold at 30 points · Keep all five')
    return
  }
  travel($('effect'),sites,run.id)
  panel('offer')
  const id=run.id
  put('number','Chamber '+pad(id+1)+' / 05 · '+rooms[id])
  put('title',feature())
  const original=run.recorded?.[id]
  put('brief','“'+(original?.promise??deepInput(run.seed,id,types[0]).promise)+'”')
  $('scout').replaceChildren(...risks().map(s=>{
    const row=el('div',scenarios[s])
    row.append(el('span',patternText[footprint(id,s)]))
    return row
  }))
  for(const type of types){
    const button=$(type.toLowerCase())
    button.disabled=!!original && type!==original.type
    button.classList.toggle('signed',original?.type===type)
  }
  const available=run.turns-(rooms.length-1-id)
  const extraAlwaysHit=risks().every(s=>footprint(id,s)!=='core')
  put('warning',original?'Replay keeps your '+original.type+' contract and strike. Change your actions.':
    available===1?'Only one turn here. Choose Reliable and test the core.':
    available===2 && extraAlwaysHit?'Only two turns here. Both strikes hit your extra. Choose Reliable.':
    'Miss the contract and this room earns zero. Signing costs no turns.')
  focus('title')
  window.scrollTo(0,0)
}
function begin(next){
  if(busy)return
  run=next
  history.replaceState(null,'','/deep?seed='+run.seed)
  sound('enter')
  map()
}
function choose(type){
  if(busy||run.phase!=='map')return
  stopEffect($('effect'))
  run=sign(run,type)
  const id=run.id
  $('view').className='battle theme'+id
  $('pins').hidden=true
  $('boss').hidden=$('blocks').hidden=$('bossName').hidden=$('source').hidden=false
  landscape($('world'),id)
  stopBoss=animateBoss($('boss'),id,reduced)
  put('bossName',bosses[id])
  put('feature',feature())
  put('promise','“'+run.game.promise+'”')
  put('type',type==='Reliable'?'Reliable · Save core':'Ambitious · Core + extra')
  panel('turn')
  render()
  sound('buy')
  focus('feature')
  window.scrollTo(0,0)
}
function drawBlocks(interactive){
  const blocks=run.game.blocks
  $('blocks').replaceChildren(...blocks.map(({name,tests},i)=>{
    const b=el('button',undefined,'block'+(tests.length?' safe':''))
    b.append(el('strong',i?name:coreNames[run.id]),
      el('small',tests.length===2?'✓ Both':tests.length?'✓ '+short[tests[0]]:'Untested'))
    b.title=name+' · '+(tests.length?tests.map(s=>scenarios[s]).join(' and '):'Untested')
    b.setAttribute('aria-label',b.title)
    if(interactive)b.setAttribute('aria-pressed',i===selected)
    b.disabled=!interactive
    b.onclick=()=>{
      if(busy)return
      selected=i
      render()
      $('blocks').children[i].focus({preventScroll:true})
    }
    return b
  }))
}
function render(){
  const {used,available,canLaunch}=allowance(run)
  if(!available)selected=0
  const blocks=run.game.blocks,block=blocks[selected]
  status()
  drawBlocks(available>0)
  put('used',used+' / '+(used+available)+' actions')
  $('scope').hidden=!available
  $('build').lastElementChild.textContent='+ '+(extras.find(name=>!blocks.some(b=>b.name===name))??'')
  $('cut').disabled=blocks.length===1
  $('cut').lastElementChild.textContent=blocks.length===1?'No extras':'− '+blocks[selected||blocks.length-1].name
  put('chooseTest',available?'Test '+(selected?block.name:coreNames[run.id])+' · One turn each':'Possible strikes')
  $('tests').replaceChildren(...risks().map(s=>{
    const pattern=footprint(run.id,s),covered=block.tests.includes(s)
    const row=el(available?'button':'div',undefined,'risk'+(covered?' covered':''))
    const title=el('strong',(covered?'✓ ':'')+scenarios[s])
    const victims=blocks.filter((_,i)=>i && targeted(pattern,i,blocks.length))
    const actual=victims.length?describeFootprint(pattern,victims):patternText[pattern]
    row.append(title,el('span',actual))
    if(available){
      row.disabled=covered
      row.id='test-'+s
      row.setAttribute('aria-label',(covered?'Covered ':'Test ')+block.name+' for '+scenarios[s]+'. '+actual)
      row.onclick=()=>act('Test',s)
    }
    return row
  }))
  const ambitious=run.type==='Ambitious'
  let tip='The first claim is a clue. Either risk can strike.'
  if(!available)tip='No more actions here. Launch to resolve the contract.'
  else if(selected)tip='Only '+block.name+' gains this test. Select '+coreNames[run.id]+' to protect the core.'
  else if(block.tests.length===2)tip='Core fully tested. Build for points or launch now.'
  else if(block.tests.length)tip=run.id===4?'Final room. Cover the other risk or risk an extra for a point.':'Launch early to save turns. A standing extra earns 1, a fallen extra costs 2.'
  else if(blocks.length>1)tip='Test the core. Losing it voids all points, even if extras stand.'
  if(ambitious && blocks.length===1)tip=available?'Build at least one extra. A surviving core alone earns zero.':'No extra built. This contract will fail.'
  if(ambitious && !used)tip='Build an extra. The first claim is a clue. Either risk can strike.'
  if(ambitious && blocks.length===2 && blocks[0].tests.length){
    const exposed=blocks[0].tests.filter(s=>footprint(run.id,s)!=='core' && !blocks[1].tests.includes(s))
    if(available && exposed.length){
      tip=(selected?'Test ':'Select ')+blocks[1].name+(selected?' for ':' and test ')+scenarios[exposed[0]]+' to keep your extra.'
    }else if(exposed.length===blocks[0].tests.length){
      tip='No strike leaves both blocks standing. Keep going for points.'
    }
  }
  if(!available && !blocks[0].tests.length)tip='No core tests. This contract will fail, but you can finish the run.'
  put('tip',tip)
  put('source',rooms[run.id]+' · '+(available?'Select a block to test':'Ready to launch'))
  $('launch').disabled=!canLaunch
  put('launch','Launch '+coreNames[run.id]+' →')
}
function describeFootprint(pattern,targets){
  if(pattern==='all')return 'Core + all extras'
  return 'Core + '+targets[0].name+' ('+pattern+')'
}
function act(action,risk){
  if(busy || run.phase!=='playing')return
  const i=action==='Cut'?(selected||run.game.blocks.length-1):selected
  const next=spend(run,action,i,risk)
  if(next===run)return
  run=next
  if(action!=='Test')selected=0
  sound(action==='Test'?'test':action==='Cut'?'cut':'buy')
  render()
  if(action==='Build')$('blocks').lastElementChild.classList.add('built')
  if(action==='Test')$('blocks').children[i].classList.add('fortified')
  if(!allowance(run).available)focus('launch')
  else if(action==='Test')focus('feature')
}

async function selectStrike(){
  const {seed,id,type,recorded}=run
  if(recorded)return recorded[id].strike
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),4500)
  $('skip').onclick=()=>controller.abort()
  try{
    const response=await fetch('/deep-strike',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({seed,id,type}),signal:controller.signal})
    if(response.ok){
      const strike=await response.json()
      if(validStrike(seed,id,type,strike))return strike
    }
  }catch{
    // A skipped or unreachable service uses the exact same contract.
  }finally{
    clearTimeout(timer)
    $('skip').onclick=null
  }
  return scriptedDeep(seed,id,type)
}
async function launch(){
  if(busy || run.phase!=='playing' || !allowance(run).canLaunch)return
  busy=true
  $('help').disabled=true
  panel('incoming')
  drawBlocks(false)
  put('risk','Choosing strike…')
  put('target','')
  put('source','Reading the promise…')
  $('skip').hidden=false
  focus('risk')
  window.scrollTo(0,0)
  const strike=await selectStrike()
  stopBoss()
  run=settle(run,strike)
  const room=run.history.at(-1)
  $('skip').hidden=true
  put('risk',scenarios[strike.scenario])
  put('target','“'+strike.phrase+'”')
  put('source',(run.recorded?'Replay · ':'')+strike.source)
  await attack($('effect'),room,$('blocks'))
  const {met,score,hits,game}=room
  panel('outcome')
  status()
  put('hit',scenarios[strike.scenario]+' · '+room.type)
  put('verdict',met?'Contract kept!':'Contract failed')
  $('verdict').className=met?'kept':'lost'
  const reason=!score.core?'Core collapsed.':!met?'Core saved, but no extra survived.':'Core saved.'
  const losses=game.blocks.filter((_,i)=>i && hits[i]==='collapsed').map(b=>b.name)
  $('why').replaceChildren(el('q',strike.phrase),el('span',reason+(losses.length?' Lost '+losses.join(' and ')+'.':'')))
  $('points').replaceChildren(...[
    ['Core feature',score.core?'+5':'0'],
    ['Standing extras × '+score.standing,'+'+score.standing],
    ['Fallen extras × '+score.lost,score.lost?'−'+score.lost*2:'0'],
    ['Ambitious bonus',room.bonus?'+2':'0'],
    [met?'Room score':'Score void',room.points]
  ].map(([text,points],i)=>{
    const row=el('div',text)
    row.append(el('b',!met && i<4?'void':points))
    return row
  }))
  put('next',run.id===4?'See results →':'Next chamber →')
  sound(met?'saved':'fail')
  if(!met)$('view').classList.add('fallen')
  else $('boss').classList.add('banished')
  busy=false
  $('help').disabled=false
  focus('verdict')
}
async function advance(){
  if(busy||run.phase!=='outcome')return
  busy=true
  $('next').disabled=true
  $('curtain').hidden=false
  await delay(230)
  run=proceed(run)
  $('boss').className=''
  if(run.phase==='complete')results()
  else{map();sound('enter')}
  $('curtain').hidden=true
  $('next').disabled=false
  busy=false
}
function results(){
  const {grade,score,met}=tally(run)
  status()
  panel('results')
  $('view').className=grade?'victory':'defeat'
  $('boss').hidden=$('blocks').hidden=$('bossName').hidden=$('source').hidden=true
  atlas($('world'),run.history)
  $('pins').hidden=false
  $('pins').replaceChildren()
  $('arrival').hidden=false
  const badge=el('canvas')
  emblem(badge,grade)
  $('arrival').replaceChildren(badge,el('b',grade?'Throne claimed':'Throne denied'))
  put('finalSeed','Deep Run · '+(run.recorded?'Replay':'Seed')+' #'+run.seed)
  put('grade',grade??'Run failed')
  $('grade').className=grade==='Gold'?'goldGrade':grade?grade.toLowerCase():'lost'
  put('summary',score+' points · '+met+' of 5 contracts kept')
  $('history').replaceChildren(...run.history.map(room=>{
    const row=el('details')
    const line=el('summary')
    const name=el('strong',(room.met?'✓ ':'× ')+room.strike.target,room.met?'kept':'lost')
    const label=el('span',room.type+(room.bonus?' +2':''))
    line.append(name,label,el('b',room.points+' pts'))
    const reason=!room.score.core?'Core lost':!room.met?'No extra standing':'Kept'
    const info=scenarios[room.strike.scenario]+' · '+room.strike.source+' · '+room.game.turns.length+' turn'+(room.game.turns.length===1?'':'s')
    const held=room.score.standing,fallen=room.score.lost
    row.append(line,el('p',info),el('p','“'+room.strike.phrase+'”'),
      el('p',reason+' · '+held+' extra'+(held===1?'':'s')+' held · '+fallen+' fell'),
      el('p',room.met?'5 core + '+held+' standing − '+(2*fallen)+' lost + '+room.bonus+' bonus = '+room.points:
        'Missed contract · 0 points'))
    return row
  }))
  put('pb',saveBest(score))
  focus('grade')
  window.scrollTo(0,0)
  finale($('effect'),!!grade)
}
$('begin').onclick=()=>begin(run)
$('reliable').onclick=()=>choose('Reliable')
$('ambitious').onclick=()=>choose('Ambitious')
$('build').onclick=()=>act('Build')
$('cut').onclick=()=>act('Cut')
$('launch').onclick=launch
$('next').onclick=advance
$('replay').onclick=()=>{$('arrival').hidden=true;begin(replayDeep(run))}
$('new').onclick=()=>{$('arrival').hidden=true;begin(beginDeep(nextSeed(run.seed)))}
$('help').onclick=()=>$('guide').showModal()
$('resume').onclick=()=>$('guide').close()
$('audio').onclick=()=>{
  const playing=toggle()
  $('audio').setAttribute('aria-pressed',String(playing))
  $('audio').setAttribute('aria-label',playing?'Mute sound':'Enable sound')
}
for(let i=0;i<23;i++)$('motes').append(el('i'))
wordmark($('wordmark'))
map(true)

