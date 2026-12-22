import {quests,extras,scenarios,hitsExtra,seed} from './game.mjs'
import {budget,chambers,newRun,replay,nextSeed,validSeed,allowance,spend,finishChamber,advance,summary,fallbackStrike} from './sprint.mjs'
import {skyline,logo} from './art.mjs'

const $=id=>document.getElementById(id)
const put=(id,text)=>$(id).textContent=text
function el(tag,text,style){
  const element=document.createElement(tag)
  if(text!==undefined) element.textContent=text
  if(style) element.className=style
  return element
}
function icon(name){
  const node=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const use=document.createElementNS(node.namespaceURI,'use')
  use.setAttribute('href','#'+name)
  node.append(use)
  node.setAttribute('aria-hidden','true')
  return node
}
const short={disconnect:'Network','large-file':'Huge file','slow-query':'Timeout','empty-index':'Index',conflict:'Conflict'}
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const focus=id=>$(id).focus({preventScroll:true})
const top=()=>window.scrollTo(0,0)
const requested=Number(new URLSearchParams(location.search).get('seed'))
let run, selected=0, busy=false
skyline($('land'))
logo($('logo'))
for(const layer of document.querySelectorAll('.motes')){
  for(let i=0;i<28;i++)layer.append(el('i'))
}
function show(view){
  for(const section of ['entrance','campaign','summary']) $(section).hidden=section!==view
  $('frame').className=view
}
function startRun(next){
  run=next
  history.replaceState(null,'','/?seed='+run.seed)
  show('campaign')
  enterRoom()
}
function enterRoom(){
  selected=0
  const {id}=run.game
  $('campaign').className=['ember','crystal','storm'][id]
  $('arena').className=''
  $('quote').hidden=true
  put('quote','')
  put('location',chambers[id])
  put('runID',(run.recorded?'Replay #':'Seed #')+run.seed)
  put('roomNum','Chamber 0'+(id+1)+' / 03')
  put('feature',quests[id].feature)
  put('promise','“'+run.game.promise+'”')
  $('decision').hidden=false
  $('outcome').hidden=$('pending').hidden=true
  render()
  focus('feature')
  top()
}
function status(){
  put('points',summary(run).score)
  $('path').replaceChildren(...quests.map(({feature},i)=>{
    const room=run.history[i]
    const state=room?(room.score.core?'saved':'failed'):i===run.game.id?'active':'future'
    const step=el('span',undefined,'step '+state)
    step.append(el('b',room?(room.score.core?'✓':'×'):String(i+1)),el('span',feature))
    step.setAttribute('aria-label',feature+' '+state)
    if(state==='active') step.setAttribute('aria-current','step')
    return step
  }))
  const {reserved}=allowance(run)
  put('left',run.turns+' / '+budget+' turns left')
  const locked=run.phase==='impact'?0:reserved
  const note=reserved===2?'2 reserved for later':reserved===1?'1 reserved for Sync':'Final chamber'
  put('reserve',run.phase==='impact'?(reserved?'Carry forward':'Sprint over'):note)
  $('ticks').replaceChildren(...Array.from({length:budget},(_,i)=>
    el('i',undefined,i>=run.turns?'spent':i>=run.turns-locked?'reserved':'open')))
}
function draw(){
  const {game}=run
  const enabled=allowance(run).available>0
  $('blocks').replaceChildren(...game.blocks.map(({name,tests},i)=>{
    const button=el('button',undefined,'block'+(tests.length?' tested':''))
    const description=tests.length?'covered for '+tests.map(s=>scenarios[s]).join(' and '):'untested'
    button.setAttribute('aria-label',name+', '+description)
    button.title=name+' · '+description
    button.disabled=!enabled
    if(enabled) button.setAttribute('aria-pressed',selected===i)
    const badge=tests.length===2?'✓ Both':tests.length?'✓ '+short[tests[0]]:'Untested'
    button.append(el('strong',name),el('small',badge))
    button.onclick=()=>{
      selected=i
      render()
      $('blocks').children[i].focus({preventScroll:true})
    }
    return button
  }))
}
function render(){
  const {game}=run
  const {available,used,canLaunch}=allowance(run)
  if(!available) selected=0
  const block=game.blocks[selected],core=game.blocks[0]
  const last=game.blocks.at(-1)
  status()
  draw()
  put('arenaFoot',available?(game.blocks.length>1?'Select a block to test it':core.name+' · Promised feature'):'Ready to launch')
  put('actionCount',used+' / '+(used+available)+' actions')
  const next=extras.find(name=>!game.blocks.some(b=>b.name===name))
  $('scope').hidden=!available
  $('build').lastElementChild.textContent='+ '+(next??'')
  $('cut').disabled=game.blocks.length===1
  $('cut').lastElementChild.textContent=$('cut').disabled?'No extras':'− '+(selected?block:last).name
  put('testing',available?'Test '+block.name+' · 1 turn each':'Possible strikes')
  $('tests').replaceChildren(...quests[game.id].events.map(risk=>{
    const covered=block.tests.includes(risk)
    const row=el(available?'button':'div',undefined,'test'+(covered?' covered':''))
    const name=el('strong',scenarios[risk])
    const hit=hitsExtra(risk)?(game.blocks.length===1?'Core + newest extra':'Core + '+last.name):'Core only'
    const symbol=covered?el('b','✓'):icon('shield')
    row.append(symbol,name,el('small',hit))
    if(available){
      row.disabled=covered
      row.id='test-'+risk
      row.setAttribute('aria-label',(covered?'Covered':'Test')+' '+block.name+' for '+scenarios[risk]+'. Hits '+hit)
      row.onclick=()=>act('Test',risk)
    }
    return row
  }))
  let tip='The first claim is a clue. Either risk can strike.'
  if(!available) tip=run.turns===0?'No turns left. Launch to face the final strike.':'Chamber limit reached. Launch to face one of these strikes.'
  else if(selected) tip='Testing '+block.name+' protects only this extra. Select '+core.name+' to cover the core.'
  else if(core.tests.length===2) tip='Both risks covered. Build for more points or launch now.'
  else if(core.tests.length) tip=game.id===2?'Cover both risks or build for +1. A fallen extra costs 2.':'Launch early to save turns. Standing extras earn 1, fallen extras cost 2.'
  else if(used) tip='If '+core.name+' falls, this chamber scores zero. Test before launch.'
  else if(available===1) tip='One turn left. Pick the risk most likely to hit '+core.name+'.'
  put('hint',tip)
  $('launch').disabled=!canLaunch
  $('launch').lastElementChild.textContent='Launch '+core.name
}
function act(action,risk){
  if(busy)return
  const i=action==='Cut'?(selected||run.game.blocks.length-1):selected
  const next=spend(run,action,i,risk)
  if(next===run)return
  run=next
  if(action!=='Test') selected=0
  render()
  if(!allowance(run).available)focus('launch')
  else if(action==='Test')focus('feature')
  else if(action==='Build')$('blocks').lastElementChild.classList.add('built')
}

