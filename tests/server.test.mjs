import test from 'node:test'
import assert from 'node:assert/strict'
import {request} from 'node:http'
import {once} from 'node:events'
import {serverConfig,providerConfig} from '../config.mjs'
import {gameServer} from '../server.mjs'
import {makePicker} from '../picker.mjs'

test('loopback defaults, custom port and strict explicit deployment origin',()=>{
  assert.deepEqual(serverConfig({}),{host:'127.0.0.1',port:52173,
    origin:'http://127.0.0.1:52173',authority:'127.0.0.1:52173'})
  assert.equal(serverConfig({PORT:'3000'}).origin,'http://127.0.0.1:3000')
  for(const env of [{PORT:'0'},{PORT:'65536'},{PORT:'x'},{BIND_HOST:'0.0.0.0'},
    {PUBLIC_ORIGIN:'https://example.invalid/path'},{PUBLIC_ORIGIN:'http://example.invalid'},
    {PUBLIC_ORIGIN:'*'},{PUBLIC_ORIGIN:'https://name@example.invalid'}])
    assert.throws(()=>serverConfig(env))
})
test('model endpoint is server-configured, no nonlocal HTTP or URL credentials',()=>{
  const base={MODEL_PROVIDER:'ollama',MODEL_NAME:'fixture',MODEL_URL:'http://127.0.0.1:12345/chat'}
  assert.equal(providerConfig(base).endpoint,base.MODEL_URL)
  for(const patch of [{MODEL_PROVIDER:'invalid'},{MODEL_NAME:''},{MODEL_URL:'http://example.invalid'},
    {MODEL_URL:'https://name@example.invalid'},{MODEL_URL:'https://example.invalid/?id=1'},
    {MODEL_API_KEY:crypto.randomUUID()}])
    assert.throws(()=>providerConfig({...base,...patch}))
})
test('local HTTP simulation of deployment preserves public Host and Origin checks',async t=>{
  const config=serverConfig({PORT:'8080',BIND_HOST:'0.0.0.0',PUBLIC_ORIGIN:'https://play.example.invalid/'})
  assert.equal(config.port,8080)
  assert.equal(config.host,'0.0.0.0')
  const server=gameServer(config,makePicker(null))
  server.listen(0,'127.0.0.1')
  t.after(()=>server.close())
  await once(server,'listening')
  const body=JSON.stringify({id:0,promise:'Export a PDF, even offline.'})
  function send(path='/strike',headers={},data=body){
    return new Promise((resolve,reject)=>{
      const post=path==='/strike'
      const req=request({host:'127.0.0.1',port:server.address().port,path,method:post?'POST':'GET',
        headers:{host:config.authority,origin:config.origin,'content-type':'application/json',...headers}
      },res=>{
        let text=''
        res.on('data',chunk=>text+=chunk)
        res.on('end',()=>resolve({code:res.statusCode,text}))
      })
      req.on('error',reject)
      req.end(post?data:undefined)
    })
  }
  const response=await send()
  assert.equal(response.code,200)
  assert.equal(JSON.parse(response.text).source,'Scripted fallback')
  assert.equal((await send('/')).code,200)
  for(const headers of [{host:'other.invalid','x-forwarded-host':config.authority},
    {origin:'https://other.invalid'},{origin:'null'},{'content-type':'text/plain'}])
    assert.equal((await send('/strike',headers)).code,403)
  assert.equal((await send('/strike',{},'{}')).code,400)
  assert.equal((await send('/strike',{},' '.repeat(1025))).code,413)
  for(const path of ['/config.mjs','/server.mjs','/picker.mjs','/.env','/.git/config'])
    assert.equal((await send(path)).code,404)
})
