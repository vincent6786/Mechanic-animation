// Behaviour test of the home page and the lab frame in a real browser.
//   NODE_PATH=$(npm root -g) node test-portal.cjs [part …]      needs Playwright with Chromium
// Parts: map, library, frame, links, phone, calm. Without arguments all of them run at the same time.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2'}
const server=http.createServer((q,r)=>{
 const f=path.join(__dirname,'public',decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/,'/index.html'))
 fs.readFile(f,(e,d)=>e?r.writeHead(404).end():r.writeHead(200,{'content-type':types[path.extname(f)]??'application/octet-stream'}).end(d))
})
const hash=p=>p.evaluate(()=>location.hash)
const lab=async(p,name)=>{
 await p.waitForFunction(n=>document.title.startsWith(n)&&document.querySelector('#loading').hidden,name,{timeout:45000})
}
const parts={
 // Every system opens inside the aircraft, shows its picture, labels and working links, and closes again.
 async map({p}){
  assert.equal(await p.locator('.pin').count(),8)
  for(const id of await p.$$eval('#rail [data-system]',all=>all.map(b=>b.dataset.system).filter(Boolean))){
   await p.click('#rail [data-system='+id+']')
   await p.waitForFunction(id=>document.querySelector('#shot-'+id+'.on')&&document.querySelector('.ready'),id)
   assert.equal(await p.isVisible('#lead'),false)
   const links=await p.$$eval('#about li a,.note',all=>all.map(a=>a.hash))
   assert(links.length>2,id)
   // A link may only name a lab and a view that exist.
   for(const l of links)assert(await p.evaluate(l=>{const [id,t]=l.slice(5).split('/');return !!byId(id)&&(!t||validTopic(byId(id),t))},l),l)
   await p.waitForTimeout(1150)
   const over=await p.$$eval('.note:not([hidden]) span',all=>{const r=all.map(x=>x.getBoundingClientRect());return r.some((a,i)=>r.some((b,j)=>j>i&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom))})
   assert(!over,id+': labels overlap')
  }
  await p.keyboard.press('Escape')
  assert(await p.isVisible('#lead'))
  await p.locator('.pin[data-system=fuel]').focus()
  await p.keyboard.press('Enter')
  assert(await p.isVisible('#about'))
  // The markers are gone, so the keyboard continues in the row of systems.
  assert.equal(await p.evaluate(()=>document.activeElement.closest('#rail')&&document.activeElement.dataset.system),'fuel')
  await p.waitForFunction(()=>[...document.querySelectorAll('.pin')].every(b=>getComputedStyle(b).visibility==='hidden'))
  assert.match(await p.textContent('#about'),/tank/)
  await p.click('#whole')
  assert(await p.isVisible('#lead'))
  // The tour moves on by itself and stops when the reader takes over.
  await p.click('#tour')
  await p.waitForSelector('[data-system=engine][aria-pressed=true]')
  await p.waitForSelector('[data-system=propeller][aria-pressed=true]',{timeout:9000})
  await p.click('#rail [data-system=brakes]')
  assert.equal(await p.getAttribute('#tour','aria-pressed'),'false')
  await p.click('#tour')
  await p.mouse.move(700,300)
  await p.mouse.wheel(0,200)
  await p.waitForSelector('#tour[aria-pressed=false]')
 },
 async library({p}){
  assert.equal(await p.locator('.card').count(),20)
  assert.equal(await p.locator('.group').count(),4)
  await p.keyboard.press('/')
  await p.keyboard.type('gascolator')
  assert.deepEqual(await p.$$eval('.card h3',a=>a.map(x=>x.textContent)),['Fuel & Injection'])
  await p.keyboard.press('Escape')
  await p.fill('#search','valve train')
  assert.deepEqual(await p.$$eval('.views.hit a',all=>all.map(a=>a.hash)),['#lab/drive/train'])
  await p.fill('#search','')
  await p.click('#filters button:nth-child(5)')
  assert.equal(await p.locator('.card').count(),4)
  await p.click('#filters button:nth-child(1)')
  await p.click('#list')
  assert.equal(await p.getAttribute('#cards','class'),'list')
  await p.click('.card:nth-of-type(1) .save')
  assert.equal(await p.textContent('#savedCount'),'1')
  await p.reload()
  assert.equal(await p.getAttribute('#cards','class'),'list')
  await p.click('nav [data-page=saved]')
  await p.waitForFunction(()=>document.querySelectorAll('.card').length===1)
  await p.click('.save')
  assert.match(await p.textContent('#cards'),/No saved systems yet/)
  await p.click('nav [data-page=resources]')
  assert.equal(await p.locator('.file').count(),20)
  assert.equal(await p.locator('#movies button').count(),4)
  await p.click('#movies button')
  assert(await p.isVisible('#movie video'))
  await p.click('#movie [data-dismiss]')
  // Damaged stored data must not empty the page.
  for(const [saved,seen] of [['{}','{"oil":null}'],['5','{"oil":[1,5]}'],['"oil"','"x"'],['["oil","none"]','[]']]){
   await p.evaluate(([a,b])=>{localStorage.setItem('da40:saved',a);localStorage.setItem('da40:seen',b);location.hash=''},[saved,seen])
   await p.reload()
   assert.equal(await p.locator('.card').count(),20)
  }
  assert.equal(await p.textContent('#savedCount'),'1')
 },
 async frame({p,base}){
  await p.goto(base+'#lab/oil/pump')
  await lab(p,'Oil System')
  const inside=p.frameLocator('#stage iframe')
  // The lab opened at the view in the address. Its own tabs update the address.
  assert.equal(await p.evaluate(()=>document.querySelector('iframe').contentWindow.location.hash),'#pump')
  await inside.getByRole('button',{name:'Bypass',exact:true}).first().click()
  await p.waitForFunction(()=>location.hash==='#lab/oil/valve')
  // The keys for the neighbour labs rest while the guide of the lab is open.
  await inside.getByRole('button',{name:/guide|about/i}).first().click()
  await inside.locator('dialog[open]').press(']')
  assert.equal(await hash(p),'#lab/oil/valve')
  await inside.locator('dialog[open]').press('Escape')
  // Another view of the same lab adds one step to the browser history, not two.
  const steps=await p.evaluate(()=>window.history.length)
  await p.click('#jump')
  await p.click('#choices .views a[href="#lab/oil/pump"]')
  await p.waitForFunction(()=>document.querySelector('iframe').contentWindow.location.hash==='#pump')
  assert.equal(await p.evaluate(()=>window.history.length),steps+1)
  // Shortcuts work while the lab has the keyboard.
  await inside.locator('body').press('/')
  await p.waitForSelector('#switcher[open]')
  await p.keyboard.type('caliper')
  assert.equal(await p.getAttribute('#choices a','href'),'#lab/brakes')
  await p.fill('#find','taxi')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Enter')
  await lab(p,'Brake System')
  assert.equal(await hash(p),'#lab/brakes/taxi')
  await p.click('#next')
  await lab(p,'Cabin Heat')
  await p.locator('body').press('[')
  await lab(p,'Brake System')
  await p.click('#related a')
  await lab(p,'Flight Controls')
  await p.click('#fav')
  assert.equal(await p.getAttribute('#fav','aria-pressed'),'true')
  await p.click('#return')
  await p.waitForFunction(()=>!document.querySelector('iframe'))
  assert.equal(await p.evaluate(()=>document.activeElement.hash),'#lab/controls')
  assert.match(await p.textContent('#resume'),/Flight Controls/)
  assert.match(await p.textContent('#progress'),/4 of 20/)
  await p.click('#help')
  await p.click('#forget')
  assert.equal(await p.isVisible('#resume'),false)
 },
 // Unknown addresses fall back, Back works, lessons keep their case number.
 async links({p,base}){
  await p.goto(base+'#lab/aero/spin/2')
  await lab(p,'Aerodynamics')
  assert.equal(await hash(p),'#lab/aero/spin/2')
  await p.goto(base+'#lab/nav/ils')
  await lab(p,'Instrument')
  assert.equal(await hash(p),'#lab/nav/ils')
  await p.goto(base+'#lab/fuel/nonsense')
  await lab(p,'Fuel')
  assert.equal(await p.evaluate(()=>document.querySelector('iframe').contentWindow.location.hash),'')
  await p.goto(base+'#lab/unknown')
  await p.waitForSelector('#home:not([hidden])')
  await p.goBack()
  await lab(p,'Fuel')
  await p.goto(base+'#lab/cabin')
  await lab(p,'Cabin Heat')
  assert.equal(await hash(p),'#lab/cabin','the cabin page finds its sister page through this exact address')
 },
 async phone({p}){
  const wide=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
  assert.equal(await wide(),0)
  // Nothing in the header leaves the screen, and markers keep the distance a finger needs.
  for(const width of [412,390,360]){
   await p.setViewportSize({width,height:740})
   await p.waitForTimeout(300)
   assert(await p.$$eval('header a,header button,header label',all=>all.every(e=>e.getBoundingClientRect().right<=innerWidth-8)),width+': header too wide')
   assert(await p.$$eval('.pin',all=>{const c=all.map(e=>e.getBoundingClientRect()).map(r=>[r.x+r.width/2,r.y+r.height/2]);return c.every((a,i)=>c.every((b,j)=>i===j||Math.hypot(a[0]-b[0],a[1]-b[1])>34))}),width+': markers too close')
  }
  await p.tap('#help')
  assert(await p.isVisible('#forget'))
  await p.click('#guide [data-dismiss]')
  await p.tap('#rail [data-system=fuel]')
  await p.waitForSelector('.ready')
  assert.equal(await wide(),0)
  await p.tap('.note span')
  await p.waitForSelector('#stage iframe')
  assert.match(await hash(p),/^#lab\/fuel/)
  await p.tap('#jump')
  assert(await p.isVisible('#switcher'))
  await p.tap('#choices .views a')
  assert.equal(await wide(),0)
 },
 // Reduced motion: no tour by itself, nothing slides, everything still opens.
 async calm({p}){
  await p.waitForTimeout(3400)
  assert(await p.isVisible('#lead'))
  await p.click('.pin[data-system=engine]')
  await p.waitForSelector('.ready')
  assert.equal(await p.$eval('#frame',e=>getComputedStyle(e).transitionDuration),'0s')
  assert.equal(await p.$eval('#runs path',e=>getComputedStyle(e).animationName).catch(()=>'none'),'none')
 }
}
;(async()=>{
 const names=process.argv.slice(2).length?process.argv.slice(2):Object.keys(parts)
 await new Promise(r=>server.listen(0,r))
 const base='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch()
 const results=await Promise.allSettled(names.map(async n=>{
  const context=await browser.newContext(n==='phone'?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1440,height:900},reducedMotion:n==='calm'?'reduce':'no-preference'})
  const p=await context.newPage(),errors=[]
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>399&&!r.url().includes('favicon'))errors.push(r.status()+' '+r.url())})
  if(n!=='calm')await context.addInitScript(()=>{if(parent===window&&!localStorage.getItem('da40:toured'))localStorage.setItem('da40:toured','1')})
  await p.goto(base)
  await parts[n]({p,base})
  assert.deepEqual(errors,[])
  await context.close()
 }))
 await browser.close()
 server.close()
 results.forEach((r,i)=>console.log(names[i],r.status==='fulfilled'?'passed':'FAILED '+(r.reason.stack??r.reason).split('\n').slice(0,6).join('\n  ')))
 process.exitCode=results.some(r=>r.status==='rejected')?1:0
})()
