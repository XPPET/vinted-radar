function extract(html,id){
  for(const [,raw] of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
    let data
    try{data=JSON.parse(raw)}catch{continue}
    for(const p of [].concat(data?.['@graph']||data)){
      const o=[].concat(p?.offers)[0]
      if(p?.['@type']!=='Product'||o?.priceCurrency!=='EUR')continue
      if(o.url && String(o.url).match(/\/items\/(\d+)/)?.[1]!==id)continue
      if(o.availability && !/(^|\/)InStock$/.test(o.availability))throw Error('Unavailable')
      const value=String(o.price).replace(',','.')
      if(/^\d+(\.\d{1,2})?$/.test(value)&&Number(value)>0)return Math.round(Number(value)*100)
    }
  }
  const amount=html.match(/data-testid="item-price"[^>]*>\s*<p[^>]*>\s*(\d+(?:[,.]\d{2})?)(?:\s|&nbsp;)*€<\/p>/)?.[1]
  if(amount)return Math.round(Number(amount.replace(',','.'))*100)
  throw Error('No current EUR offer')
}
function dropText({id,history}){
  const [before,after]=history.slice(-2).map(p=>p.cents)
  return '📉 VintedRadar • Μείωση τιμής\n€'+(before/100).toFixed(2)+' → €'+(after/100).toFixed(2)+
    ' (−'+((before-after)*100/before).toFixed(1)+'%)\nhttps://www.vinted.gr/items/'+id
}
async function telegram(token,method,body){
  if(!/^\d+:[\w-]+$/.test(token))throw Error()
  const r=await fetch('https://api.telegram.org/bot'+token+'/'+method,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
    redirect:'error',signal:AbortSignal.timeout(10000)})
  const data=await r.json()
  if(!data.ok)throw Object.assign(Error('Telegram API'),{apiCode:data.error_code||r.status})
  return data.result
}
