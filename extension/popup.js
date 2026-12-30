const el = s=>document.querySelector(s)
const money = n=>'€'+(n/100).toFixed(2)
function show({history,first,low,discount}) {
  el('h2').textContent = money(history.at(-1).cents)+'   ·   '+(discount>0?'−':discount<0?'+':'')+Math.abs(discount)+'%'
  el('b').textContent = 'First '+money(first)+'   /   Lowest '+money(low)
  const canvas = el('canvas')
  canvas.hidden = history.length<2
  const ctx = canvas.getContext('2d')
  const prices = history.map(p=>p.cents)
  const high = Math.max(...prices)
  ctx.clearRect(0,0,620,160)
  ctx.beginPath()
  ctx.strokeStyle='#abf8bc'
  ctx.lineWidth=5
  prices.forEach((p,i)=>ctx.lineTo(5+i*610/Math.max(1,prices.length-1),8+144*(high-p)/(high-low||1)))
  ctx.stroke()
  el('pre').textContent = history.slice().reverse().map(p=>new Date(p.at).toLocaleString()+'   '+money(p.cents)).join('\n')
}
async function start(){
  const [tab] = await chrome.tabs.query({active:true,currentWindow:true})
  const data = await chrome.storage.local.get(null)
  if(!/^https:\/\/(www\.)?vinted\.gr\/items\/\d+/.test(tab.url||'')){
    el('p').textContent='Open a Vinted Greece listing to record a price.'
    for(const {id,history} of Object.values(data).filter(x=>x?.history)){
      const a=document.createElement('a')
      a.href='https://www.vinted.gr/items/'+id
      a.target='_blank'
      a.textContent='#'+id+'  ·  '+money(history.at(-1).cents)
      el('section').append(a)
    }
    return
  }
  const [{result}] = await chrome.scripting.executeScript({target:{tabId:tab.id},func:readListing})
  const {id,cents} = result
  el('form').hidden=false
  if(data[id]) show(data[id])
  async function save(value){
    el('p').textContent='Saving…'
    const r=await chrome.runtime.sendMessage({id,cents:value}).catch(()=>null)
    if(!r?.history){el('p').textContent='Save failed. Check price and local n8n.';return}
    show(r)
    el('p').textContent='Synced  /  #'+id
  }
  el('form').onsubmit=e=>{
    e.preventDefault()
    save(Math.round(Number(el('input').value.replace(',','.'))*100))
  }
  if(cents){
    el('input').value=(cents/100).toFixed(2)
    await save(cents)
  }else el('p').textContent='Enter the listing price in EUR.'
}
el('#options').onclick=()=>chrome.runtime.openOptionsPage()
start().catch(()=>el('p').textContent='Reload the listing and try again.')