async function selectStrike(){
  const {id}=run.game
  if(run.recorded)return run.recorded[id]
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),4500)
  $('skip').onclick=()=>controller.abort()
  try{
    const response=await fetch('/sprint-strike',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id,seed:run.seed}),signal:controller.signal})
    if(response.ok){
      const strike=await response.json()
      const valid=quests[id].events.includes(strike.scenario) && strike.target===quests[id].feature &&
        ['Scripted fallback','Model selection'].includes(strike.source) &&
        run.game.promise.split('.').map(s=>s.trim()).filter(Boolean).includes(strike.phrase)
      if(valid)return strike
    }
  }catch{
    // Offline, skipped and timed-out selections all use the same seeded fallback.
  }finally{
    clearTimeout(timer)
    $('skip').onclick=null
  }
  return fallbackStrike(run.seed,id)
}

async function launch(){
  if(busy||!allowance(run).canLaunch)return
  busy=true
  $('menuButton').disabled=true
  $('decision').hidden=true
  $('pending').hidden=false
  focus('pendingTitle')
  put('arenaFoot','Dungeon Master is choosing…')
  for(const b of $('blocks').children){
    b.disabled=true
    b.removeAttribute('aria-pressed')
  }
  top()
  const strike=await selectStrike()
  run=finishChamber(run,strike)
  const room=run.history.at(-1)
  const {score,game,hits}=room
  $('skip').hidden=true
  put('quote','“'+strike.phrase+'”')
  $('quote').hidden=false
  put('arenaFoot',(run.recorded?'Replay · ':'')+strike.source)
  put('pendingTitle',scenarios[strike.scenario]+'!')
  put('strikeInfo','Target · '+strike.target+(hits.length>1 && hits.at(-1)!=='untouched'?' + '+game.blocks.at(-1).name:''))
  $('arena').className='hit'
  hits.forEach((hit,i)=>$('blocks').children[i].classList.add(hit))
  await new Promise(done=>setTimeout(done,reduce.matches?10:1250))
  status()
  $('pending').hidden=true
  $('skip').hidden=false
  put('pendingTitle','Strike incoming…')
  put('strikeInfo','')
  $('outcome').hidden=false
  put('risk','Strike · '+scenarios[strike.scenario])
  put('verdict',strike.target+(score.core?' saved!':' fell.'))
  $('verdict').className=score.core?'saved':'failed'
  let why=score.core?'Your test held.':'Test for '+scenarios[strike.scenario]+' to save the core.'
  if(hits.length>1 && hits.at(-1)!=='untouched') why+=' '+game.blocks.at(-1).name+(score.lost?' collapsed.':' held too.')
  put('consequence',why)
  $('breakdown').replaceChildren(...[
    ['Promised feature',score.core?'+5':'0'],
    ['Standing extras × '+score.standing,score.core?'+'+score.standing:'void'],
    ['Fallen extras × '+score.lost,!score.core?'void':score.lost?'−'+2*score.lost:'0'],
    ['Chamber score',String(score.total)]
  ].map(([label,value])=>{
    const row=el('div',label)
    row.append(el('b',value))
    return row
  }))
  put('next',game.id===2?'See results →':'Next · '+quests[game.id+1].feature+' →')
  $('menuButton').disabled=false
  busy=false
  focus('verdict')
}
function results(){
  const {score,saved,failed,grade}=summary(run)
  show('summary')
  put('endSeed',(run.recorded?'Replay':'Final Sprint')+' · Seed #'+run.seed)
  $('receipt').className=grade==='Gold'?'goldMedal':grade?.toLowerCase()??'defeat'
  put('grade',grade?grade+'!':'Sprint failed')
  put('total',score+' points · '+saved.length+' of 3 saved')
  $('rooms').replaceChildren(...run.history.map(({strike,game,score})=>{
    const row=el('details',undefined,'report')
    const state=el('span',score.core?'✓ Saved':'× Failed',score.core?'saved':'failed')
    const room=el('div')
    room.append(el('strong',strike.target),state)
    const title=el('div',undefined,'reportTitle')
    title.append(room,el('b',score.total+' pts'))
    const sub=el('div',scenarios[strike.scenario]+' · '+game.turns.length+' turn'+(game.turns.length===1?'':'s')+' · '+strike.source)
    const line=el('summary')
    line.append(title,sub)
    const detail=score.core?'Core +5 · Standing +'+score.standing+' · Fallen '+(score.lost?'−'+score.lost*2:'0'):'Core failed · Extra points void'
    row.append(line,el('p','“'+strike.phrase+'”'),el('p',detail))
    return row
  }))
  put('recap',failed.length?'Replay and protect '+failed.join(' + ')+'.':
    grade==='Gold'?'Every promise kept. Gold secured.':'Silver at 15 points · Gold at 17 points')
  focus('grade')
  top()
}
$('play').onclick=()=>startRun(newRun(validSeed(requested)?requested:seed))
$('build').onclick=()=>act('Build')
$('cut').onclick=()=>act('Cut')
$('launch').onclick=launch
$('next').onclick=()=>{
  run=advance(run)
  if(run.phase==='complete')results()
  else enterRoom()
}
$('replay').onclick=()=>startRun(replay(run))
$('new').onclick=()=>startRun(newRun(nextSeed(run.seed)))
$('menuButton').onclick=()=>$('menu').showModal()
$('resume').onclick=()=>$('menu').close()
show('entrance')

