// Pixel-native illustration primitives. Filled polygons step along whole rows.
export const sites=[[62,194],[191,165],[78,107],[251,93],[160,46]]
export const palettes=['#ffad56','#7feaff','#c59bff','#61f3c2','#ffdf82']
export const bosses=['The Cinder Wyrm','The Indexer','The Rift Twins','The Gatekeeper','The Release King']
function brushes(canvas,seed=56){
  const c=canvas.getContext('2d')
  if(canvas.width!==320 || canvas.height!==240){
    canvas.width=320
    canvas.height=240
  }else c.clearRect(0,0,320,240)
  c.imageSmoothingEnabled=false
  function r(n){seed=Math.imul(seed,1664525)+1013904223>>>0;return Math.floor(seed*n/4294967296)}
  function box(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  function dot(x,y,s,color){box(x,y,s,s,color)}
  function circle(x,y,a,color,b=a){
    for(let k=-b;k<=b;k++){
      const span=Math.round(a*Math.sqrt(1-k*k/(b*b)))
      box(x-span,y+k,2*span+1,1,color)
    }
  }
  function glow(x,y,size,color){
    const g=c.createRadialGradient(x,y,0,x,y,size)
    g.addColorStop(0,color)
    g.addColorStop(1,color.slice(0,7)+'00')
    box(x-size,y-size,2*size,2*size,g)
  }
  function strip(y,end,...colors){
    const g=c.createLinearGradient(0,y,0,end)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    box(0,y,320,end-y,g)
  }
  function poly(color,...coords){
    const ys=coords.filter((_,i)=>i%2)
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const cuts=[]
      for(let i=0;i<coords.length;i+=2){
        const j=(i+2)%coords.length
        const a=coords[i+1],b=coords[j+1]
        if((a<=y && b>y)||(a>y && b<=y))
          cuts.push(Math.round(coords[i]+(coords[j]-coords[i])*(y-a)/(b-a)))
      }
      cuts.sort((a,b)=>a-b)
      for(let k=0;k<cuts.length;k+=2)box(cuts[k],y,Math.max(1,cuts[k+1]-cuts[k]),1,color)
    }
  }
  function line(x,y,X,Y,size,color){
    const d=Math.max(1,Math.abs(x-X),Math.abs(y-Y))
    for(let k=0;k<=d;k++)dot(x+(X-x)*k/d,y+(Y-y)*k/d,size,color)
  }
  function stars(n,top,bottom){
    for(let i=0;i<n;i++){
      const x=r(320),y=top+r(bottom-top)
      dot(x,y,1,['#fff4d0','#ffb8dd','#bbb6ed','#a4aeff66'][r(4)])
      if(i%22===0){
        box(x-1,y,3,1,'#ffedbf');box(x,y-2,1,5,'#ffedbf');glow(x,y,6,'#ffba6377')
      }
    }
  }
  function both(draw){
    c.save();c.translate(160,0);draw()
    c.scale(-1,1);draw();c.restore()
  }
  function crystal(x,y,h,w,col,light){
    poly('#0e1432',x-w-2,y,x-w-2,y-h+9,x,y-h-3,x+w+2,y-h+9,x+w+2,y)
    poly(col,x-w,y,x-w,y-h+10,x,y-h,x+w,y-h+8,x+w,y)
    poly(light,x-w,y-h+10,x,y-h,x+w,y-h+8,x+1,y-h+14,x-1,y)
    line(x-w,y-h+10,x,y-h,1,'#fff5dd')
    line(x-w,y-h+10,x-w,y-1,1,light)
  }
  function chain(x,y,length,col){
    for(let j=y;j<y+length;j+=9){
      box(x-2,j,5,7,col);box(x-1,j+1,3,5,'#161329')
      box(x,j+4,1,7,col)
    }
  }
  function flame(x,y,h,color='#ff5a25',bright='#ffcf48'){
    glow(x,y-h*.5,h*2,color+'a8')
    poly(color,x-5,y,x-8,y-h+5,x-3,y-h*.6,x+1,y-h-4,x+4,y-h*.5,x+7,y-h*.8,x+6,y)
    poly(bright,x-3,y,x-4,y-h*.55,x-1,y-h*.45,x+1,y-h*.8,x+4,y)
    box(x-1,y-5,3,5,'#fff6bb')
  }
  return {c,r,box,dot,circle,glow,strip,poly,line,stars,both,crystal,chain,flame}
}

