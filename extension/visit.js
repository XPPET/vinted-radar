const listing = readListing()
if (listing?.cents) chrome.runtime.sendMessage(listing)
