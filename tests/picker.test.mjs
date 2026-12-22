import test from 'node:test'
import assert from 'node:assert/strict'
import {createProvider,makePicker,validate} from '../picker.mjs'
import {providerConfig} from '../config.mjs'

const input={id:0,promise:'Export a PDF, even offline.'}
const choice={target:'Export',phrase:'even offline',scenario:'disconnect'}
const fallback='Scripted fallback'
const custom=i=>({...input,promise:'Export '+i+', even offline.'})

test('only exact eligible choices pass',()=>{
  assert.ok(validate(input,choice))
  for(const patch of [{target:'Chat'},{scenario:'conflict'},{phrase:'Even offline'},
    {phrase:'offline'},{phrase:''},{outcome:'won'},{target:['Export']}])
    assert.equal(validate(input,{...choice,...patch}),false)
})
test('two distinct visitors can request selections, matching requests coalesce and overflow skips',async()=>{
  let count=0
  const pick=makePicker(()=>{count++;return choice})
  assert.throws(()=>pick({...input,id:77}))
  assert.throws(()=>pick({...input,provider:'other'}))
  const a=pick(input), duplicate=pick(input), b=pick(custom(1)), c=pick(custom(2))
  assert.equal(a,duplicate)
  assert.equal((await a).source,'Model selection')
  assert.equal((await b).source,'Model selection')
  assert.equal((await c).source,fallback)
  assert.deepEqual(await pick(input),await a)
  assert.equal(count,2)
})
test('rolling minute and lifetime caps with cache hits after exhaustion',async()=>{
  let time=0,count=0
  const pick=makePicker(()=>{count++;return choice},undefined,{now:()=>time})
  for(let i=0;i<12;i++){
    assert.equal((await pick(custom(i))).source,'Model selection')
    if(i%3===2){
      time+=59999
      assert.equal((await pick(custom(100))).source,fallback)
      time++
    }
  }
  assert.equal((await pick(custom(100))).source,fallback)
  assert.equal((await pick(custom(0))).source,'Model selection')
  assert.equal(count,12)
})
test('offline, malformed and failed calls use labeled script without leaking output',async()=>{
  const reasons=[]
  for(const call of [null,()=>({phrase:'private'}),()=>{throw Error('private')},()=>JSON.parse('bad')]){
    assert.equal((await makePicker(call,r=>reasons.push(r))(input)).source,fallback)
  }
  assert.deepEqual(reasons,['Ineligible selection','Provider request failed','Malformed JSON'])
})
test('timeout aborts, cooldown skips, failed attempt consumes budget and is not cached',async()=>{
  let time=0,count=0,signal
  const reasons=[]
  const pick=makePicker((_,s)=>{
    count++
    if(count>1) return choice
    signal=s
    return new Promise(()=>{})
  },r=>reasons.push(r),{timeoutMs:10,now:()=>time})
  assert.equal((await pick(input)).source,fallback)
  assert.equal(signal.aborted,true)
  assert.equal((await pick(input)).source,fallback)
  assert.equal(count,1)
  time+=15000
  assert.equal((await pick(input)).source,'Model selection')
  await pick(custom(2))
  assert.equal((await pick(custom(3))).source,fallback)
  assert.equal(count,3)
  assert.deepEqual(reasons,['Timeout'])
})
test('mock compatible adapter keeps authorization in headers only',async()=>{
  const marker=crypto.randomUUID()
  const config=providerConfig({MODEL_NAME:'fixture',MODEL_PROVIDER:'openai-compatible',
    MODEL_URL:'https://fixture.invalid/completions',MODEL_API_KEY:marker})
  let headerOnly=false
  const fake=async(url,options)=>{
    headerOnly=options.headers.Authorization==='Bearer '+marker &&
      !options.body.includes(marker) && !url.includes(marker) && options.redirect==='error'
    const body=JSON.parse(options.body)
    assert.equal(body.response_format.json_schema.strict,true)
    return Response.json({choices:[{message:{content:JSON.stringify(choice)}}]})
  }
  const result=await makePicker(createProvider(config,fake))(input)
  assert.ok(headerOnly)
  assert.ok(!JSON.stringify(result).includes(marker))
  assert.equal(result.source,'Model selection')
})
test('mock provider HTTP, content and validation errors are distinguishable',async()=>{
  const reasons=[]
  for(const response of [new Response('private',{status:429}),Response.json({}),
    Response.json({message:{content:'bad'}}),Response.json({message:{content:'{}'}})]){
    const provider=createProvider({kind:'ollama'},async()=>response)
    assert.equal((await makePicker(provider,r=>reasons.push(r))(input)).source,fallback)
  }
  assert.deepEqual(reasons,['HTTP 429','Missing content','Malformed JSON','Ineligible selection'])
})