export function atlas(canvas,history=[]){
  const {r,box,dot,circle,glow,strip,poly,line,stars,crystal}=brushes(canvas,813)
  strip(0,240,'#0e0d26','#372866','#764070','#d55f52','#461d46')
  glow(161,30,106,'#ffb47577')
  circle(161,35,32,'#f8b899')
  circle(161,34,31,'#ffe4a6')
  stars(190,0,170)
  for(let i=0;i<78;i++){
    const x=r(320),y=8+r(225)
    box(x,y,5+r(46),1+r(2),y>143?'#f9a49944':'#b88fcb44')
  }
  for(const [y,col] of [[140,'#483060'],[176,'#352347'],[212,'#221934']]){
    for(let i=0;i<15;i++){
      const x=r(340),top=y-12-r(65)
      poly(col,x-41,y+4,x-15,top+35,x,top,x+24,top+42,x+51,y+4)
      poly('#e588a21c',x,top,x+24,top+42,x+47,y+4,x+10,top+28)
    }
    strip(y,y+35,col,col+'00')
  }
  // Bridges, lit at every fourth sleeper.
  for(let j=1;j<sites.length;j++){
    const [x,y]=sites[j-1],[X,Y]=sites[j]
    const passed=history[j-1]
    for(let i=0;i<=36;i++){
      const t=i/36,a=x+(X-x)*t,b=y+(Y-y)*t+Math.sin(t*Math.PI)*10
      box(a-3,b-3,8,9,'#19182f')
      box(a-3,b-3,7,6,'#7b5573')
      box(a-3,b-4,7,1,'#ebb676')
      if(passed){
        box(a-2,b-2,5,3,passed.met?'#51daae':'#f66357')
        if(i%3===0)dot(a,b-2,2,'#ffffb5')
      }else if(i%3===0)dot(a,b-2,2,'#ffde7d')
    }
  }
  function tower(x,y,w,h,accent,flag=false){
    box(x-w,y-h,w*2+1,h,'#16112c')
    box(x+2,y-h,w-2,h,'#40305a')
    box(x+w,y-h,1,h,accent)
    box(x-w-2,y-h,w*2+5,3,'#110f25')
    poly('#211332',x-w-2,y-h,x,y-h-w*2-4,x+w+3,y-h)
    poly('#724165',x,y-h-w*2-4,x+w+2,y-h,x,y-h)
    line(x,y-h-w*2-4,x+w+2,y-h,1,accent)
    for(let j=4;j<h;j+=8)box(x-2,y-h+j,2,4,accent)
    if(flag){
      box(x,y-h-w*2-13,1,12,'#120d25')
      box(x+1,y-h-w*2-13,10,5,'#ff4054')
      box(x+10,y-h-w*2-12,6,4,'#d12d48')
    }
  }
  for(const i of [4,2,3,1,0]){
    const [x,y]=sites[i],light=palettes[i]
    glow(x,y-18,55,light+'53')
    const stone=['#633448','#294277','#493471','#26515b','#784263'][i]
    for(let offset=-46;offset<=46;offset+=3){
      const depth=Math.floor((47-Math.abs(offset))*.6)+r(12)
      const top=y-4+Math.floor(Math.abs(offset)*.1)
      box(x+offset,top,3,depth,'#140f29')
      box(x+offset,top,2,depth*.72,stone)
      box(x+offset,top,3,4,light)
      if(r(5)===0)box(x+offset,top+4,1,depth*.6,light+'99')
    }
    circle(x,y-5,46,stone,10)
    circle(x,y-7,41,'#20182f',7)
    for(let k=0;k<32;k++)box(x-36+r(66),y-11+r(8),2+r(6),1,light+'55')
    if(i===0 || i===4){
      tower(x-23,y-7,6,18,light);tower(x+23,y-7,6,i===4?16:21,light)
      tower(x,y-9,9,i===0?27:12,light,i===0)
      box(x-21,y-21,43,15,'#332342')
      for(let b=-19;b<21;b+=7){box(x+b,y-24,4,4,'#251a37');box(x+b,y-18,2,5,light)}
      if(i===0)for(let j=0;j<9;j++)glow(x-37+r(74),y+r(12),9,'#ff571888')
      if(i===4)for(let j=-1;j<=1;j++)dot(x+j*8-2,y-38+Math.abs(j)*4,4,'#fff1aa')
    }
    if(i===1){
      for(const d of [-30,-21,-11,16,29])crystal(x+d,y-9,18+r(20),5,'#327ab1','#75f5ff')
      box(x-14,y-31,28,23,'#162948')
      for(let k=-13;k<=13;k+=6)box(x+k,y-32,3,22,'#549ab7')
      poly('#85fafa',x-19,y-31,x,y-43,x+20,y-31)
      box(x-20,y-32,41,2,'#d6ffff')
    }
    if(i===2){
      tower(x,y-8,9,32,light,true)
      for(const d of [-1,1]){
        tower(x+d*18,y-8,5,16,light)
        line(x+d*9,y-45,x+d*28,y-38,2,'#fff4ff')
        line(x+d*28,y-38,x+d*21,y-35,2,light)
        line(x+d*21,y-35,x+d*36,y-25,2,light)
      }
    }
    if(i===3){
      for(const d of [-22,-10,14,22]){
        const h=24+r(17)
        box(x+d,y-h,7,h-8,'#112534');box(x+d,y-h,2,h-8,'#396c74')
        box(x+d-1,y-h,9,3,light)
        for(let j=0;j<5;j++)circle(x+d+3+r(6),y-h-4-r(13),2+r(5),'#73e7ba42')
      }
      box(x-30,y-23,59,15,'#164248')
      for(let k=-25;k<29;k+=6)box(x+k,y-20,3,6,light)
    }
    circle(x,y-9,7,'#100d29')
    box(x-7,y-9,15,5,'#100d29')
    glow(x,y-10,14,light+'aa')
  }
  strip(215,240,'#100d2000','#0e0d20')
  for(const edge of [0,320]){
    for(let j=0;j<30;j++){
      const x=edge+(edge?-1:1)*r(40),y=240-r(45)
      poly('#100d21',x-9,240,x,y-25,x+11,240)
    }
  }
}

