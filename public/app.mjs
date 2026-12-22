import {quests,extras,scenarios,start,move,scripted,impact,hitsExtra} from './game.mjs'
const $ = id=>document.getElementById(id)
const put = (id,value)=>$(id).textContent=value
const short = {disconnect:'Network','large-file':'Huge file','slow-query':'Timeout','empty-index':'Index',conflict:'Conflict'}
let id=0, game, selected=0, locked=false, cached
const buttons = quests.map((q,i)=>{
  const button = document.createElement('button')
  button.textContent = q.feature
  button.onclick = ()=>choose(i)
  $('options').append(button)
  return button
})
function choose(i){
  id=i
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  $('promise').value=quests[i].promise
  $('enter').disabled=false
  preview()
}
function preview(){
  game=start(id,$('promise').value.trim())
  selected=0
  draw(false)
  put('caption',quests[id].feature+' · Promised feature')
}
function draw(interactive){
  $('deck').replaceChildren(...game.blocks.map(({name,tests},i)=>{
    const b=document.createElement('button')
    b.className='block'+(tests.length?' safe':'')
    b.textContent=name
    const state=document.createElement('b')
    state.textContent=tests.length===2?'✓ BOTH':tests.length?'✓ '+short[tests[0]]:'UNTESTED'
    const label=tests.length?'tested for '+tests.map(s=>scenarios[s]).join(' and '):'untested'
    b.setAttribute('aria-label',name+', '+label)
    b.title=name+' · '+label
    b.append(state)
    b.disabled=!interactive
    if(interactive) b.setAttribute('aria-pressed',selected===i)
    b.onclick=()=>{selected=i; render(); $('deck').children[i].focus()}
    return b
  }))
}
function renderTests(ready){
  const block=game.blocks[selected]
  const core=game.blocks[0].name
  const newest=game.blocks.at(-1).name
  put('testTitle',ready?'Possible strikes':'Test '+block.name+' · 1 turn each')
  $('tests').replaceChildren(...quests[id].events.map(scenario=>{
    const row=document.createElement(ready?'div':'button')
    const covered=block.tests.includes(scenario)
    row.className='risk'+(covered?' covered':'')
    row.textContent=(covered?'✓ ':'')+scenarios[scenario]
    const target=document.createElement('span')
    target.textContent=hitsExtra(scenario)?core+' + '+(game.blocks.length>1?newest:'newest extra'):core+' only'
    row.append(target)
    if(!ready){
      row.id='test-'+scenario
      row.disabled=covered
      row.setAttribute('aria-label',(covered?'Covered':'Test')+' '+block.name+' · '+scenarios[scenario]+'. Hits '+target.textContent)
      row.onclick=()=>act('Test',scenario)
    }
    return row
  }))
}
function render(){
  const n=game.turns.length, ready=n===3
  const core=game.blocks[0], block=game.blocks[selected]
  draw(!ready)
  put('phase',ready?'03 / LAUNCH':'02 / TURN '+(n+1)+' OF 3')
  put('heading',ready?'Time’s up.':'Prepare the demo.')
  put('pledge','“'+game.promise+'”')
  $('history').replaceChildren(...[0,1,2].map(i=>{
    const slot=document.createElement('span')
    const turn=game.turns[i]
    slot.textContent=short[turn]?'✓ '+short[turn]:turn||'· '+(i+1)+' ·'
    if(turn) slot.className='spent'
    return slot
  }))
  $('actions').hidden=false
  $('scope').hidden=ready
  $('score').hidden=true
  $('launch').hidden=!ready
  $('launch').disabled=false
  $('again').hidden=true
  const extra=extras.find(name=>!game.blocks.some(b=>b.name===name))
  $('build').lastElementChild.textContent='+ '+(extra||'')
  $('cut').disabled=game.blocks.length===1
  $('cut').lastElementChild.textContent=$('cut').disabled?'No extras':'− '+game.blocks[selected||game.blocks.length-1].name
  renderTests(ready)
  put('caption',core.name+' · Promised feature')
  let tip=core.name+' is worth 5. If it falls, you score zero. Test the risk your promise suggests.'
  if(selected) tip='Testing '+block.name+' won’t protect '+core.name+'. Select '+core.name+' to switch back.'
  else if(core.tests.length===2) tip='Both risks covered. Build an extra for +1 if it stands or −2 if it falls.'
  else if(core.tests.length) tip=game.blocks.length>1?'Build for +1, cover both risks or cut an extra to avoid −2.':'Cover the other risk or build for +1 per standing extra.'
  else if(n) tip='Select a block to test. If '+core.name+' falls, you score zero.'
  if(ready) tip=core.tests.length===2?'Both core risks covered. An extra can still fall.':
    core.tests.length?'One risk covered. A hit on the other wipes the score.':'No core tests. Either strike wipes the score.'
  put('hint',tip)
}
function begin(){
  locked=false
  $('scene').className=''
  put('source','Awaiting launch')
  put('quote','')
  $('quote').hidden=true
  $('reset').hidden=false
  $('choose').hidden=true
  $('play').hidden=false
  preview()
  render()
  $('heading').focus({preventScroll:true})
}
$('promise').oninput=()=>$('enter').disabled=!$('promise').value.trim()
$('enter').onclick=()=>{cached=null; begin()}
$('again').onclick=begin
$('reset').onclick=()=>{
  if(locked)return
  put('source','Awaiting launch')
  $('scene').className=''
  $('quote').hidden=true
  $('reset').hidden=true
  $('choose').hidden=false
  $('play').hidden=true
  preview()
  buttons[id].focus({preventScroll:true})
}
function act(action,scenario){
  const index=action==='Cut'?(selected||game.blocks.length-1):selected
  const next=move(game,action,index,scenario)
  if(next===game)return
  game=next
  if(action!=='Test'||game.turns.length===3) selected=0
  render()
  $(game.turns.length===3?'launch':'heading').focus({preventScroll:true})
}
$('build').onclick=()=>act('Build')
$('cut').onclick=()=>act('Cut')

