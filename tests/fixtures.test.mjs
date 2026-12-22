import test from 'node:test'
import assert from 'node:assert/strict'
import {impact,seed} from '../public/game.mjs'
import {createProvider,makePicker,validate} from '../picker.mjs'

import {offline,heavy,first,second,board} from './export-fixtures.mjs'

test('(a) mock selection changes when only promise priority changes',async()=>{
  const {promise:p1,...a}=board(first), {promise:p2,...b}=board(second)
  assert.equal(seed,1042)
  assert.deepEqual(a,b)
  assert.notEqual(p1,p2)
  const options=[]
  const mock=async(_,request)=>{
    const {messages,format}=JSON.parse(request.body)
    options.push(format)
    const phrase=JSON.parse(messages[1].content).promise.split('.')[0]
    const scenario=phrase===offline?'disconnect':'large-file'
    return Response.json({message:{content:JSON.stringify({target:'Export',scenario,phrase})}})
  }
  const pick=makePicker(createProvider({kind:'ollama',model:'fixture'},mock))
  const x=await pick(first), y=await pick(second)
  assert.equal(options.length,2)
  assert.deepEqual(options[0],options[1])
  assert.deepEqual(options[0].properties.scenario.enum,['disconnect','large-file'])
  assert.deepEqual([x.source,y.source],['Model selection','Model selection'])
  assert.deepEqual([x.scenario,y.scenario],['disconnect','large-file'])
  assert.deepEqual([x.phrase,y.phrase],[offline,heavy])
})

test('(b) only scenario varies on a frozen board, changing surviving blocks',()=>{
  const state=board(first)
  state.blocks.forEach(Object.freeze)
  Object.freeze(state.blocks)
  Object.freeze(state.turns)
  Object.freeze(state)
  const light={scenario:'disconnect',target:'Export',phrase:offline}
  const large={...light,scenario:'large-file'}
  assert.ok(validate(first,light) && validate(first,large))
  const a=impact(state,light), b=impact(state,large)
  assert.deepEqual(a.remaining.map(b=>b.name),['Export','Themes','Badges'])
  assert.deepEqual(b.remaining.map(b=>b.name),['Themes'])
  assert.deepEqual(a.hits,['survived','untouched','untouched'])
  assert.deepEqual(b.hits,['collapsed','untouched','collapsed'])
  assert.throws(()=>impact(state,{...large,scenario:'conflict'}))
})