const dusk='#141126'
function keep(b){
  const {r,strip,box,circle,glow,poly,chain,flame,both}=b
  strip(0,240,'#1e1029','#6d253d','#f95429','#230f27')
  circle(158,85,80,'#ff834335')
  glow(160,132,125,'#ff772499')
  for(let i=0;i<27;i++){
    const x=r(320),y=65+r(92)
    poly('#542036',x-18,163,x,y,x+12,163)
    poly('#35152f',x,y,x+3,163,x-17,163)
  }
  strip(145,184,'#822440','#fe5223','#ffe176')
  for(let j=0;j<180;j++)box(r(320),147+r(33),r(15)+2,1,['#ffb83f','#c92b25','#fee07d'][r(3)])
  both(()=>{
    chain(74,-4,57,'#401c30')
    box(71,49,10,5,'#28162b')
    for(let y=0;y<151;y+=10){
      box(114,y,47,10,dusk)
      for(let j=0;j<3;j++){
        const x=111+j*18+(y%20===0?0:6)
        box(x,y,17,9,['#3b1c32','#57263b','#45243d'][r(3)])
        box(x,y,1,9,'#9f3d36')
      }
    }
    for(let i=0;i<7;i++){
      box(111-i*11,64-i*10,19,15,'#471c30')
      box(111-i*11,77-i*10,19,2,'#af4734')
    }
    box(130,0,17,80,'#99233d');box(133,0,2,78,'#ff8043')
    poly('#99233d',130,80,147,80,138,95)
    poly('#ffaa53',134,51,138,38,143,51,138,64)
    box(94,135,38,48,dusk)
    for(let i=0;i<4;i++)box(96,137+i*11,32,9,'#4d2334')
    box(90,132,46,6,'#24152d');box(90,132,46,2,'#fe7741')
    flame(113,132,24)
  })
  for(let j=0;j<130;j++)box(r(320),r(169),1,1+r(2),'#ffc767')
}

function archive(b){
  const {r,strip,box,poly,glow,crystal,both,circle}=b
  strip(0,240,'#111333','#16588b','#1db5b1','#14213d')
  for(let k=0;k<11;k++){
    const x=r(320)
    poly('#91f8ff12',x,0,x+12,0,x+87,172,x+54,172)
  }
  circle(160,70,64,'#0b244f')
  circle(160,70,62,'#82f9ee55')
  circle(160,70,58,'#102348')
  for(let k=0;k<24;k++)box(159+60*Math.cos(k*.262),69+60*Math.sin(k*.262),3,3,'#8ae6ff')
  both(()=>{
    for(const x of [83,149]){
      box(x,0,13,176,'#172449');box(x+2,0,3,173,'#5ea5b5')
      box(x+7,0,4,173,'#354b7d')
    }
    for(let y=0;y<=133;y+=24){
      box(96,y,53,21,'#101931')
      for(let x=97;x<145;x+=5){
        const h=9+r(10)
        box(x,y+21-h,4,h,['#306676','#594982','#24517c','#934765'][r(4)])
        box(x,y+24-h,4,1,'#87a3b8')
      }
      box(95,y+21,57,3,'#416e88')
    }
    for(const x of [52,70,104,139,151]){
      const h=20+r(50)
      crystal(x,181,h,9,'#1b6999','#71f8fb')
      glow(x,181-h,23,'#6cfff3a1')
    }
    for(let j=0;j<30;j++){
      const y=r(129)
      box(18+r(110),y,1,1,'#baffff')
    }
  })
}

function spire(b){
  const {r,strip,box,circle,line,glow,both,poly,stars}=b
  strip(0,240,'#160e31','#6b37a2','#f585bb','#392a63')
  stars(96,0,100)
  circle(222,55,31,'#ffbedf');glow(222,55,55,'#ffcbff44')
  for(let j=0;j<130;j++){
    const x=r(320),y=73+r(102)
    circle(x,y,6+r(32),['#412059','#603082','#4e2c72'][r(3)],6+r(10))
    box(x,y-9,r(29),1,'#e98ad288')
  }
  both(()=>{
    line(123,0,93,54,2,'#ffdbff')
    line(93,54,113,47,2,'#fff1fe')
    line(113,47,75,116,2,'#efbaff')
    for(const x of [68,111,146]){
      const y=x===146?47:x===68?112:86
      box(x-8,y,16,186-y,'#201637')
      box(x-6,y,3,186-y,'#734787')
      poly('#241740',x-12,y,x,y-38,x+13,y)
      poly('#6c3e8f',x-12,y,x,y-38,x,y)
      box(x-5,y+4,2,9,'#ff98e6');box(x+2,y+4,2,9,'#ff98e6')
      glow(x,y-39,15,'#ef91ffbb')
    }
  })
  for(let i=0;i<145;i++){
    const x=r(320),y=r(173)
    line(x,y,x-2,y+5,1,'#e0c1ff44')
  }
}

