importScripts('config.js','monitor.js')
const db=chrome.storage.local
db.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
let queue = Promise.resolve()
function enqueue(job){
  const task=queue.then(job)
  queue=task.catch(()=>{})
  return task
}
async function observe({id,cents},tabId){
    const response = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id,cents}),signal:AbortSignal.timeout(8000)})
    if (!response.ok) throw Error()
    const result = await response.json()
    if (result.id !== id || !result.history?.length) throw Error()
    const saved={[id]:result,['checked'+id]:Date.now(),['error'+id]:false}
    if(result.drop && (await db.get('telegram')).telegram){
      saved['alert'+crypto.randomUUID()]=dropText(result)
    }
    await db.set(saved)
    if (result.drop) {
      await flush()
      await chrome.action.setBadgeBackgroundColor({color:'#00796d'})
      await chrome.action.setBadgeText({text:'↓',tabId})
      chrome.notifications.create({type:'basic',iconUrl:'icon.png',title:'VintedRadar • Price drop',
        message:'#'+id+'   €'+(result.history.at(-2).cents/100).toFixed(2)+' → €'+(cents/100).toFixed(2)})
    }
    return result
}
async function flush(){
  const data=await db.get(null)
  if(!data.telegram)return
  for(const key of Object.keys(data).filter(k=>k.startsWith('alert'))){
    try{
      await telegram(data.telegram.token,'sendMessage',{chat_id:data.telegram.chat,text:data[key],disable_web_page_preview:true})
      await db.remove(key)
    }catch{return}
  }
}
async function check(id){
  if(!/^\d{1,15}$/.test(id))throw Error()
  try{
    const r=await fetch('https://www.vinted.gr/items/'+id,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)})
    if(!r.ok || !r.url.startsWith('https://www.vinted.gr/items/'+id))throw Error()
    const cents=extract(await r.text(),id)
    return await observe({id,cents})
  }catch{
    await db.set({['error'+id]:true})
    throw Error()
  }
}
async function scan(){
  await flush()
  const data=await db.get(null)
  for(const id of Object.keys(data).filter(k=>/^\d+$/.test(k)&&!data['paused'+k])){
    try{await check(id)}catch{}
    await new Promise(resolve=>setTimeout(resolve,2000))
  }
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  const task=msg.check && !sender.url?.startsWith('https:') ? ()=>check(msg.check) : ()=>observe(msg,sender.tab?.id)
  enqueue(task).then(reply,()=>reply({error:true}))
  return true
})
async function schedule(){
  if(!await chrome.alarms.get('prices'))await chrome.alarms.create('prices',{periodInMinutes:30})
  await enqueue(scan)
}
chrome.runtime.onInstalled.addListener(schedule)
chrome.runtime.onStartup.addListener(schedule)
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='prices')enqueue(scan)})
