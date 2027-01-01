const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright')
const base='http://127.0.0.1:4189',env={...process.env,PORT:'4189',ADMIN_KEY:'test',DB:':memory:'}
const server=spawn(process.execPath,['server.mjs'],{env})
const details={first:'Test',last:'Demo',phone:'123456789',email:'demo@example.org',notes:'',consent:true}
async function post(name,p,key=''){
let r=await fetch(base+'/api/'+name,{method:'POST',headers:{'content-type':'application/json','x-key':key},body:JSON.stringify(p)})
return await r.json()}
server.stdout.once('data',async()=>{
let browser
try{
let p={day:'2032-01-01',time:'19:00',adults:2,kids:0,ids:['A01']}
for(let day of ['2032-01-01','2032-01-02','2032-01-03','2032-01-04','2032-01-05','2032-01-06','2032-01-07']){
 const dow=new Date(day+'T12:00Z').getUTCDay()
 let q={...p,day}
 const {slots}=await post('slots',q)
 assert.equal(slots.length,dow===2?0:dow===0?19:11)
 if(dow!==2){assert.equal(slots.at(-1),'20:30');assert.equal(slots[0],'11:30');assert(slots.includes('13:00')&&slots.includes('17:30'));assert.equal(slots.includes('13:30'),dow===0)}
 for(let time of ['21:00',...(dow===0?[]:['14:00','16:00']),...(dow===2?['19:00']:[])])assert((await post('hold',{...q,time})).error)
}
console.log('Server: 7 days and invalid reservation attempts OK')
let holds=await Promise.all(Array.from({length:6},()=>post('hold',p)))
assert.equal(holds.filter(a=>a.token).length,1)
p.token=holds.find(a=>a.token).token;p.details=details
let book=await post('book',p);assert(book.id);assert.equal((await post('book',p)).id,book.id)
let q={...p,token:undefined,time:'18:30'}
assert.equal((await post('slots',q)).states.A01,'Reserviert')
assert.equal((await post('slots',{...q,time:'17:00'})).states.A01,undefined)
assert((await post('admin',p)).error)
await post('cancel',p);assert.equal((await post('slots',q)).states.A01,undefined)
console.log('Hold, overlap, idempotency, access, cancellation OK')
browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
let page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
page.setDefaultTimeout(7500)
let errors=[];page.on('pageerror',e=>errors.push(e.message))
await page.goto(base);await page.waitForSelector('#when span')
await page.waitForSelector('#access button',{state:'attached'});await page.fill('#date','2032-01-01');await page.waitForTimeout(500);await page.tap('#suggest');await page.tap('#next')
for(let [k,v] of Object.entries(details))if(typeof v==='string')await page.fill('[name='+k+']',v)
await page.check('[name=consent]');await page.tap('form button');await page.tap('#content .cta')
await page.waitForSelector('input[readonly]')
let url=await page.inputValue('input[readonly]')
await page.goto(base+'/admin.html');await page.fill('#login input','test');await page.click('#login button');await page.waitForSelector('#day')
await page.fill('#day','2032-01-01');await page.dispatchEvent('#day','change')
await page.waitForSelector('article')
await page.goto(url);await page.click('dialog .cta');await page.waitForSelector('#toast')
let fallback=await browser.newPage();await fallback.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl'?null:orig.call(this,t,...a)}});await fallback.goto(base);await fallback.waitForSelector('#access button');assert(await fallback.locator('.noGL').count());await fallback.click('#access button');assert((await fallback.innerText('#picked')).includes('A01'));assert.deepEqual(errors,[]);console.log('Mobile form, staff list, cancellation link OK')
}finally{await browser?.close();server.kill()}
})