function foundry(b){
  const {r,box,dot,circle,glow,strip,both,chain,line}=b
  strip(0,240,'#081927','#16515d','#3a9680','#17142a')
  for(let x=0;x<320;x+=17){
    box(x,0,12,182,'#0d2937')
    box(x+1,0,3,182,'#38636c')
    for(let y=0;y<168;y+=33)box(x-1,y,15,6,'#183d46')
  }
  both(()=>{
    chain(92,0,77,'#638783')
    for(const [x,y,size] of [[128,59,39],[85,117,26]]){
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6
        dot(x+Math.cos(a)*size-6,y+Math.sin(a)*size-6,13,'#1c162b')
      }
      circle(x,y,size,'#151528');circle(x,y,size-5,'#53516b');circle(x,y,size-9,'#162e3a')
      circle(x,y,10,'#897482');circle(x,y,6,'#1b192e')
      for(let i=0;i<8;i++)line(x,y,x+Math.cos(i*.785)*size,y+Math.sin(i*.785)*size,3,'#61566a')
    }
    box(116,111,29,65,'#151224');box(121,113,19,63,'#209980')
    box(123,115,4,61,'#6fffd2')
    for(let k=0;k<12;k++)dot(128+r(9),118+r(48),2,'#92ffdd')
    for(const y of [108,151])box(112,y,37,9,'#211a32')
    box(107,0,37,16,'#231c32')
    for(let k=0;k<4;k++)line(108+8*k,12,114+8*k,4,4,'#ffac4e')
  })
  strip(164,181,'#fb7225','#ffda62')
  glow(160,157,90,'#ff792148')
}

function throne(b){
  const {r,strip,box,circle,glow,poly,both,stars,line}=b
  // A distant city behind the dais. Receding spires fade into the sunset.
  strip(0,240,'#18102f','#78284f','#ed6c37','#ffd878','#361736')
  glow(160,105,131,'#ffb139ab')
  stars(78,0,125)
  for(let layer=0;layer<2;layer++){
    for(let x=2;x<320;x+=7+r(10)){
      const y=74+layer*29+r(43),w=3+r(6)
      const col=layer?'#57203d':'#ac3c46'
      box(x-w,y,w*2,180-y,col)
      poly(col,x-w-2,y,x,y-19-r(19),x+w+2,y)
      box(x-1,y-32,1,20,col)
      for(let j=y+3;j<156;j+=8)box(x-1,j,2,4,'#ffba5a')
    }
  }
  strip(96,174,'#ff833700','#ffb340')
  // A sundial encircles the king. Each inset is faceted into gold and garnet.
  const dial=(a,r)=>[160+Math.cos(a)*r,70+Math.sin(a)*r]
  for(let j=0;j<32;j++){
    const a=Math.PI*j/16
    poly('#ffdc83',...dial(a-.075,65),...dial(a,j%4?72:84),...dial(a+.075,65))
  }
  for(const [radius,col] of [[68,'#4c1635'],[66,'#ffbb57'],[64,'#fff2bb'],[63,'#702541'],[56,'#ffde80'],[54,'#300f31']])
    circle(160,70,radius,col)
  for(let j=0;j<32;j++){
    const a=Math.PI*j/16
    poly(j%4?'#de7b38':'#ff4954',...dial(a-.08,60),...dial(a,56),...dial(a+.08,60),...dial(a,64))
    line(...dial(a-.08,60),...dial(a,56),1,'#ffe695')
  }
  glow(160,70,74,'#ffbc4850')
  both(()=>{
    // Gold-trimmed banners behind fluted stone columns.
    poly('#460d32',76,0,141,0,139,96,105,124,82,85)
    poly('#931338',79,0,131,0,131,87,104,117,84,82)
    poly('#d62c3c',80,0,98,0,91,41,93,83)
    poly('#6b0d35',100,0,118,0,106,47,106,105,97,69)
    line(80,0,85,82,2,'#e18b3f')
    line(85,82,104,116,2,'#ffbb50')
    for(let k=0;k<3;k++){
      const y=49+k*12
      poly('#ffc760',91,y,96,y-8,101,y,96,y+8)
      poly('#a43739',94,y,96,y-4,98,y,96,y+4)
    }
    for(const x of [111,147]){
      box(x-4,0,23,180,'#240e2e')
      box(x-3,0,4,178,'#853144')
      box(x-3,0,1,178,'#fd9951')
      for(let k=0;k<3;k++)box(x+2+k*5,0,3,180,'#41163b')
      for(const y of [18,23,112,115,136]){
        box(x-8,y,29,9,'#310f29')
        box(x-8,y,29,4,'#8d3341')
        box(x-8,y,21,1,'#fcac52')
        box(x-8,y,6,2,'#ffdd81')
      }
      poly('#d87537',x-5,69,x+5,49,x+15,69,x+5,89)
      poly('#511936',x-3,69,x+5,53,x+13,69,x+5,85)
      poly('#ff9b30',x+2,69,x+5,61,x+8,69,x+5,77)
      glow(x+5,69,18,'#ff622569')
    }
  })
  for(let k=0;k<7;k++){
    const w=63+k*11,y=127+k*8
    box(160-w,y,2*w,8,'#481736')
    box(160-w,y,2*w,2,'#f68a48')
    box(130-k*5,y,60+k*10,8,'#9c1331')
    box(130-k*5,y,60+k*10,2,'#f54432')
    for(const dir of [-1,1])box(159+dir*(28+k*5),y,3,8,'#ffab42')
  }
}

