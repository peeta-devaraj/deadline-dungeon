let audio
let enabled=false
let volume
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const tunes={
  enter:[196,294,392],buy:[392,523],test:[523,784],cut:[262,147],
  core:[523,262,131,65],newest:[147,196,294,440,98],oldest:[880,659,494,330,165],
  all:[98,147,98,220,98,330],fail:[294,261,220,147],
  saved:[392,523,659,784],win:[262,330,392,523,392,523,659,784,1046],
  defeat:[330,294,220,196,147,110]
}
export function sound(name){
  if(!enabled || !audio)return
  const beat=['win','fail','defeat','saved'].includes(name) ? .11 : .067
  tunes[name].forEach((hz,i)=>{
    const t=audio.currentTime+i*beat
    const osc=audio.createOscillator(),amp=audio.createGain()
    osc.type=hz<250?'triangle':'square'
    osc.frequency.value=hz
    amp.gain.setValueAtTime(0,t)
    amp.gain.linearRampToValueAtTime(.032,t+.007)
    amp.gain.exponentialRampToValueAtTime(.0001,t+.19)
    osc.connect(amp).connect(volume)
    osc.start(t)
    osc.stop(t+.2)
  })
}
export function toggle(){
  try{
    if(!audio){
      audio=new AudioContext()
      volume=audio.createGain()
      volume.connect(audio.destination)
    }
    enabled=!enabled
    volume.gain.setTargetAtTime(enabled?1:0,audio.currentTime,.006)
    if(enabled){audio.resume();sound('buy')}
  }catch{enabled=false}
  return enabled
}

const active=new WeakMap()
export function stopEffect(canvas){
  cancelAnimationFrame(active.get(canvas))
  canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height)
}
function animate(canvas,duration,draw){
  const c=canvas.getContext('2d')
  stopEffect(canvas)
  if(reduced.matches)return Promise.resolve()
  return new Promise(done=>{
    const start=performance.now()
    function frame(time){
      const t=Math.max(0,(time-start)/duration)
      c.clearRect(0,0,320,240)
      if(t>=1)return done()
      c.save()
      draw(c,t)
      c.restore()
      active.set(canvas,requestAnimationFrame(frame))
    }
    active.set(canvas,requestAnimationFrame(frame))
  })
}
function ray(c,x,y,x2,y2,width,color){
  c.fillStyle=color
  const length=Math.max(1,Math.abs(x2-x),Math.abs(y2-y))
  for(let k=0;k<=length;k++)
    c.fillRect(Math.round(x+(x2-x)*k/length),Math.round(y+(y2-y)*k/length),width,width)
}
const colors={core:'#ffde61',oldest:'#de7aff',newest:'#ff6837',all:'#73ecff'}
export async function attack(canvas,room,blocks){
  const rect=canvas.getBoundingClientRect()
  const targets=room.hits.flatMap((hit,i)=>{
    if(hit==='untouched')return []
    const b=blocks.children[i].getBoundingClientRect()
    return [{i,x:Math.round((b.x+b.width/2-rect.x)*320/rect.width),y:Math.round((b.y+b.height*.4-rect.y)*240/rect.height),hit}]
  })
  const pattern=room.pattern,color=colors[pattern]
  let fired=false
  function fire(){
    if(fired)return
    fired=true
    for(const {i,hit} of targets) blocks.children[i].classList.add(hit)
  }
  sound(pattern)
  await animate(canvas,1330,(c,t)=>{
    const charge=Math.min(t/.46,1)
    if(t>=.46)fire()
    for(const {x,y,hit} of targets){
      c.globalAlpha=Math.max(0,Math.min(1,(.73-t)*5))
      if(pattern==='core'){
        // A concentrated lightning column from the boss to the core.
        let a=160,b=83
        for(let j=1;j<=12*charge;j++){
          const tx=j===12?x:x+Math.sin(j*6.9+Math.floor(t*22))*11
          const ty=83+j*(y-83)/12
          ray(c,a-2,b,tx-2,ty,6,color);ray(c,a,b,tx,ty,2,'#fffed2')
          a=tx;b=ty
        }
      }else if(pattern==='newest'){
        // Arcing fireballs split from a shared origin.
        for(let j=0;j<18;j++){
          const f=Math.max(0,charge-j*.023)
          const u=160+(x-160)*f+Math.sin(f*Math.PI)*(x===160?-25:25)
          const v=78+(y-78)*f-Math.sin(f*Math.PI)*31
          const size=12-j*.58
          c.fillStyle=j<2?'#fff9b9':j<9?'#ffad37':'#e34128'
          c.fillRect(Math.round(u-size/2),Math.round(v-size/2),Math.ceil(size),Math.ceil(size))
        }
      }else if(pattern==='oldest'){
        // Twin blades cut diagonally through the selected slots.
        const d=52*(1-charge)
        for(const s of [-1,1]){
          ray(c,x+s*42,y-49,x+s*d,y-d,6,color)
          ray(c,x+s*42+2,y-47,x+s*d+2,y-d,2,'#fff5fc')
        }
      }else{
        // A barrage descends over every threatened block.
        for(const dx of [-16,0,16]){
          const bottom=Math.min(y,charge*(y+12)-Math.abs(dx)*.7)
          ray(c,x+dx,0,x+dx,bottom,2,color)
          c.fillStyle='#f2ffff'
          c.fillRect(x+dx-2,Math.floor(bottom),6,9)
        }
      }
      if(fired){
        const f=(t-.46)/.54
        c.globalAlpha=Math.max(0,1-f)
        for(let k=0;k<22;k++){
          const a=k*2.401,r=f*(18+(k*7)%43)
          c.fillStyle=k%4===0?'#fff2d2':hit==='survived'?'#51ffd0':'#ff7551'
          c.fillRect(Math.round(x+r*Math.cos(a)),Math.round(y+r*Math.sin(a)+f*f*20),3,3)
        }
      }
    }
  })
  fire()
}

