import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const load=(file,arg)=>new Function('$input',arg,readFileSync(file,'utf8'))
const validate=load('validate.js','unused')
const track=load('track.js','$getWorkflowStaticData')
const state={}
function run(cents,id='123'){
  const [item]=validate({first:()=>({json:{body:{id,cents}}})})
  return track({first:()=>item},()=>state)[0].json
}
assert.equal(run(8500).drop,false)
assert.equal(run(8500).history.length,1)
assert.equal(run(4500).discount,47.1)
assert.equal(run(4600).low,4500)
assert.equal(run(4550).drop,true)
assert.equal(run(300,'456').first,300)
for(const n of [0,-5,1.3,'4',Infinity]) assert.throws(()=>run(n))
assert.throws(()=>run(500,'__proto__'))
for(let i=1;i<=110;i++) run(i)
assert.equal(run(111).history.length,100)
const read=new Function('location','document',readFileSync('extension/read.js','utf8')+';return readListing()')
const doc={querySelectorAll:()=>[{textContent:'bad'},{textContent:JSON.stringify({'@type':'Product',offers:{priceCurrency:'EUR',price:'12,50'}})}]}
assert.deepEqual(read({href:'https://www.vinted.gr/items/345-jeans'},doc),{id:'345',cents:1250})
assert.equal(read({href:'https://example.org/items/345'},doc),null)
const {extract,dropText}=new Function(readFileSync('extension/monitor.js','utf8')+';return {extract,dropText}')()
assert.equal(extract('<div data-testid="item-price"><p>9,00 €</p></div><button>10,15 €</button>','1'),900)
assert.throws(()=>extract('<button>10,15 €</button>','1'))
assert.match(dropText({id:'1',history:[{cents:1000},{cents:900}]}),/€10.00 → €9.00/)
console.log('Price tracking and extraction checks passed')