// Independent planes keep camera movement away from the interactive blocks.
function lighting(canvas,id){
  const {c,box,r,glow,poly,both}=brushes(canvas,216+id)
  const tint=palettes[id]
  const shade=c.createRadialGradient(160,87,56,160,88,182)
  shade.addColorStop(0,'#10081c00')
  shade.addColorStop(1,'#10081cbb')
  box(0,0,320,182,shade)
  both(()=>{
    const light=c.createLinearGradient(0,0,0,168)
    light.addColorStop(0,tint+'63')
    light.addColorStop(.48,tint+'29')
    light.addColorStop(1,tint+'00')
    const x=[84,103,135,87,69][id]
    poly(light,x,0,x+11,0,107,174,17,174)
    poly(light,x+18,0,x+21,0,133,174,108,174)
    glow(x,0,55,tint+'52')
    glow(104,155,66,tint+'41')
  })
  for(let j=0;j<32;j++){
    const x=r(320),y=26+r(133)
    box(x,y,1,1,'#ffffdf')
    glow(x,y,4,tint+'77')
  }
}

function foregroundArt(canvas,id,frame){
  const b=brushes(canvas,75+id)
  const {r,box,poly,strip,line,glow,both,flame,crystal,chain}=b
  const light=palettes[id],ink='#100c1f'
  // The shared vanishing point lies behind the boss, above the play surface.
  strip(170,212,ink,['#672e36','#24456a','#443363','#25424b','#692335'][id],ink)
  for(let i=-8;i<=8;i++)line(160+i*19,170,160+i*36,206,1,ink)
  for(const y of [172,177,185,198]){
    box(0,y,320,1,ink)
    box(0,y+1,320,1,light+'48')
  }
  for(let i=0;i<104;i++)box(r(320),173+r(26),2+r(6),1,light+'28')
  if(id===4){
    poly('#700d2e',125,170,195,170,226,207,94,207)
    both(()=>{
      line(35,170,66,207,2,'#ffae43')
      line(30,170,61,207,1,'#dda03c')
    })
  }
  box(0,199,320,3,'#160e21')
  box(0,199,320,1,light+'90')
  strip(201,240,'#21162f','#0d0a1c','#0b0919')
  both(()=>{
    // Near silhouettes deliberately stay clear of the playable slots.
    glow(112,180,35,light+'40')
    if(id===0){
      chain(144,-8,87,ink)
      for(let i=0;i<5;i++){
        const x=111+i*12,h=35+r(32)
        poly(ink,x-18,205,x,205-h,x+15,205)
        line(x-17,202,x,206-h,1,'#d54a27')
      }
      glow(137,151,36,'#ff571685')
    }else if(id===1){
      for(const [x,h] of [[148,102],[134,61],[119,26]])
        crystal(x,205,h,11,'#1c1942','#3276a4')
      glow(141,137,33,'#2be9ff55')
      chain(131,-3,36,'#10102d')
    }else if(id===2){
      for(let i=0;i<3;i++){
        const x=116+17*i,y=172-i*15
        poly(ink,x-17,205,x,y-23,x+9,y,x+19,205)
        line(x-12,y+15,x,y-23,1,light)
        box(x-1,y,2,9,'#dd73ff')
      }
      glow(139,145,37,'#e269ff55')
    }else if(id===3){
      chain(108,-6,72,ink)
      for(const x of [134,152]){
        box(x,108,12,94,ink)
        box(x+1,108,2,90,'#2e5b64')
        for(let y=107;y<199;y+=28){
          box(x-3,y,19,8,ink);box(x-2,y,16,1,light)
        }
      }
      glow(139,168,30,'#1ce6b755')
    }else{
      box(125,136,16,63,'#1f1026')
      box(126,138,3,56,'#c85d34')
      for(const y of [135,141,179,185,193]){
        box(120,y,26,6,'#2c102a')
        box(120,y,26,2,'#bc5a2e')
        box(120,y,10,1,'#ffde93')
      }
      poly(ink,113,119,153,119,141,136,125,136)
      box(113,121,39,3,'#ee8639')
      box(115,126,35,1,'#ffbf54')
      const flicker=Math.sin(frame*.94)+.5*Math.cos(frame*1.75)
      flame(133+Math.round(flicker),119,26+Math.round(flicker*2))
      glow(132,109,45+flicker*4,'#ff881765')
      for(let j=0;j<6;j++){
        const t=(frame*2+11*j)%53
        box(133+Math.sin(j*1.67+frame*.4)*8,111-t,1,2,'#ffdf83')
      }
    }
    poly(ink,103,0,164,0,164,72,153,48,145,21,131,11)
    poly(ink,160,128,160,212,94,212,136,195,149,182)
    if(id===4){
      line(96,0,145,18,2,'#af4228')
      line(145,18,158,61,2,'#ff9435')
    }
  })
  strip(198,220,'#0b091900','#0b0919')
}

