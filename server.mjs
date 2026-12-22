import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {createProvider,makePicker,validInput,validate} from './picker.mjs'
import {contractInput,fallbackStrike} from './public/sprint.mjs'
import {deepInput,scriptedDeep,validStrike} from './public/deep.mjs'
import {quests,scripted} from './public/game.mjs'
import {serverConfig,providerConfig} from './config.mjs'
import {parseRecord,readText,TooLarge} from './wire.mjs'

const files = new Map([
  ['/deep','deep.html'],['/deep.css','deep.css'],['/deep.mjs','deep.mjs'],
  ['/adventure.mjs','adventure.mjs'],['/scenes.mjs','scenes.mjs'],['/effects.mjs','effects.mjs'],['/','sprint.html'],['/practice','index.html'],
  ['/sprint.mjs','sprint.mjs'],['/sprint.css','sprint.css'],['/play.mjs','play.mjs'],
  ['/art.mjs','art.mjs'],['/arena.svg','arena.svg'],['/style.css','style.css'],['/app.mjs','app.mjs'],['/game.mjs','game.mjs'],['/vault.svg','vault.svg']])
const types = {html:'text/html',css:'text/css',mjs:'text/javascript',svg:'image/svg+xml'}
const bodyLimit=1024
const headers={
  'Cache-Control':'no-store',
  'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; object-src 'none'",
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY',
  'Referrer-Policy':'no-referrer',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Cross-Origin-Opener-Policy':'same-origin',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()'
}
function reject(res,status){
  // Do not keep a connection alive with an unread or partially read body.
  res.writeHead(status,{'Connection':'close','Content-Length':0}).end()
}

const routes=new Map([
  ['/strike',['id','promise']],
  ['/sprint-strike',['id','seed']],
  ['/deep-strike',['id','seed','type']]
])

async function select(path,payload,pick){
  const keys=routes.get(path)
  if(Object.keys(payload).length!==keys.length||!keys.every(k=>Object.hasOwn(payload,k)))
    throw new SyntaxError('Invalid fields')
  const {seed,id,type}=payload
  const deep=path==='/deep-strike',sprint=path==='/sprint-strike'
  const input=deep?deepInput(seed,id,type):sprint?contractInput(seed,id):payload
  if(!validInput(input)||(!deep&&id>=quests.length))throw new SyntaxError('Invalid input')
  const strike=await pick(input)
  // Only a validated selection may cross the HTTP boundary. Construct every
  // fallback from the original request, never from provider-controlled data.
  if(strike?.source==='Model selection'){
    const {source,...choice}=strike
    if(validate(input,choice)&&(!deep||validStrike(seed,id,type,strike)))
      return {scenario:choice.scenario,target:choice.target,phrase:choice.phrase,source}
  }
  return deep?scriptedDeep(seed,id,type):sprint?fallbackStrike(seed,id):scripted(input)
}

export function gameServer({authority,origin},pick){
  const server=createServer({
    maxHeaderSize:8192,headersTimeout:5000,requestTimeout:10000,
    connectionsCheckingInterval:1000,keepAliveTimeout:5000
  },async(req,res)=>{
    for(const [key,value] of Object.entries(headers))res.setHeader(key,value)
    const fields=req.headersDistinct
    if(fields.host?.length!==1||req.headers.host!==authority)return reject(res,403)
    if(Number(req.headers['content-length'])>bodyLimit)return reject(res,413)
    if(routes.has(req.url)&&req.method==='POST'){
      if(fields.origin?.length!==1||req.headers.origin!==origin||
         fields['content-type']?.length!==1||req.headers['content-type']!=='application/json')
        return reject(res,403)
      if(fields['content-encoding']||(fields['transfer-encoding']&&req.headers['transfer-encoding'].toLowerCase()!=='chunked'))
        return reject(res,415)
      try{
        const body=await readText(req.iterator({destroyOnReturn:false}),bodyLimit)
        const strike=await select(req.url,parseRecord(body),pick)
        return res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify(strike))
      }catch(error){
        return reject(res,error instanceof TooLarge?413:400)
      }
    }
    // Only exact public paths or a canonical four-digit seed are routable.
    const path=/^\/(deep)?\?seed=[1-9]\d{3}$/.test(req.url)?req.url.split('?')[0]:req.url
    const file = files.get(path)
    if (file && req.method === 'GET') {
      if(fields['transfer-encoding']||Number(req.headers['content-length'])>0)return reject(res,400)
      try{
        const data = await readFile(new URL('./public/'+file,import.meta.url))
        res.writeHead(200,{'Content-Type':types[file.split('.').pop()]+'; charset=utf-8'})
        return res.end(data)
      }catch{return reject(res,500)}
    }
    reject(res,404)
  })
  server.setTimeout(12000)
  return server
}

// Startup and tests share the same opt-in boundary. Environment variables
// alone must never activate or even configure a provider.
export function configuredPicker(args,env,request,report=()=>{}){
  let provider
  if(args.includes('--model')){
    try{provider=createProvider(providerConfig(env),request)}
    catch{report('Provider configuration unavailable')}
  }
  return makePicker(provider,report)
}

if(import.meta.main){
  const report=reason=>console.warn('Scripted fallback:',reason)
  const failed=()=>{
    console.error('Deadline Dungeon could not start. Check the listener configuration.')
    process.exitCode=1
  }
  try{
    const config=serverConfig(process.env)
    const pick=configuredPicker(process.argv.slice(2),process.env,fetch,report)
    gameServer(config,pick).on('error',failed).listen(config.port,config.host,()=>{
      console.log('Deadline Dungeon ready')
    })
  }catch{failed()}
}