export function travel(canvas,sites,id){
  const start=sites[Math.max(0,id-1)],end=sites[id]
  const c=canvas.getContext('2d')
  function hero(t){
    const x=Math.round(start[0]+(end[0]-start[0])*t+19)
    const y=Math.round(start[1]+(end[1]-start[1])*t-Math.sin(t*Math.PI)*12-6)
    const inks={w:'#fff4c5',s:'#a9aacf',d:'#16112b',b:'#464261',r:'#e74444',a:'#ff8249'}
    const rows=[
      '      rra ','     arrr ','     r    ','    dssssd',
      '   dswwwssd','   dsbssssd','   dbddwwdd',
      '    sbbbbd',' aarrrrrdd   w','rradrarsssd w',
      '  rdrrrbbdsw','   drraaddd','   bbd dbb'
    ]
    rows.forEach((row,j)=>[...row].forEach((code,k)=>{
      if(!inks[code])return
      c.fillStyle=inks[code];c.fillRect(x+k-5,y+j-12,1,1)
    }))
  }
  stopEffect(canvas)
  if(!id||reduced.matches){hero(1);return}
  animate(canvas,600,(_,t)=>hero(t)).then(()=>hero(1))
}
export function finale(canvas,won){
  sound(won?'win':'defeat')
  return animate(canvas,1900,(c,t)=>{
    c.globalAlpha=Math.min(1,(1-t)*3)
    for(let i=0;i<150;i++){
      const x=160+Math.sin(i*2.4)*t*(80+i)
      const y=104+Math.cos(i*2.4)*t*(40+i)+t*t*(won?60:150)
      c.fillStyle=(won?['#ffe07c','#ff9693','#77ffd5','#a79aff']:['#cf4051','#f9905c','#61304b'])[i% (won?4:3)]
      c.fillRect(Math.round(x),Math.round(y),2+i%3,2)
    }
  })
}