export function landscape(canvas,id,light,foreground){
  const b=brushes(canvas,570+id)
  ;[keep,archive,spire,foundry,throne][id](b)
  b.box(0,180,320,60,'#0b0919')
  lighting(light,id)
  if(id!==4)foregroundArt(foreground,id,0)
  else return frame=>foregroundArt(foreground,id,frame)
}

function wyrm({both,poly,box,line,glow},frame){
  const lift=Math.round(8*Math.sin(frame*.21))
  glow(160,68,74,'#ff673688')
  both(()=>{
    // Folded bat wings, horn flanges and glowing scales.
    poly('#210f26',9,60,53,29+lift,78,34+lift,90,79+2*lift,72,68+lift,57,87+lift,45,77,26,91)
    poly('#b22e35',14,63,53,34+lift,75,37+lift,85,72+2*lift,71,62+lift,56,80+lift,46,71,25,85)
    poly('#ff6732',15,60,52,32+lift,74,36+lift,82,54+lift,68,42+lift,55,39+lift,61,66+lift,49,43+lift,32,75,36,51)
    line(53,33+lift,75,36+lift,2,'#ffcc68')
    poly('#2b1023',9,55,24,38,36,38,50,20,49,44,34,58)
    poly('#ffc86a',18,52,27,41,38,41,48,26,45,42,34,52)
    poly('#25122b',0,29,9,37,23,30,20,45,34,50,30,68,45,59,37,80,26,79,18,96,0,109)
    poly('#b52e3a',0,33,8,42,19,36,16,48,31,51,24,72,40,65,33,76,22,76,12,96,0,96)
    poly('#f46732',0,34,8,46,17,40,11,54,26,54,11,64,0,63)
    poly('#321123',4,65,27,56,23,70,7,75)
    poly('#ffd441',6,67,24,60,20,68,8,72)
    box(13,64,4,4,'#fff8c4')
    box(0,78,18,18,'#341329')
    box(0,83,16,9,'#f84625');box(0,87,11,5,'#ffb944')
    poly('#ffdf90',13,81,19,80,15,92)
    poly('#d54033',0,65,9,70,14,81,0,81)
    box(5,75,4,3,'#47182b')
    poly('#f47737',0,95,13,94,6,101,0,103)
    glow(114,118,26+lift,'#ffbd3b70')
    for(let j=0;j<6;j++){
      const h=(j*13+frame*3)%54
      box(112+Math.sin(j*3+frame*.5)*7,126-h,1,3,'#ffef9c')
    }
  })
}

function oracle({both,poly,box,dot,circle,line,glow},frame){
  glow(160,68,61,'#40caff88')
  both(()=>{
    for(const [x,start] of [[55,42],[78,61],[65,91]]){
      const y=start+Math.round(5*Math.sin(frame*.18+x))
      poly('#18366c',x-7,y,x,y-14,x+7,y,x,y+14)
      poly('#69ffff',x-5,y,x,y-11,x+4,y,x,y+10)
      poly('#0879aa',x,y-8,x+5,y,x,y+10)
      dot(x-2,y-2,3,'#eeffff')
    }
    poly('#071738',0,78,40,66,49,96,0,109)
    poly('#4379ab',0,82,37,69,45,94,0,105)
    poly('#b4ebdd',0,83,33,68,41,91,0,103)
    for(let j=0;j<4;j++)line(5,86+j*4,33,75+j*4,1,'#638aaa')
    poly('#0d1938',0,19,19,42,40,55,24,74,0,85)
    poly('#117cbd',0,24,17,45,35,55,20,71,0,80)
    poly('#86ffff',0,25,0,49,27,53,15,45)
    poly('#e0fcf9',0,44,17,47,30,55,17,65,0,70)
  })
  circle(160,56,14,'#0e3249')
  circle(160,56,11,'#07a6d6')
  const eye=160+Math.round(4*Math.sin(frame*.16))
  circle(eye,56,6,'#081835',10)
  dot(eye+3,48,5,'#ffffff')
  for(let i=0;i<4;i++){
    const a=frame*.045+i*Math.PI/2
    const x=160+Math.cos(a)*60,y=70+Math.sin(a)*60
    glow(x,y,10,'#86ffff99')
    box(x-3,y,7,1,'#dcfff6')
    box(x,y-3,1,7,'#dcfff6')
  }
  box(158,80,4,22,'#226099')
  box(156,91,8,5,'#ffc85c')
}

