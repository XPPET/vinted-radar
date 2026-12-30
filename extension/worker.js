importScripts('config.js')
let queue = Promise.resolve()
chrome.runtime.onMessage.addListener(({id,cents},sender,reply)=>{
  queue = queue.then(async ()=>{
    const response = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id,cents}),signal:AbortSignal.timeout(8000)})
    if (!response.ok) throw Error()
    const result = await response.json()
    if (result.id !== id || !result.history?.length) throw Error()
    await chrome.storage.local.set({[id]:result})
    reply(result)
    if (result.drop) {
      await chrome.action.setBadgeBackgroundColor({color:'#00796d'})
      await chrome.action.setBadgeText({text:'↓',tabId:sender.tab?.id})
      chrome.notifications.create({type:'basic',iconUrl:'icon.png',title:'VintedRadar • Price drop',
        message:'#'+id+'   €'+(result.history.at(-2).cents/100).toFixed(2)+' → €'+(cents/100).toFixed(2)})
    }
  }).catch(()=>reply({error:true}))
  return true
})
