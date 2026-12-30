function readListing() {
  const match = location.href.match(/^https:\/\/(?:www\.)?vinted\.gr\/items\/(\d+)(?:[-/?#]|$)/)
  if (!match) return null
  const id = match[1]
  function price(value) {
    const s = String(value).trim().replace(',', '.')
    if (/^\d+(\.\d{1,2})?$/.test(s)) return Math.round(Number(s)*100)
  }
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.textContent)
      for (const product of [].concat(data['@graph'] || data)) {
        if (product['@type'] !== 'Product') continue
        const offer = [].concat(product.offers)[0]
        if (offer?.priceCurrency === 'EUR' && price(offer.price))
          return {id,cents:price(offer.price)}
      }
    } catch {}
  }
  const meta = key => document.querySelector('meta[property="product:price:'+key+'"]')?.content
  return {id,cents:meta('currency')==='EUR' ? price(meta('amount')) : undefined}
}