function twins({both,poly,box,line,glow,circle},frame){
  for(let j=0;j<54;j++){
    const x=(j*61+320-frame*3%320)%320,y=(frame*7+j*13)%161
    line(x,y,x-3,y+7,1,'#f1d1ff72')
  }
  glow(160,75,55,'#e596ff99')
  both(()=>{
    // Mirrored storm serpents share a charged core.
    poly('#1e1239',0,82,43,79,54,65,26,71,2,52,24,40,45,42,69,23,64,47,85,37,74,63,82,60,66,90,41,102,0,93)
    poly('#7e45a5',0,85,48,80,59,61,27,68,8,53,24,44,45,46,64,31,56,55,78,44,65,67,77,64,62,87,39,97,0,90)
    poly('#c58df6',0,84,46,83,62,73,55,86,38,92,0,89)
    poly('#55337b',9,50,29,31,49,29,38,44,55,44,36,61,21,61)
    poly('#f1a6ff',10,51,29,34,44,32,28,45,48,45,35,53,16,54)
    poly('#260f38',15,51,40,44,32,57,20,57)
    poly('#ff57a0',18,51,36,47,29,54,20,54)
    box(22,50,5,3,'#fff1cd')
    poly('#ffdfbb',19,61,26,63,25,72)
    const offset=Math.round(Math.sin(frame*2)*4)
    line(13,58,8+offset,69,2,'#fff5fc')
    line(8+offset,69,18+offset,67,2,'#edc1ff')
    line(18+offset,67,3,80,2,'#fff6ff')
  })
  circle(160,82,13,'#36164e')
  circle(160,82,10,'#ba68eb')
  poly('#fff6b9',161,74,154,84,160,83,158,91,166,79,160,80)
  glow(160,82,20+Math.cos(frame*.34)*9,'#ffe1fba1')
}

function warden({c,both,poly,box,glow,circle,line},frame){
  glow(160,61,78,'#56ffb144')
  both(()=>{
    // Hydraulic arms and iron knuckles.
    c.save()
    c.translate(0,Math.round(4*Math.sin(frame*.23)))
    box(31,44,43,43,dusk);box(35,48,35,30,'#385564');box(35,48,34,6,'#86a093')
    box(39,49,25,3,'#afefe0')
    box(44,61,38,31,dusk);box(49,65,29,22,'#3e5864')
    for(let i=0;i<4;i++){
      box(45+i*10,79,9,18,dusk)
      box(46+i*10,81,7,13,'#536f76')
      box(46+i*10,82,7,3,'#aad3bc')
    }
    box(55,70,17,4,'#53ffc4')
    c.restore()
    for(let i=0;i<4;i++){
      const h=(i*7+frame*2)%28
      circle(29+h*.45,24-h,2+Math.floor(h/5),'#b3ffdf32')
    }
    box(24,28,11,23,dusk)
    box(26,25,7,16,'#e28a39')
    box(25,23,9,5,'#ffee91')
    poly(dusk,0,28,22,28,39,47,41,86,21,104,0,104)
    poly('#28545c',0,32,21,32,36,47,36,83,18,100,0,100)
    poly('#74998a',0,32,21,32,32,46,0,46)
    box(0,36,16,4,'#bcd9aa')
    box(0,47,29,17,dusk)
    box(2,53,23,6,'#54fbb9')
    box(6,54,14,2,'#edffcf')
    for(let j=0;j<3;j++)line(21,72+6*j,34,66+6*j,3,'#0c211e')
    box(10,92,4,4,'#9aefc5')
  })
  circle(160,82,18,dusk)
  circle(160,82,14,'#c65b25')
  circle(160,82,10,'#ffbe42')
  for(let j=0;j<4;j++)box(151+j*5,72,2,20,'#512823')
  glow(160,82,30,'#ff993d77')
  box(158+Math.sin(frame*.21)*18,52,4,8,'#fff6ae')
}

