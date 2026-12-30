const {id,cents} = $input.first().json.body ?? {}
if (typeof id !== 'string' || !/^\d{1,15}$/.test(id) ||
    !Number.isSafeInteger(cents) || cents < 1 || cents > 100000000) {
  throw Error('Expected a Vinted listing ID and a positive EUR price in cents')
}
return [{json:{id,cents}}]
