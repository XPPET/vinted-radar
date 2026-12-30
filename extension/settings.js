const get=id=>document.getElementById(id)
const store=chrome.storage.local
const code='radar-'+crypto.randomUUID().slice(0,12)
get('code').textContent=code
async function render(){
  const data=await store.get(null)
  get('connection').textContent=data.telegram?'Συνδεδεμένο • Σε αναμονή: '+Object.keys(data).filter(k=>k.startsWith('alert')).length:'Χωρίς σύνδεση'
  get('setup').hidden=!!data.telegram
  get('disconnect').hidden=!data.telegram
  get('list').replaceChildren()
  for(const id of Object.keys(data).filter(k=>/^\d+$/.test(k))){
    const row=document.createElement('p')
    const button=document.createElement('button')
    const paused=!!data['paused'+id]
    button.textContent=paused?'Συνέχεια':'Παύση'
    button.onclick=()=>store.set({['paused'+id]:!paused})
    const t=data['checked'+id]
    row.append('#'+id+' • €'+(data[id].history.at(-1).cents/100).toFixed(2)+' • '+
      (data['error'+id]?'Αποτυχία ελέγχου':t?new Date(t).toLocaleString():'Αναμονή')+' ',button)
    get('list').append(row)
  }
}
get('add').onclick=async()=>{
  const id=get('url').value.trim().match(/^(?:https:\/\/(?:www\.)?vinted\.gr\/items\/)?(\d{1,15})(?:[-/?#].*)?$/)?.[1]
  if(!id){get('status').textContent='Έλεγξε τον σύνδεσμο.';return}
  get('status').textContent='Έλεγχος…'
  const r=await chrome.runtime.sendMessage({check:id}).catch(()=>null)
  if(r?.history)await store.set({['paused'+id]:false})
  get('status').textContent=r?.history?'Η παρακολούθηση ενεργοποιήθηκε.':'Δεν βρέθηκε ενεργή τιμή ή δεν απαντά το n8n.'
}
get('connect').onclick=async()=>{
  const token=get('token').value.trim()
  get('connect').disabled=true
  try{
    const updates=await telegram(token,'getUpdates',{limit:100})
    const chat=updates.find(u=>u.message?.chat.type==='private'&&u.message.text===code)?.message.chat.id
    if(!chat)throw Error()
    await telegram(token,'sendMessage',{chat_id:chat,text:'✅ VintedRadar • Οι ειδοποιήσεις ενεργοποιήθηκαν.'})
    await store.set({telegram:{token,chat}})
    get('token').value=''
  }catch{get('connection').textContent='Έλεγξε το token και στείλε τον τρέχοντα κωδικό στο νέο bot.'}
  finally{get('connect').disabled=false}
}
get('disconnect').onclick=async()=>{
  await store.remove(['telegram',...Object.keys(await store.get(null)).filter(k=>k.startsWith('alert'))])
  location.reload()
}
chrome.storage.onChanged.addListener(render)
render()