function monarch({both,poly,box,line,glow,circle},frame){
  glow(160,68,78,'#ffb24a88')
  const fold=Math.round(2*Math.sin(frame*.19))
  both(()=>{
    poly('#27112c',0,71,36,60,58,72,76+fold,109-fold,34,100+fold,0,109)
    poly('#8f1c3b',0,73,36,63,56,74,70+fold,106-fold,32,96+fold,0,106)
    poly('#e64738',28,72,44,74,52+fold,93+fold,35,88)
    poly('#32192a',6,70,27,57,50,58,64,73,40,93,13,89)
    poly('#d08633',10,72,26,61,49,61,60,72,39,88,14,86)
    poly('#ffda69',11,72,26,61,47,61,55,69,37,78,17,77)
    line(34,66,51,66,2,'#fff7ac')
    circle(39,75,6,'#72223b');circle(39,75,4,'#eb3552')
    box(0,40,24,31,'#190d26')
    poly('#260f22',0,12,16,32,34,20,26,55,0,61)
    poly('#dd8534',0,17,16,37,31,26,23,52,0,57)
    poly('#fff09a',0,18,11,40,21,44,30,28,23,47,0,52)
    box(0,49,26,5,'#ffce53')
    box(6,59,13,5,'#ff5344');box(8,60,8,3,'#ffe478')
    poly('#ffe89c',23,55,29,75,13,85,0,99,0,79,13,76)
    poly('#ad6639',19,77,10,92,0,101,0,91)
    box(68,36,3,57,'#fac55e')
    poly('#40213b',58,40,70,17,82,40,70,54)
    poly('#ffb437',61,40,70,21,79,40,70,51)
    poly('#fff5a4',65,39,70,29,75,39,70,44)
    const shine=5+Math.round(4*Math.sin(frame*.19))
    box(70-shine,38,2*shine+1,1,'#fffddd')
    box(70,38-shine,1,2*shine+1,'#fffddd')
    glow(70,38,shine*2,'#fff763be')
  })
  circle(160,44,9,'#6f2631');circle(160,44,6,'#ff4550')
  glow(160,44,22+Math.sin(frame*.19)*10,'#ff4152b0');box(157,41,4,3,'#ffeca5')
}

// Update the sprite and any animated foreground at ten frames per second.
// Freeze the boss when the attack takes over or motion is reduced.
export function animateBoss(canvas,id,reduced,animateForeground){
  const draw=[wyrm,oracle,twins,warden,monarch][id]
  let request,previous=-1
  const start=performance.now()
  function step(now){
    const frame=Math.floor((now-start)/100)
    if(frame!==previous){
      draw(brushes(canvas),frame)
      animateForeground?.(frame)
      previous=frame
    }
    if(!reduced.matches)request=requestAnimationFrame(step)
  }
  step(start)
  return ()=>cancelAnimationFrame(request)
}

export function emblem(canvas,grade){
  const {box,poly,circle,glow,stars}=brushes(canvas)
  stars(90,0,240)
  glow(160,115,116,'#fca64744')
  for(let i=0;i<5;i++){
    const x=80+40*i,y=119-Math.sin(i*Math.PI/4)*47
    poly('#37203c',x-24,y,x,y-38,x+24,y,x,y+38)
    poly(palettes[i],x-20,y,x,y-32,x+20,y,x,y+32)
    poly('#fff4cb',x-20,y,x,y-32,x-9,y,x,y+32)
    poly('#35223a99',x,y+32,x,y,x+20,y)
    glow(x,y,24,palettes[i]+'77')
  }
  poly('#c97c39',78,124,122,161,160,117,198,161,242,124,216,196,104,196)
  poly('#ffce50',78,124,122,161,160,117,198,161,242,124,210,182,110,182)
  box(102,187,116,7,'#ffdd7c')
  box(111,197,98,4,'#a65339')
  circle(160,164,14,'#632237');circle(160,164,9,'#ff6071');box(156,158,5,5,'#fff6cb')
  if(!grade){
    const c=canvas.getContext('2d')
    const half=c.getImageData(160,0,160,216)
    c.clearRect(160,0,160,240)
    c.putImageData(half,172,16)
    poly('#23142c',160,120,141,159,150,158,133,201,141,201,159,160,155,154)
    box(183,183,9,7,'#ef5936')
    box(144,211,6,5,'#b44752')
    glow(169,158,50,'#ff3a2755')
  }
}

// Stacked outline, extrusion, and highlights on a common pixel grid.
export function wordmark(canvas){
  const glyphs={
    D:[62,63,51,51,51,51,51,63,62],
    E:[63,63,48,48,62,48,48,63,63],
    P:[62,63,51,51,63,62,48,48,48],
    R:[62,63,51,51,62,60,54,51,51],
    U:[51,51,51,51,51,51,51,63,30],
    N:[51,51,59,59,63,55,55,51,51]
  }
  canvas.width=208;canvas.height=46
  const c=canvas.getContext('2d')
  for(const layer of [0,1,2]){
    for(const [i,letter] of [...'DEEPRUN'].entries()){
      const face=i<4?['#fff7de','#f5d6b5','#af8895','#695275']:['#ffdc6c','#ffac42','#c85928','#812a2b']
      const rows=glyphs[letter]
      for(const [j,row] of rows.entries()){
        for(let k=0;k<6;k++){
          const flag=32>>k
          if(!(row&flag))continue
          const x=2+28*i+k*4+(i>=4?12:0),y=2+4*j
          if(layer===0){
            c.fillStyle='#0e0a1e';c.fillRect(x-2,y-2,8,14)
          }else if(layer===1){
            c.fillStyle=face[3];c.fillRect(x,y+6,4,4)
          }else{
            c.fillStyle=face[j<5?0:1];c.fillRect(x,y,4,4)
            if(!(rows[j+1]&flag)){c.fillStyle=face[2];c.fillRect(x,y+3,4,1)}
            if(!(rows[j-1]&flag)){c.fillStyle='#ffffe3';c.fillRect(x,y,4,1)}
          }
        }
      }
    }
  }
}