function showScore({core,standing,lost,total}){
  const rows=[
    ['Core · '+game.blocks[0].name,core?'+5':'0'],
    ['Standing extras · '+standing+' × +1',core?'+'+standing:'void'],
    ['Collapsed extras · '+lost+' × −2',!core?'void':lost?'−'+2*lost:'0'],
    [core?'Score':'Score · core collapsed',total]
  ]
  $('score').replaceChildren(...rows.map(([text,points])=>{
    const row=document.createElement('div')
    const value=document.createElement('strong')
    row.textContent=text
    value.textContent=points
    row.append(value)
    return row
  }))
  $('score').hidden=false
}
$('launch').onclick=async()=>{
  if(locked)return
  locked=true
  $('actions').hidden=true
  $('launch').disabled=$('reset').disabled=true
  if(!cached){
    put('source','Choosing strike…')
    put('hint','The Deadline is reading your promise…')
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),4500)
    $('launch').hidden=true
    $('skip').hidden=false
    $('skip').onclick=()=>controller.abort()
    try{
      const response=await fetch('/strike',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:game.id,promise:game.promise}),signal:controller.signal})
      if(!response.ok) throw Error()
      cached=await response.json()
    }catch{ cached=scripted(game) }
    finally{
      clearTimeout(timer)
      $('skip').hidden=true
      $('skip').onclick=null
    }
  }
  const {hits,score}=impact(game,cached)
  const result=hits[0]
  const extra=hits.findIndex((hit,i)=>i>0 && hit!=='untouched')
  if(extra>0) $('deck').children[extra].classList.add(hits[extra])
  put('source',cached.source)
  put('quote','“'+cached.phrase+'”')
  $('quote').hidden=false
  put('caption',scenarios[cached.scenario])
  $('scene').className='hit '+result
  await new Promise(done=>setTimeout(done,matchMedia('(prefers-reduced-motion: reduce)').matches?30:1300))
  put('heading',cached.target+' '+result+'.')
  put('phase','04 / '+(result==='collapsed'?'DEMO FAILED':'DEMO SAVED'))
  showScore(score)
  const risk=scenarios[cached.scenario]
  let feedback=result==='collapsed'?'Test '+cached.target+' for '+risk+' to keep your points.':risk+' covered. '+cached.target+' held.'
  if(extra>0){
    const name=game.blocks[extra].name
    feedback+=hits[extra]==='collapsed'?' '+name+' fell. Cut it or test it.':' '+name+' held too.'
  }
  put('hint',feedback)
  $('launch').hidden=true
  $('again').hidden=false
  $('reset').disabled=locked=false
  $('again').focus({preventScroll:true})
}
choose(0)

