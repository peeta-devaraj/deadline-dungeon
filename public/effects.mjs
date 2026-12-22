let audio
let enabled=false
let volume
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const tunes={
  crack:[116,73,49],parry:[659,988,1318],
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
  active.get(canvas)?.cancel()
  canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height)
}
function animate(canvas,duration,draw){
  const c=canvas.getContext('2d')
  stopEffect(canvas)
  if(reduced.matches)return Promise.resolve(true)
  return new Promise(done=>{
    const start=performance.now()
    let request
    function finish(complete){
      active.delete(canvas)
      done(complete)
    }
    active.set(canvas,{cancel(){
      cancelAnimationFrame(request)
      finish(false)
    }})
    function frame(time){
      const t=Math.max(0,(time-start)/duration)
      c.clearRect(0,0,320,240)
      if(t>=1||reduced.matches)return finish(true)
      c.save()
      draw(c,t)
      c.restore()
      request=requestAnimationFrame(frame)
    }
    request=requestAnimationFrame(frame)
  })
}
function ray(c,x,y,x2,y2,width,color){
  c.fillStyle=color
  const length=Math.max(1,Math.abs(x2-x),Math.abs(y2-y))
  for(let k=0;k<=length;k++)
    c.fillRect(Math.round(x+(x2-x)*k/length),Math.round(y+(y2-y)*k/length),width,width)
}
const clamp=n=>Math.max(0,Math.min(n,1))
const tau=Math.PI*2
const ivory='#fffce0'
function bloom(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color+'e6')
  g.addColorStop(.42,color+'65')
  g.addColorStop(1,color+'00')
  c.fillStyle=g
  c.fillRect(x-r,y-r,2*r,2*r)
}
function tile(c,x,y,w,h,color){
  c.fillStyle=color
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
function flare(c,x,y,r,color){
  bloom(c,x,y,r*1.45,color)
  tile(c,x-r,y-1,r*2,2,ivory)
  tile(c,x-1,y-r*.68,2,r*1.36,ivory)
  tile(c,x-3,y-3,6,6,ivory)
}
function ring(c,x,y,rx,ry,color,steps=32,angle=0){
  const px=i=>x+rx*Math.cos(angle+i*tau/steps)
  const py=i=>y+ry*Math.sin(angle+i*tau/steps)
  for(let j=0;j<steps;j++)ray(c,px(j),py(j),px(j+1),py(j+1),1,color)
}

// Entrances share the fight canvas with attacks. Starting a strike immediately
// cancels the entrance. Neither arrival nor banishment holds the controls.
const lights=['#ff812f','#6defff','#e294ff','#50ffc3','#ffb633']
export function entrance(canvas,id){
  const color=lights[id]
  animate(canvas,id===4?710:585,(c,t)=>{
    const ease=1-(1-t)**3
    const power=Math.sin(t*Math.PI)
    c.globalAlpha=power
    if(id===0){
      // The wing sweep leaves two upward wakes of embers.
      for(const sign of [-1,1])for(let k=0;k<32;k++){
        const x=160+sign*(32+k%8*4+ease*(46+k%5*8))
        const y=121-t*(42+k%7*12)+k%9
        ray(c,x,y,x+sign*2,y-3,1+(k%2),k%3?color:ivory)
      }
    }else if(id===1){
      const radius=16+52*ease
      ring(c,160,67,radius,radius,color,8,-t*.6)
      for(let i=0;i<8;i++){
        const a=i*tau/8-t*.6
        flare(c,160+Math.cos(a)*radius,67+Math.sin(a)*radius,6,color)
      }
    }else if(id===2){
      // Twin forked bolts meet at the storm orb.
      for(const sign of [-1,1]){
        let x=160+sign*108,y=0
        for(let k=1;k<=12;k++){
          const d=k/12
          if(d>ease)break
          const u=160+sign*((1-d)*108+Math.sin(k*5+Math.floor(t*9))*11*Math.sin(d*Math.PI))
          const v=82*d
          ray(c,x-2,y,u-2,v,5,color+'6b')
          ray(c,x,y,u,v,2,ivory)
          x=u;y=v
        }
        flare(c,x,y,8,color)
      }
    }else if(id===3){
      // Steam vents open when the machine lands.
      const f=clamp((t-.34)/.66)
      if(!f)return
      c.globalAlpha=Math.sin(f*Math.PI)*.78
      for(const sign of [-1,1])for(let i=0;i<14;i++){
        const x=160+sign*(59+f*(31+i*3)),y=100-f*(i%4*12+5)
        tile(c,x,y,5+f*8,2+f*5,i%2?'#93e2db':'#e5fff5')
      }
    }else{
      // A pair of gold glints trace the sun dial into the crown jewel.
      for(const sign of [-1,1]){
        const a=1.57-t*Math.PI
        const x=160+sign*64*Math.cos(a),y=70+52*Math.sin(a)
        flare(c,x,y,13,color)
        for(let j=0;j<10;j++){
          const u=a+.065*j
          tile(c,160+sign*64*Math.cos(u),70+52*Math.sin(u),2,2,j%3?color:ivory)
        }
      }
      const f=clamp((t-.28)/.72)
      if(f>0){
        const energy=Math.sin(f*Math.PI)
        const x=160,y=50
        c.globalAlpha=energy
        bloom(c,x,y,45,color)
        for(const sign of [-1,1]){
          const w=100*energy
          ray(c,x,y,x+sign*w,y,1,ivory)
          ray(c,x,y,x+sign*21*energy,y-20*energy,2,color)
        }
        flare(c,x,y,20*energy,color)
      }
    }
  })
}

export function banish(canvas,boss,id){
  boss.classList.add('banished')
  if(reduced.matches)return
  // Release visible pixels from this particular boss as it fades.
  const pixels=boss.getContext('2d').getImageData(0,0,320,120).data
  const flecks=[]
  for(let y=23;y<111;y+=6)for(let x=69;x<=251;x+=7){
    const k=(320*y+x)*4
    if(pixels[k+3]<215 || pixels[k]+pixels[k+1]+pixels[k+2]<240)continue
    flecks.push({x,y,rate:(x*17+y*7)%19})
  }
  animate(canvas,570,(c,t)=>{
    const tint=lights[id]
    const radius=t*(2-t)*82
    c.globalAlpha=Math.sin(Math.PI*t)
    ring(c,160,68,radius,.55*radius,tint)
    for(const {x,y,rate} of flecks){
      const u=160+(x-160)*(1+.4*t)
      const v=y-(12+rate*2)*t*t
      if(v<12)continue
      const size=(2+rate%4)*(1-t)
      tile(c,u,v,size,size,rate%3?tint:ivory)
    }
  })
}

// Motes converge on the boss's mouth, eye, storm orb, furnace or crown.
// The short markers above the affected blocks appear only after selection.
function windup(c,origin,targets,t,color){
  const p=clamp(t/.31)
  c.globalAlpha=clamp((.48-t)*6)
  bloom(c,160,origin,8+29*p,color)
  for(let j=0;j<19;j++){
    const a=j*2.4+p*.9,d=(1-p)*(31+j%5*6)+7
    const x=160+Math.cos(a)*d,y=origin+Math.sin(a)*d*.7
    ray(c,x,y,x-Math.cos(a)*(2+5*p),y-Math.sin(a)*(2+5*p),1,j%3?color:ivory)
  }
  ring(c,160,origin,32-20*p,32-20*p,color,8,p*1.8)
  flare(c,160,origin,3+24*p*p,color)
  for(const {x,top,width} of targets){
    const d=width*(.5-.21*p)
    for(const side of [-1,1]){
      tile(c,x+side*d-4,top-5,9,2,color)
      tile(c,x+side*d-1,top-6,3,4,ivory)
    }
  }
}

function lightning(c,x,y,origin,p,t,color){
  const jitter=Math.floor(t*27)
  let a=160,b=origin
  for(let j=1;j<=12;j++){
    const f=Math.min(j/12,p)
    const u=160+(x-160)*f+Math.sin(j*6.9+jitter)*12*Math.sin(f*Math.PI)
    const v=origin+f*(y-origin)
    ray(c,a-4,b-4,u-4,v-4,9,color+'55')
    ray(c,a-2,b-2,u-2,v-2,5,color)
    ray(c,a-1,b-1,u-1,v-1,3,ivory)
    if(j%3===0 && j<12){
      const side=j%2?1:-1
      ray(c,u,v,u+side*15,v+2,2,color)
      ray(c,u+side*15,v+2,u+side*22,v+9,1,ivory)
    }
    a=u;b=v
    if(f===p)break
  }
  flare(c,a,b,12,color)
}
function comet(c,x,y,origin,p,color){
  const side=x<160?-1:1
  for(let j=20;j>=0;j--){
    const f=Math.max(0,p-j*.025)
    const u=160+(x-160)*f+side*Math.sin(f*Math.PI)*29
    const v=origin+(y-origin)*f-Math.sin(f*Math.PI)*27
    const r=1+(20-j)*.45
    tile(c,u-r,v-r,r*2,r*2,j>13?'#d33240':j>5?color:'#ffcb42')
    if(j%2)tile(c,u+Math.sin(j*5)*12,v-7,2,3,ivory)
    if(!j)flare(c,u,v,11,color)
  }
}
function cleave(c,x,y,p,color){
  for(const side of [-1,1]){
    const a=x-side*39,b=y-51
    const u=a+side*78*p,v=b+76*p
    ray(c,a-4,b-4,u-4,v-4,9,color+'60')
    ray(c,a-2,b-2,u-2,v-2,5,color)
    ray(c,a,b,u,v,2,ivory)
    flare(c,u,v,9,color)
  }
}

// One suspended sword per actual target. Each blade lands at the top edge,
// keeping its block's name readable through the descent.
function judgement(c,x,top,p,royal,color){
  const y=Math.round(top-48*(1-p*p)),h=y-37
  const dark=royal?'#762041':'#143878'
  const gold=royal?'#ffab28':'#39b5fa'
  bloom(c,x,h,26,color)
  const g=c.createLinearGradient(0,18,0,y)
  g.addColorStop(0,color+'00')
  g.addColorStop(1,color+'aa')
  tile(c,x-10,18,20,y-18,g)
  for(const s of [-1,1]){
    tile(c,x+s*12,36,1,y-42,color+'85')
    tile(c,x+s*16,51,1,y-62,ivory+'7a')
  }
  ring(c,x,h,21,6,color)
  tile(c,x-2,h-14,5,15,gold)
  tile(c,x,h-14,1,15,ivory)
  tile(c,x-4,h,9,30,gold)
  tile(c,x-3,h,4,30,ivory)
  tile(c,x+1,h,2,30,color)
  for(let k=0;k<8;k++){
    const w=4-Math.floor(k/2)
    tile(c,x-w,y-7+k,2*w+1,1,k<5?ivory:gold)
  }
  for(const s of [-1,1]){
    ray(c,x,h,x+11*s,h-3,4,dark)
    ray(c,x-1,h-1,x-1+12*s,h-4,3,gold)
    ray(c,x,h-1,x+12*s,h-4,1,ivory)
    ray(c,x+12*s,h-4,x+16*s,h-9,2,gold)
  }
  for(let k=-6;k<=6;k++){
    const w=6-Math.abs(k)
    tile(c,x-w,h+k,2*w+1,1,w<2?ivory:royal?'#fb2f40':'#105afe')
  }
  tile(c,x-1,h-2,3,3,ivory)
  flare(c,x,h-14,5,gold)
  bloom(c,x,y,10+10*p,color)
}

function defend(c,{x,top,width},p){
  const w=width*.54
  c.globalAlpha=clamp((1-p)*1.8)
  const mint='#64ffd7'
  bloom(c,x,top,31,mint)
  ring(c,x,top-2,w+16*p,4+7*p,mint)
  for(const side of [-1,1]){
    for(const [s,col] of [[4,'#1ddaa6'],[2,ivory]]){
      ray(c,x-1,top-9,x+side*w-1,top+2,s,col)
      ray(c,x+side*w-1,top+2,x+side*(w-4)-1,top+28,s,col)
    }
  }
  // A small shield stamps the point of contact.
  const y=top-9-Math.round(10*p)
  for(let i=0;i<19;i++){
    const half=Math.min(9,Math.round((19-i)*.82))
    tile(c,x-half,y+i,half*2+1,1,ivory)
    if(i>1&&half>2)tile(c,x-half+2,y+i,half*2-3,1,'#087266')
  }
  ray(c,x-5,y+7,x-2,y+10,2,mint)
  ray(c,x-2,y+10,x+4,y+4,2,mint)
  for(let j=0;j<14;j++){
    const angle=(j/13+.015)*Math.PI
    const d=9+38*p+(j%4)*4
    tile(c,x+d*Math.cos(angle),top-d*Math.sin(angle),2,3,j%3?mint:ivory)
  }
}

function shatter(c,{x,top,width,height,i},p){
  const w=width*.5,y=top+height*.46
  c.globalAlpha=clamp((1-p)*2)
  if(p<.32){
    bloom(c,x,y,33,'#ff4629')
    for(let j=0;j<6;j++){
      const a=j*tau/6+.3
      const u=x+Math.cos(a)*w*.5,v=y+Math.sin(a)*height*.28
      ray(c,x,y,u,v,2,'#ffda77')
      ray(c,u,v,x+Math.cos(a+.24)*w,y+Math.sin(a+.24)*height*.5,1,ivory)
    }
  }
  // Faceted masonry follows separate ballistic paths, then settles in dust.
  const floor=top+height+5
  for(let j=0;j<24;j++){
    const k=(j*13+i*7)%29,dir=j%2?1:-1
    const u=x+dir*((k%6)*w/7+p*(9+k))
    const v=top+(j%4)*height*.21-(29+2*k)*p+123*p*p
    const size=2+(k%5)
    if(v>floor){
      tile(c,u-size,floor+(k%5),size*2,2,'#e19369')
      continue
    }
    tile(c,u-size,v-size,2*size,size*2,'#220f2d')
    tile(c,u-size+1,v-size,2*size-2,size+1,j%2?'#96547b':'#d65138')
    tile(c,u-size+1,v-size,2*size-2,1+(j%2),'#ffb946')
  }
  for(let k=0;k<26;k++){
    const a=k*2.4,d=p*(33+k%7*6)
    const u=x+d*Math.cos(a),v=top+d*Math.sin(a)+p*p*28
    if(v<floor)ray(c,u,v,u+3*Math.cos(a),v+3*Math.sin(a),2,k%3?'#ff8e3a':ivory)
  }
  if(p>.45){
    c.globalAlpha=clamp(1-p)*.88
    for(let j=-4;j<=4;j++){
      const y=floor-(1+j%3)*(p-.45)*10
      tile(c,x+j*w*p*.39-8,y-4,16,7,'#ffc6ac')
    }
  }
}

const hues={core:'#ffca35',oldest:'#df67ff',newest:'#ff682b',all:'#5eeaff'}
export async function attack(canvas,room,blocks){
  const rect=canvas.getBoundingClientRect()
  const targets=room.hits.flatMap((hit,i)=>{
    if(hit==='untouched')return []
    const b=blocks.children[i].getBoundingClientRect()
    return [{i,hit,x:Math.round((b.x+b.width/2-rect.x)*320/rect.width),
      top:Math.round((b.y-rect.y)*240/rect.height),
      width:b.width*320/rect.width,height:b.height*240/rect.height}]
  })
  const view=canvas.closest('#view')
  const {pattern,id}=room
  const royal=id===4
  const color=royal?'#ffbd39':id===1&&pattern==='core'?'#65f5ff':hues[pattern]
  const origin=[88,56,82,82,47][id]
  let fired=false
  function fire(){
    if(fired)return
    fired=true
    for(const {i,hit} of targets)blocks.children[i].classList.add(hit)
    if(!reduced.matches){
      view.classList.add('contact')
      sound(targets.some(t=>t.hit==='collapsed')?'crack':'parry')
    }
  }
  sound(pattern)
  if(!reduced.matches)view.classList.add('casting')
  await animate(canvas,1330,(c,t)=>{
    const cast=.255,contact=.465
    if(t>=contact)fire()
    if(t<.48)windup(c,origin,targets,t,color)
    const p=clamp((t-cast)/(contact-cast))
    const f=clamp((t-contact)/(1-contact))
    if(t>cast && f<.36){
      c.globalAlpha=clamp((.36-f)*4)
      for(const {x,top} of targets){
        if(pattern==='core')lightning(c,x,top,origin,p,t,color)
        if(pattern==='newest')comet(c,x,top,origin,p,color)
        if(pattern==='oldest')cleave(c,x,top,p,color)
        if(pattern==='all')judgement(c,x,top,p,royal,color)
      }
    }
    if(fired){
      for(const target of targets){
        const {x,top,hit}=target
        c.globalAlpha=clamp(1-f*3.4)
        if(f<.3)flare(c,x,top,24+40*f,color)
        if(hit==='survived')defend(c,target,f)
        else shatter(c,target,f)
      }
    }
  })
  fire()
  view.classList.remove('casting','contact')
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
  animate(canvas,600,(_,t)=>hero(t)).then(complete=>{if(complete)hero(1)})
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
