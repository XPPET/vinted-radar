const {id,cents} = $input.first().json
const state = $getWorkflowStaticData('global')
const key = 'item_' + id
const item = state[key] ?? {first:cents,low:cents,history:[]}
const previous = item.history.at(-1)?.cents
const drop = previous > cents
const record = cents < item.low
if (previous !== cents) {
  item.low = Math.min(item.low,cents)
  item.history = [...item.history.slice(-99),{at:new Date().toISOString(),cents}]
  state[key] = item
}
return [{json:{id,...item,drop,record,discount:Math.round(1000*(1-cents/item.first))/10}}]
