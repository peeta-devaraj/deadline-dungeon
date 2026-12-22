// Original pixel art. Draw on a fixed grid so the skyline stays sharp at any size.
export function skyline(canvas){
  const w=canvas.width=480,h=canvas.height=270
  const c=canvas.getContext('2d')
  let randomState=31415
  const rand=n=>((randomState=Math.imul(1664525,randomState)+1013904223>>>0)/4294967296*n)|0
  function rect(x,y,width,height,color){
    c.fillStyle=color
    c.fillRect(Math.round(x),Math.round(y),Math.round(width),Math.round(height))
  }
  function disc(x,y,r,color){
    for(let k=-r;k<=r;k++){
      const dx=Math.floor(Math.sqrt(r*r-k*k))
      rect(x-dx,y+k,dx*2+1,1,color)
    }
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    rect(x-r,y-r,2*r,2*r,g)
  }
  function band(y,height,colors){
    const g=c.createLinearGradient(0,y,0,y+height)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    rect(0,y,w,height,g)
  }
  band(0,h,['#111334','#332960','#805197','#fc9771','#2e1b45'])
  glow(373,76,150,'#fa99b755')
  for(let i=0;i<420;i++){
    const x=rand(w),y=rand(146)
    rect(x,y,1,1,['#ffdb98','#fff6df','#edbcff','#a692dc','#a692dc66'][rand(5)])
    if(i%27===0){
      rect(x-1,y,3,1,'#fff1bb')
      rect(x,y-2,1,5,'#fff1bb')
      glow(x,y,6,'#ffe99a77')
    }
  }
  glow(389,76,87,'#ffac8daa')
  disc(389,76,46,'#ffbd99')
  disc(389,75,45,'#ffecbe')
  for(let i=0;i<68;i++){
    const x=rand(72)-36,y=rand(72)-36
    if(x*x+y*y<1200)rect(389+x,76+y,rand(6)+2,rand(4)+1,'#f3ada741')
  }
  for(let i=0;i<34;i++){
    let x=rand(490),y=35+rand(115)
    for(let j=0;j<6;j++){
      rect(x+rand(24)-12,y,rand(61)+3,1+rand(3),y<96?'#6f559f55':'#ffb49444')
      y+=rand(3)
    }
  }
  function ridge(y,height,shade){
    let base=y
    for(let x=0;x<480;x++){
      base=Math.max(y-height,Math.min(y+height,base+rand(5)-2))
      rect(x,base,1,270-base,shade)
    }
  }
  function tree(x,y,size,col){
    rect(x,y-size,1,size,col)
    for(let i=0;i<size-2;i++){
      const width=Math.floor(i*.16+rand(3)-1)
      rect(x-width,y-size+i,2*width+1,1,col)
    }
  }
  ridge(142,26,'#6e4682')
  ridge(155,21,'#50366a')
  for(let i=0;i<105;i++){
    const x=rand(480)
    tree(x,179+rand(18),rand(24)+8,'#44315f')
  }
  ridge(181,12,'#30234b')
  band(178,45,['#ac628800','#af658899','#231939'])
  const dark='#16132e',stone='#2c264b',lit='#4b3b64',edge='#ae6780'
  function bricks(x,y,width,height,tone=stone){
    rect(x,y,width,height,dark)
    for(let j=0;j<height;j+=4){
      for(let i=0;i<width;i+=7){
        const left=i-(j%8===0?3:0)
        const color=[tone,tone,tone,'#211f3c','#332951'][rand(5)]
        rect(Math.max(x,x+left),y+j,Math.min(6+Math.min(0,left),width-left),Math.min(3,height-j),color)
      }
    }
  }
  function arch(x,y,r,height,color){
    for(let i=-r;i<=r;i++){
      const rise=r-Math.floor(Math.abs(i)*.6)-Math.floor(Math.pow(Math.abs(i)/r,6)*r*.4)
      rect(x+i,y-rise,1,height+rise,color)
    }
  }
  function windowLight(x,y){
    arch(x,y,2,7,dark)
    rect(x-1,y,2,5,'#ff7844')
    rect(x-1,y,1,4,'#ffdb83')
    glow(x,y+2,8,'#ff632e77')
  }
  function flag(x,y){
    rect(x,y-14,1,18,dark)
    rect(x,y-13,10,6,'#fa5650')
    rect(x+7,y-12,8,6,'#d03453')
    rect(x+14,y-13,5,6,'#fd5847')
    rect(x+18,y-13,5,2,'#fb6b49')
    rect(x+18,y-9,3,2,'#ea4943')
    rect(x+1,y-13,6,1,'#ffb24e')
    rect(x-1,y-15,3,2,'#f6b67b')
  }
  function roof(x,y,r,height){
    for(let i=0;i<height;i++){
      const half=Math.floor(r*(i/height)**1.28)
      rect(x-half,y-height+i,half*2+1,1,dark)
      if(half>1){
        rect(x+1,y-height+i,half,1,i%5===1?'#775080':'#53335f')
        rect(x-half+1,y-height+i,half-1,1,i%5===1?'#37214f':'#26183e')
        rect(x+half,y-height+i,1,1,'#ff9476')
      }
    }
    rect(x-r-1,y,r*2+3,3,dark)
    rect(x-r+2,y+1,r*2-2,1,'#55395b')
  }
  function crenels(x,y,width){
    rect(x-2,y,width+4,5,dark)
    rect(x-2,y,width+4,1,lit)
    for(let j=x-2;j<x+width;j+=6){
      rect(j,y-4,4,5,dark)
      rect(j,y-4,4,1,edge)
      rect(j,y-3,3,3,lit)
    }
  }
  function tower(x,y,r,height,pitch=0,banner=false){
    bricks(x-r,y,2*r+1,height)
    rect(x-r,y,r*.55,height,'#14132d99')
    rect(x+r-2,y,2,height,lit)
    rect(x+r,y,1,height,'#d47a84')
    rect(x-r-1,y,2,height,dark)
    for(let j=9;j<height-6;j+=19){
      if(r>=11){
        windowLight(x-5,y+j)
        windowLight(x+4,y+j)
      }else windowLight(x,y+j)
      rect(x-r-1,y+j+11,2*r+3,2,dark)
      rect(x-r-1,y+j+11,2*r+1,1,lit)
    }
    if(pitch)roof(x,y,r+3,pitch)
    else crenels(x-r,y,2*r+1)
    if(banner)flag(x,y-pitch)
  }

  const gate=344
  // Upper keep and belfry
  tower(312,91,8,65,32)
  tower(369,73,7,75,31)
  tower(352,61,9,70,32,true)
  tower(335,78,13,84,42)
  tower(382,106,11,73,34,true)
  tower(290,123,9,54,31,true)
  tower(400,134,8,56,30)
  bricks(300,114,91,71)
  crenels(300,114,91)
  tower(321,106,11,56,0)
  tower(361,97,11,55,32)
  for(let i=0;i<4;i++)windowLight(331+i*8,128)
  // Rock shelf and lower gates
  for(let x=238;x<=461;x++){
    const s=Math.abs(x-gate)
    const y=176+Math.max(0,s-54)*1.2+rand(7)
    rect(x,y,1,271-y,x%11===0?'#342443':'#18132b')
  }
  bricks(274,149,143,36)
  crenels(274,149,143)
  tower(278,143,11,51)
  tower(410,151,10,38)
  tower(303,123,14,68,39)
  tower(386,130,13,60,34)
  bricks(319,139,51,50)
  crenels(319,139,51)
  for(const x of [318,370]){
    tower(x,136,8,55)
    rect(x-4,145,9,23,'#8d243e')
    rect(x-3,145,6,20,'#d74a45')
    rect(x-2,150,4,2,'#ffbe6d')
    rect(x-1,148,2,7,'#ffbe6d')
    rect(x-2,165,4,3,'#d74a45')
    rect(x-1,168,2,2,'#b4323f')
  }
  arch(gate,170,18,20,lit)
  arch(gate,170,16,20,dark)
  arch(gate,170,13,19,'#852f3c')
  arch(gate,172,11,18,'#f56a37')
  arch(gate,174,9,16,'#ffbd55')
  arch(gate,181,7,9,'#ffe9a3')
  glow(gate,183,40,'#ff793a88')
  for(let i=-9;i<=9;i+=3)rect(gate+i,158+Math.abs(i)*.6,1,5,dark)
  rect(gate-2,145,5,5,'#ffb44f')
  rect(gate-1,146,3,3,'#fff1a4')
  glow(gate,147,9,'#ffa42c99')
  // A causeway in perspective
  for(let y=189;y<270;y++){
    const t=(y-189)/80, center=gate-Math.floor(t*t*34),r=11+Math.floor(t*78)
    rect(center-r-5,y,r*2+11,1,'#130f24')
    rect(center-r,y,r*2+1,1,'#39243a')
    if(y%Math.max(2,Math.floor(3+7*t))!==0){
      for(let x=-r;x<r;x+=Math.max(5,Math.round(t*20))){
        const length=Math.min(r-x,Math.max(4,Math.round(t*20)-2))
        const light=(rand(5)+Math.abs(x/r)*4+t*4)|0
        rect(center+x,y,length,1,['#ffdb7f','#ffbb5e','#fc9852','#d87549','#ad5544','#914043','#66354a','#553147','#40293d','#34223b'][Math.min(9,light)])
      }
    }
    for(const dir of [1,-1])rect(center+r*dir,y,3+t*6,1,y%7===0?dark:'#784053')
  }
  for(const side of [-1,1]){
    for(const depth of [0,1,2,3]){
      const x=gate+side*[21,35,59,93][depth]-[0,2,9,26][depth],y=[194,206,226,256][depth]
      const r=3+depth*2
      bricks(x-r,y-r*2,2*r+1,r*3)
      rect(x-r-1,y-r*2,2*r+3,2,dark)
      rect(x-r-1,y-r*2,2*r+3,1,'#fc9257')
      const sy=y-r*2-2
      rect(x-r/2,sy-r,r+1,r,'#fd4827')
      rect(x-r/3,sy-r*1.5,r*.6,r*1.5,'#ff9725')
      rect(x-1,sy-r*.8,3,r,'#ffe984')
      glow(x,sy-r,r*3,'#ff7a2fa6')
    }
  }
  for(let i=0;i<90;i++){
    const x=rand(480)
    if(x<235 || x>433)tree(x,260+rand(25),rand(78)+26,'#100e24')
  }
  // Tiny knight and windblown cape
  const kx=310,ky=244
  for(const [i,line] of [
    '         ww  ','       wrw   ','      rr     ','     ssssss  ',
    '    smmmmms  ','   smmmmmbms ','   smmmmmbms ','   sbbbbbbbs ',
    '    ddddddd  ','  ssrrrrrrrs ',' smmrrrrrrrmw',' sbbrrrarrbd ',
    '   drrrarrdd ','   drrrarrdd ','  rrrrrar bd ','   ddd  ddd  ',
    '   bbd  bbd  ','  dddd  dddd '
  ].entries()){
    for(const [j,ch] of [...line].entries()){
      const color={d:'#161023',s:'#796595',w:'#fff3bd',m:'#b5afd0',b:'#413958',r:'#bc3040',a:'#f46137'}[ch]
      if(color)rect(kx+j-7,ky+i-17,1,1,color)
    }
  }
  rect(299,235,9,2,'#f24d33');rect(294,234,7,2,'#ca3444')
  for(let i=0;i<11;i++)rect(316+i,239-i,2,2,'#d7d8ed')
  rect(315,236,5,1,'#ffaf49')
  const shade=c.createLinearGradient(0,0,320,0)
  shade.addColorStop(0,'#0a0a20f7');shade.addColorStop(.5,'#100e29da');shade.addColorStop(1,'#100c2a00')
  rect(0,0,320,h,shade)
  band(245,25,['#0c091a00','#0c091a88'])
}

