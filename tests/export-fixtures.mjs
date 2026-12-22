import {start,move} from '../public/game.mjs'
const offline='Export a PDF offline'
const heavy='Export a huge attachment'
const first={id:0,promise:offline+'. '+heavy+'.'}
const second={id:0,promise:heavy+'. '+offline+'.'}
function board(input){
  return ['Build','Test','Build'].reduce((g,a)=>move(g,a,0,'disconnect'),start(input.id,input.promise))
}

export {offline,heavy,first,second,board}
