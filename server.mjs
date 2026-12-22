import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {createProvider,makePicker,validInput} from './picker.mjs'
import {contractInput,fallbackStrike,validSeed} from './public/sprint.mjs'
import {deepInput,scriptedDeep,validStrike} from './public/deep.mjs'
import {quests} from './public/game.mjs'
import {serverConfig,providerConfig} from './config.mjs'

const files = new Map([
  ['/deep','deep.html'],['/deep.css','deep.css'],['/deep.mjs','deep.mjs'],
  ['/adventure.mjs','adventure.mjs'],['/scenes.mjs','scenes.mjs'],['/effects.mjs','effects.mjs'],['/','sprint.html'],['/practice','index.html'],
  ['/sprint.mjs','sprint.mjs'],['/sprint.css','sprint.css'],['/play.mjs','play.mjs'],
  ['/art.mjs','art.mjs'],['/arena.svg','arena.svg'],['/style.css','style.css'],['/app.mjs','app.mjs'],['/game.mjs','game.mjs'],['/vault.svg','vault.svg']])
const types = {html:'text/html',css:'text/css',mjs:'text/javascript',svg:'image/svg+xml'}

export function gameServer({authority,origin},pick){
  return createServer(async (req,res) => {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'")
    if(req.headers.host!==authority) return res.writeHead(403).end()
    const sprint=req.url==='/sprint-strike'
    const deep=req.url==='/deep-strike'
    if((deep||sprint||req.url==='/strike') && req.method==='POST'){
      if(req.headers.origin!==origin || req.headers['content-type']!=='application/json')
        return res.writeHead(403).end()
      try{
        let body=''
        req.setEncoding('utf8')
        for await(const chunk of req){
          body+=chunk
          if(body.length>1024) return res.writeHead(413).end()
        }
        const payload=JSON.parse(body)
        if(sprint && (!payload || !validSeed(payload.seed) || Object.keys(payload).length!==2))
          return res.writeHead(400).end()
        if(deep && (!payload || Object.keys(payload).length!==3))return res.writeHead(400).end()
        const input=deep?deepInput(payload.seed,payload.id,payload.type):
          sprint?contractInput(payload.seed,payload.id):payload
        if(!validInput(input)||(!deep && input.id>=quests.length)) return res.writeHead(400).end()
        let strike=await pick(input)
        if(deep && !validStrike(payload.seed,input.id,payload.type,strike))
          strike=scriptedDeep(payload.seed,input.id,payload.type)
        if(sprint && strike.source==='Scripted fallback') strike=fallbackStrike(payload.seed,input.id)
        return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(strike))
      }catch{return res.writeHead(400).end()}
    }
    const path=/^\/(deep)?\?seed=[1-9]\d{3}$/.test(req.url)?req.url.split('?')[0]:req.url
    const file = files.get(path)
    if (file && req.method === 'GET') {
      try{
        const data = await readFile(new URL('./public/'+file,import.meta.url))
        res.writeHead(200,{'Content-Type':types[file.split('.').pop()]+'; charset=utf-8'})
        return res.end(data)
      }catch{return res.writeHead(500).end()}
    }
    res.writeHead(404).end()
  })
}

if(import.meta.main){
  const config=serverConfig(process.env)
  const report=reason=>console.warn('Scripted fallback:',reason)
  let provider
  if(process.argv.includes('--model')){
    try{provider=createProvider(providerConfig(process.env))}
    catch{report('Provider configuration unavailable')}
  }
  gameServer(config,makePicker(provider,report)).listen(config.port,config.host,()=>{
    console.log('Deadline Dungeon ready on port',config.port)
  })
}