// Pixel-cut title, including highlights, bevels and drop shadow.
const letters={
  D:['1111110','1100111','1100011','1100011','1100011','1100011','1100011','1100111','1111110'],
  E:['1111111','1111111','1100000','1100000','1111100','1100000','1100000','1111111','1111111'],
  A:['0011100','0111110','1100011','1100011','1111111','1111111','1100011','1100011','1100011'],
  L:['110000','110000','110000','110000','110000','110000','110000','111111','111111'],
  I:['1111','0110','0110','0110','0110','0110','0110','0110','1111'],
  N:['1100011','1110011','1110011','1111011','1101111','1100111','1100111','1100011','1100011'],
  U:['1100011','1100011','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
  G:['0111111','1111111','1100000','1100000','1101111','1100011','1100011','1111111','0111110'],
  O:['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1111111','0111110']
}
export function logo(canvas){
  canvas.width=260;canvas.height=99
  const c=canvas.getContext('2d')
  for(const [i,word] of ['DEADLINE','DUNGEON'].entries()){
    const y=3+i*47
    const step=i?4.6:4.32
    const total=[...word].reduce((sum,l)=>sum+letters[l][0].length+1,0)-1
    for(const layer of [0,1,2]){
      let pos=0
      for(const glyph of word){
        const rows=letters[glyph]
        rows.forEach((row,j)=>[...row].forEach((cell,k)=>{
          if(cell==='0')return
          const left=Math.round(130+(pos+k-total/2)*step),top=y+j*4
          const width=Math.round(130+(pos+k+1-total/2)*step)-left
          if(layer===0){
            c.fillStyle='#09091d';c.fillRect(left-2,top-2,width+4,15)
          }else if(layer===1){
            c.fillStyle=i?'#953f29':'#57446c';c.fillRect(left,top+5,width,4)
          }else{
            const colors=i?['#ffdf79','#ffbd48','#fb923b']:['#fff3d5','#ffeece','#e4c9bd']
            c.fillStyle=colors[j<4?0:j<7?1:2];c.fillRect(left,top,width,4)
            if(rows[j-1]?.[k]!=='1'){c.fillStyle=i?'#fff2a2':'#ffffff';c.fillRect(left,top,width,1)}
            if(rows[j+1]?.[k]!=='1'){c.fillStyle=i?'#db642e':'#ad8397';c.fillRect(left,top+3,width,1)}
          }
        }))
        pos+=rows[0].length+1
      }
    }
  }
}
