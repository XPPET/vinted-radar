const get=id=>document.getElementById(id)
const store=chrome.storage.local
const code=sessionStorage.pairCode ||= 'radar-'+crypto.randomUUID().slice(0,12)
get('code').textContent=code
async function render(){
  const data=await store.get(null)
  if(data.telegram || !get('connection').textContent)get('connection').textContent=data.telegram?'✅ Συνδεδεμένο • Σε αναμονή: '+Object.keys(data).filter(k=>k.startsWith('alert')).length:'Χωρίς σύνδεση'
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
  const token=get('token').value.replace(/\s/g,'')
  const status=get('connection')
  status.replaceChildren()
  if(!/^\d+:[\w-]+$/.test(token)){
    status.textContent='Λείπει το πλήρες token. Αντίγραψε από το BotFather μόνο το κείμενο σε μορφή αριθμοί:κλειδί.'
    return
  }
  status.textContent='Έλεγχος Telegram…'
  get('connect').disabled=true
  let step='getMe'
  try{
    const bot=await telegram(token,'getMe',{})
    step='getUpdates'
    const updates=await telegram(token,'getUpdates',{limit:100})
    const chat=updates.find(u=>u.message?.chat.type==='private'&&
      u.message.text?.trim().replace(/^\/start\s+/,'')===code)?.message.chat.id
    if(!chat){
      const link=document.createElement('a')
      link.href='https://t.me/'+bot.username+'?start='+code
      link.target='_blank'
      link.rel='noopener noreferrer'
      link.textContent='Άνοιξε το @'+bot.username
      status.replaceChildren('Το token είναι σωστό. Δεν βρέθηκε ο κωδικός. ',link,
        ' και πάτησε Start ή στείλε από το κινητό τον κωδικό που βλέπεις παρακάτω. Μετά πάτησε ξανά «Σύνδεση και δοκιμή».')
      return
    }
    step='sendMessage'
    await telegram(token,'sendMessage',{chat_id:chat,text:'✅ VintedRadar • Οι ειδοποιήσεις ενεργοποιήθηκαν.'})
    step='store'
    await store.set({telegram:{token,chat}})
    sessionStorage.removeItem('pairCode')
    get('token').value=''
    await render()
  }catch(e){
    const errors={401:'Το Telegram απέρριψε το token. Αντίγραψέ το ξανά από το BotFather.',
      404:'Το Telegram δεν αναγνωρίζει αυτό το token.',
      409:'Άλλη εφαρμογή ή webhook χρησιμοποιεί αυτό το bot. Χρησιμοποίησε ξεχωριστό bot.',
      403:'Το bot δεν μπορεί να στείλει μήνυμα. Έλεγξε αν το έχεις μπλοκάρει.',
      429:'Πάρα πολλές προσπάθειες. Περίμενε λίγο και δοκίμασε ξανά.'}
    status.textContent=errors[e.apiCode]||('Αποτυχία στο '+step+' ('+(e.apiCode||'σύνδεση ή τοπική αποθήκευση')+').')
  }
  finally{get('connect').disabled=false}
}
get('disconnect').onclick=async()=>{
  await store.remove(['telegram',...Object.keys(await store.get(null)).filter(k=>k.startsWith('alert'))])
  location.reload()
}
chrome.storage.onChanged.addListener(render)
render()
