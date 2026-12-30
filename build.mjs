import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {randomUUID} from 'node:crypto'

const config = 'extension/config.js'
if (!existsSync(config)) writeFileSync(config, 'const endpoint = "http://localhost:5678/webhook/radar-'+randomUUID()+'"\n')
const path = readFileSync(config,'utf8').match(/radar-[a-f0-9-]{36}/)?.[0]
if (!path) throw Error('Invalid local webhook configuration')

const nodes = [
  {name:'Price observation', type:'n8n-nodes-base.webhook', typeVersion:2,
   webhookId:randomUUID(),parameters:{httpMethod:'POST',path,responseMode:'lastNode',responseData:'firstEntryJson'}},
  {name:'Validate listing',type:'n8n-nodes-base.code',typeVersion:2,
   parameters:{jsCode:readFileSync('validate.js','utf8')}},
  {name:'Track changes and detect drops',type:'n8n-nodes-base.code',typeVersion:2,
   parameters:{jsCode:readFileSync('track.js','utf8')}}
]
const connections={}
nodes.forEach((node,i)=>{
  node.id=randomUUID()
  node.position=[i*270,0]
  if(i) connections[nodes[i-1].name]={main:[[{node:node.name,type:'main',index:0}]]}
})
writeFileSync('private.json',JSON.stringify({name:'VintedRadar • Price history', active:false,nodes,connections,
  settings:{executionOrder:'v1',saveDataSuccessExecution:'none',saveDataErrorExecution:'none'}},null,2))
