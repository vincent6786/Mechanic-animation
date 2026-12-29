// Behaviour test of the home page and the lab frame in a real browser.
//   NODE_PATH=$(npm root -g) node test-portal.cjs [part …]      needs Playwright with Chromium
// Parts: map, library, numbers, landing, flight, frame, links, names, phone, sandbox, signals, calm. Without arguments all of them run at the same time.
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
  assert.equal(await p.locator('.card').count(),21)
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
  assert.equal(await p.locator('.file').count(),21)
  assert.equal(await p.locator('#movies button').count(),4)
  await p.click('#movies button')
  assert(await p.isVisible('#movie video'))
  await p.click('#movie [data-dismiss]')
  // Damaged stored data must not empty the page.
  for(const [saved,seen] of [['{}','{"oil":null}'],['5','{"oil":[1,5]}'],['"oil"','"x"'],['["oil","none"]','[]']]){
   await p.evaluate(([a,b])=>{localStorage.setItem('da40:saved',a);localStorage.setItem('da40:seen',b);location.hash=''},[saved,seen])
   await p.reload()
   assert.equal(await p.locator('.card').count(),21)
  }
  assert.equal(await p.textContent('#savedCount'),'1')
 },
 // The panel beside a lab, the page with all numbers and the data behind both.
 async numbers({p,base}){
  const wrong=await p.evaluate(()=>{
   const out=[],colours=['','red','yellow','green','white','both']
   for(const s of systems){
    const f=sheets[s.id]
    if(!f||!kinds.some(([k])=>f[k].length)){out.push(s.id+': nothing');continue}
    for(const [k] of kinds)for(const [title,source,items,memory] of f[k]){
     const at=s.id+' '+title
     if(!title||source?.length!==2||!/^(p\.\d|p\.[A-Z0-9]|p\.iv|the |software |[0-9-]+ p\.)/.test(source[1])||!(items?.rows??items)?.length)out.push(at+': title, source or content')
     if(memory&&(k!=='fails'||!(memory<=items.length)))out.push(at+': memory items')
     if(items.rows){
      if(items.rows.some(r=>r.length!==items.head.length||r.slice(1).some(v=>!Number.isFinite(v)&&!/^([+−]?[\d,.]{1,5}°?|[\d.]+–[\d.]+|full)$/.test(v))))out.push(at+': table')
      continue
     }
     for(const i of items){
      if(Array.isArray(i)!==Array.isArray(items[0]))out.push(at+': rows and steps mixed')
      if(!Array.isArray(i)){if(typeof i!=='string'||!i||k==='limits')out.push(at+': step');continue}
      const c=i[2]
      if(typeof i[0]!=='string'||typeof i[1]!=='string')out.push(at+': row')
      if(c&&(c.length%2!==1||c.some((v,n)=>n%2?!colours.includes(v):!Number.isFinite(v)||n>1&&v<=c[n-2])))out.push(at+': scale '+i[0])
     }
    }
   }
   return [...out,...Object.keys(sheets).filter(id=>!byId(id)).map(id=>id+': no such lab')]
  })
  assert.deepEqual(wrong,[])
  // Beside the lab.
  await p.goto(base+'#lab/oil')
  await lab(p,'Oil System')
  assert.equal(await p.isVisible('#sheet'),false)
  const width=()=>p.evaluate(()=>document.querySelector('#stage iframe').getBoundingClientRect().width)
  const full=await width()
  await p.click('#facts')
  assert.equal(await p.getAttribute('#facts','aria-expanded'),'true')
  assert(full-await width()>300,'the lab makes room')
  assert.match(await p.textContent('#sheet'),/at least 4 qt[\s\S]*UNVERIFIED — check[\s\S]*Low oil pressure/)
  assert.equal(await p.evaluate(()=>document.activeElement.id),'sheetTitle')
  assert.match(await p.getAttribute('#sheet .scale','aria-label'),/up to 25 red, 25 to 55 yellow, 55 to 95 green, 95 to 98 yellow, above 98 red/)
  // A test covers the text without moving it. The keyboard goes on to the next cover.
  const places=()=>p.$$eval('#sheet dd,#sheet li',all=>all.map(e=>Math.round(e.getBoundingClientRect().top)))
  const before=await places()
  await p.click('#sheet .quiz')
  const n=await p.locator('#sheet .cover').count()
  assert(n>7&&n===before.length,'everything is covered: '+n)
  assert.deepEqual(await places(),before)
  assert.equal(await p.getAttribute('#sheet .cover','aria-label'),'Show VFR flight')
  await p.focus('#sheet .cover')
  await p.keyboard.press('Enter')
  assert.equal(await p.locator('#sheet .cover').count(),n-1)
  assert.equal(await p.textContent('#sheet dd'),'at least 4 qt')
  assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Show IFR flight')
  await p.click('#sheet .quiz')
  assert.equal(await p.locator('#sheet .cover').count(),0)
  // The next lab brings its own numbers. Escape and N work from the page and from the lab.
  await p.click('#next')
  await lab(p,'Engine Cooling')
  assert.match(await p.textContent('#sheet'),/Cylinder head/)
  await p.focus('#sheetTitle')
  await p.keyboard.press('Escape')
  assert.equal(await p.isVisible('#sheet'),false)
  assert.equal(await p.evaluate(()=>document.activeElement.id),'facts')
  await p.frames()[1].evaluate(()=>{document.body.tabIndex=-1;document.body.focus()})
  await p.keyboard.press('n')
  assert(await p.isVisible('#sheet'))
  // On one page, each list once.
  await p.click('#sheet .end a')
  await p.waitForSelector('#all article')
  assert.equal(await p.isVisible('#catalog'),false)
  const titles=await p.$$eval('#all h4',all=>all.map(e=>e.textContent))
  assert.equal(titles.filter(t=>t.startsWith('Engine stops, propeller turns')).length,1)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.fill('#search','175')
  assert.deepEqual([...new Set(await p.$$eval('#all article h3',all=>all.map(e=>e.textContent)))],['Dual Magnetos'])
  await p.fill('#search','zzz')
  assert.match(await p.textContent('#all'),/No matching/)
  await p.fill('#search','')
  await p.click('#numbers .quiz')
  assert(await p.locator('#all .cover').count()>200)
  await p.click('#numbers .quiz')
  // Speeds by mass and pitch and power stand in tables that the exercise covers cell by cell. Each appears once.
  await p.click('[data-part=limits]')
  assert.equal(await p.locator('#all .fails').count(),0)
  const tables=await p.$$eval('#all .facts',all=>all.filter(e=>e.querySelector('table')).map(e=>[e.querySelector('h4').textContent,[...e.querySelectorAll('tbody tr:last-child td')].map(c=>c.textContent).join(' ')]))
  assert.deepEqual(tables,[['Pitch and power','−2.5° 2,700 16 73'],['Speeds in KIAS for your mass','59 66 72 74']])
  // The memory items: 15 lists in the order of the index, each with its dashed line. The address opens them directly.
  await p.goto(base+'?memory#numbers/memory')
  await p.waitForSelector('#all hr')
  const lists=await p.$$eval('#all .facts',all=>all.map(e=>[+e.querySelector('.source').textContent.match(/check p\.(\d+)/)[1],e.querySelectorAll('hr').length]))
  assert.deepEqual(lists.map(([page])=>page),[6,7,8,18,21,22,23,24,25,26,27,30,31,34,40])
  assert(lists.every(([,lines])=>lines===1))
  assert.equal(await p.getAttribute('[data-part=memory]','aria-pressed'),'true')
  await p.click('#numbers .quiz')
  assert.equal(await p.getAttribute('#all .facts ol+hr+ol .cover','aria-label'),'Show step 4')
  await p.click('#numbers .quiz')
  await p.click('[data-part=fails]')
  assert.equal(await p.evaluate(()=>location.hash),'#numbers/fails')
  await p.click('#all a[href="#lab/oil"]')
  await lab(p,'Oil System')
  await p.click('#return')
  await p.waitForFunction(()=>document.querySelector('[data-part=fails]')?.getAttribute('aria-pressed')==='true')
  await p.click('nav [data-page=numbers]')
  await p.waitForFunction(()=>location.hash==='#numbers'&&document.querySelector('[data-part=all]').getAttribute('aria-pressed')==='true')
  await p.click('#all a[href="#lab/fuel"]')
  await lab(p,'Fuel & Injection')
  assert(await p.isVisible('#sheet'),'the panel stays open from lab to lab')
  await p.click('#return')
  await p.waitForFunction(()=>location.hash==='#numbers'&&document.activeElement.hash==='#lab/fuel')
  // Without its data, for example after a typing error in numbers.js, the site hides the panel and works as before.
  await p.route('**/numbers.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await p.goto(base+'?again#lab/oil')
  await lab(p,'Oil System')
  assert.equal(await p.isVisible('#facts'),false)
  await p.click('#return')
  assert.equal(await p.locator('.card').count(),21)
  assert.equal(await p.isVisible('[data-page=numbers]'),false)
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
  // The switcher closes when the new view is on its way.
  await p.waitForSelector('#switcher',{state:'hidden'})
  await p.waitForFunction(()=>document.querySelector('iframe').contentWindow.location.hash==='#pump')
  assert.equal(await p.evaluate(()=>window.history.length),steps+1)
  // Shortcuts work while the lab has the keyboard.
  await inside.locator('body').press('/')
  await p.waitForSelector('#switcher[open]')
  await p.keyboard.type('caliper')
  assert.equal(await p.getAttribute('#choices a','href'),'#lab/brakes')
  await p.fill('#find','brake system taxi')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Enter')
  await lab(p,'Brake System')
  assert.equal(await hash(p),'#lab/brakes/taxi')
  // A late report of the old view does not replace an address that was chosen after it.
  await p.evaluate(()=>{
   location.hash='lab/oil/pump'
   window.dispatchEvent(new MessageEvent('message',{origin:location.origin,source:document.querySelector('iframe').contentWindow,data:{view:'park'}}))
  })
  await lab(p,'Oil System')
  assert.equal(await hash(p),'#lab/oil/pump')
  await p.goBack()
  await lab(p,'Brake System')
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
  assert.match(await p.textContent('#progress'),/4 of 21/)
  await p.click('#help')
  await p.click('#forget')
  assert.equal(await p.isVisible('#resume'),false)
 },
 async landing({p,base}){
  await p.goto(base+'#lab/landing/pack')
  await lab(p,'Landing Gear')
  const frame=p.frameLocator('#stage iframe')
  await frame.locator('[data-view="pack"][aria-pressed="true"]').waitFor()
  await frame.locator('#split').click()
  assert.equal(await frame.locator('#split').getAttribute('aria-pressed'),'true')
  await frame.locator('[data-view="main"]').click()
  await p.waitForURL('**/#lab/landing/main')
  await p.goto(base+'#lab/landing/brake')
  await frame.locator('[data-view="brake"][aria-pressed="true"]').waitFor()
  await frame.locator('[data-case="park"]').click()
  const pressure=async()=> (await frame.locator('#pressure').textContent()).split(/\s+/).join(' ')
  for(const id of ['both','lock','feet'])await frame.locator('#'+id).click()
  assert.equal(await pressure(),'L 100% R 100%')
  await frame.locator('#release').click()
  assert.equal(await pressure(),'L 0% R 0%')
  await frame.locator('#fault').selectOption('upstream')
  await frame.locator('[data-seat="1"]').click()
  await frame.locator('#both').click()
  assert.equal(await pressure(),'L 0% R 100%')
  await frame.locator('[data-seat="0"]').click()
  await frame.locator('#both').click()
  assert.equal(await pressure(),'L 100% R 100%')
  await frame.locator('#fault').selectOption('leak')
  assert.equal(await pressure(),'L 0% R 100%')
  await frame.locator('[data-case="land"]').click()
  await frame.locator('[data-time="1.65"]').click()
  assert.equal(await frame.locator('#phase').textContent(),'Mains in contact')
  await frame.locator('[data-time="3.4"]').click()
  assert.equal(await frame.locator('#phase').textContent(),'Rollout')
 },
 // One flight: the steps lead through the labs, and the panel beside the lab says what to try.
 async flight({p,base}){
  await p.goto(base+'#flight')
  // No step was left out because its lab or view has another name now, and every step is complete.
  const steps=await p.evaluate(()=>legs.length)
  assert(steps>50)
  assert.equal(steps,await p.evaluate(()=>window.trip.phases.reduce((n,x)=>n+x.steps.length,0)))
  assert.equal(await p.locator('#phases li').count(),steps)
  assert.deepEqual(await p.evaluate(()=>legs.filter(l=>[l.title,l.why,l.task].some(t=>!t||t.length<9)||!/^p\.\d+( (to|and) \d+)?$/.test(l.where)).map(l=>l.key)),[])
  await p.click('#profile a[href="#flight/cruise"]')
  await p.waitForFunction(()=>Math.abs(document.getElementById('phase-cruise').getBoundingClientRect().top)<innerHeight*.6)
  // A step opens its lab at its view. The panel shows the steps of the phase with the open one in full.
  await p.click('#fly')
  await lab(p,'Walk-around 1')
  assert.equal(await hash(p),'#flight/walk/1')
  assert.equal(await p.locator('#leg li').count(),9)
  assert.equal(await p.locator('#leg .task').count(),1)
  assert.match(await p.textContent('#leg .now'),/Ignition key out.*Try it.*UNVERIFIED/s)
  assert.equal(await p.isVisible('#related'),false)
  assert.equal(await p.isVisible('#legBack'),false)
  await p.click('#legNext')
  await lab(p,'Walk-around 2 · Fuel')
  // The next step in the same lab changes the view and keeps the lab.
  await p.click('#leg a[href="#flight/walk/4"]')
  await lab(p,'Walk-around 4 · Fuel')
  await p.goto(base+'#flight/start/3')
  await lab(p,'Start 3 · Engine Starting')
  await p.evaluate(()=>document.querySelector('iframe').dataset.same='yes')
  await p.click('#legNext')
  await p.waitForFunction(()=>document.querySelector('iframe').contentWindow.location.hash==='#engage')
  assert.equal(await p.getAttribute('iframe','data-same'),'yes')
  // The guided tour of the lab does not leave the view of the step.
  await p.goto(base+'#flight/runup/2')
  await lab(p,'Run-up 2 · Fuel')
  await p.waitForFunction(()=>shown==='aircraft'&&!held)
  const inside=p.frameLocator('#stage iframe')
  await p.waitForTimeout(6000)
  assert.match(await inside.locator('#play').getAttribute('aria-label'),/^Play/)
  assert.equal(await p.evaluate(()=>shown),'aircraft')
  // The reader may look at other views. The address stays at the step, so a new load opens the step again.
  await inside.getByRole('button',{name:'Pumps',exact:true}).first().click()
  await p.waitForFunction(()=>shown==='supply')
  assert.equal(await hash(p),'#flight/runup/2')
  // Keys: ] next step, [ previous step, also while the lab has the keyboard. A new phase follows the last step.
  await inside.locator('body').press(']')
  await lab(p,'Run-up 3 · Flight Controls')
  await p.keyboard.press('[')
  await lab(p,'Run-up 2 · Fuel')
  await p.goto(base+'#flight/runup/8')
  await lab(p,'Run-up 8 · G1000')
  assert.match(await p.textContent('#legNext'),/Take-off and climb/)
  await p.click('#legNext')
  await lab(p,'Take-off and climb 1')
  // Back to the page: the last step has the keyboard, and the button goes on from there.
  await p.click('#return')
  await p.waitForFunction(()=>!document.querySelector('iframe'))
  assert.equal(await p.evaluate(()=>document.activeElement.hash),'#flight/takeoff/1')
  assert.match(await p.textContent('#fly'),/Continue: Take-off and climb, step 1/)
  assert.match(await p.textContent('#flown'),new RegExp('^9 of '+steps))
  await p.reload()
  assert.equal(await p.locator('#phases a.done').count(),9)
  await p.click('[data-page=hangar]')
  assert.match(await p.textContent('#begin'),/Continue the flight/)
  assert.equal(await p.getAttribute('#begin','href'),'#flight/takeoff/1')
  // The last step ends the flight. A step that does not exist opens the page.
  await p.goto(base+'#flight/landing/7')
  await lab(p,'Landing and shutdown 7')
  assert.equal(await p.textContent('#legNext span'),'Finish')
  await p.click('#legNext')
  await p.waitForFunction(()=>!document.querySelector('iframe')&&location.hash==='#flight')
  await p.goto(base+'#flight/landing/99')
  await p.waitForSelector('#phases')
  assert.equal(await p.locator('iframe').count(),0)
  // Outside a flight the lab has its normal bar again.
  await p.goto(base+'#lab/fuel/servo')
  await lab(p,'Fuel & Injection')
  assert.equal(await p.isVisible('#leg'),false)
  assert.equal(await p.isVisible('#next'),true)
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
  // The cabin page hands over to its sister page, also from one of its views.
  await p.goto(base+'#lab/cabin/valves')
  await lab(p,'Cabin Heat')
  const inside=p.frameLocator('#stage iframe')
  await inside.locator('#swap').click()
  await lab(p,'Engine Cooling')
  assert.equal(await hash(p),'#lab/cooling/whole')
  // The diagram needs no 3D picture, so no loading message may stay on top of it.
  await p.goto(base+'#lab/cooling/plan')
  await inside.locator('#diagram svg').first().waitFor()
  await inside.locator('#loader').waitFor({state:'hidden'})
  // The same link again, after another tab was opened inside the lab.
  await p.goto(base+'#lab/oil/pump')
  await lab(p,'Oil')
  await inside.locator('nav [data-view=core]').click()
  await p.waitForFunction(()=>location.hash==='#lab/oil/core')
  await p.evaluate(()=>{location.hash='#lab/oil/pump'})
  await inside.locator('nav [data-view=pump][aria-pressed=true]').waitFor()
  // The starting lab has stages and examples in place of tabs. An example stays in the address, a cold start needs none.
  await p.goto(base+'#lab/starting/flooded')
  await lab(p,'Engine Starting')
  const step=i=>inside.locator('#steps button').nth(i).click(),reads=h=>p.waitForFunction(h=>location.hash===h,h)
  await step(1)
  await reads('#lab/starting/flooded')
  await inside.locator('#cases button').first().click()
  await reads('#lab/starting')
  await step(2)
  await reads('#lab/starting/engage')
 },
 // Each lab opens at a view named by a link. No element may carry the name of a view as its id:
 // the browser would scroll there and hide the top of the lab.
 async names({p,base}){
  const labs=await p.evaluate(()=>systems.filter(s=>views[s.id]).map(s=>[s.id,s.file,Object.keys(views[s.id])]))
  assert(labs.length>17)
  await Promise.all([0,1,2].map(async()=>{
   const q=await p.context().newPage()
   for(let x;x=labs.shift();){
    const [id,file,keys]=x
    await q.goto(base+'systems/'+file+'.html#'+keys.at(-1))
    await q.waitForFunction(()=>document.getElementById('loader')?.hidden??true,null,{timeout:45000})
    await q.waitForTimeout(500)
    assert.deepEqual(await q.evaluate(keys=>keys.filter(k=>document.getElementById(k)),keys),[],id)
    // Only the standby instruments and the flight presets of the simulator lie below the first screen. Their links go there.
    if(id==='g1000'){
     for(const [view,part] of [['presets','#poseTask'],['dials','#sbyKnob'],[keys[0]]]){
      await q.goto('about:blank')
      await q.goto(base+'systems/'+file+'.html#'+view)
      await q.waitForTimeout(500)
      if(!part)break
      const box=await q.locator(part).boundingBox()
      assert(box&&box.y>0&&box.y+box.height<=q.viewportSize().height,part+' not on the screen')
     }
    }
    assert.equal(await q.evaluate(()=>scrollY),0,id+' scrolls')
   }
   await q.close()
  }))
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
  // Numbers cover the lower part of the lab and close again. The title keeps its place beside the buttons.
  assert(await p.$$eval('.bar a,.bar button',all=>all.every(e=>e.getBoundingClientRect().right<=innerWidth)),'bar too wide')
  await p.tap('#facts')
  await p.waitForTimeout(400)
  const box=await p.locator('#sheet').boundingBox()
  assert(box.y>250&&box.width===360&&box.y+box.height<=741,JSON.stringify(box))
  assert(await p.$$eval('#sheet button,#sheet .facts',all=>all.every(e=>e.getBoundingClientRect().right<=innerWidth)))
  await p.tap('#sheetClose')
  assert.equal(await p.isVisible('#sheet'),false)
  await p.goto(p.url().split('#')[0]+'#numbers')
  await p.waitForSelector('#all article')
  assert.equal(await wide(),0)
  // A step of the flight stands above the lab. The lab keeps its upright layout, and the page scrolls when the screen is short.
  await p.setViewportSize({width:375,height:600})
  await p.goto(p.url().split('#')[0]+'#flight')
  await p.reload()
  assert.equal(await wide(),0)
  await p.goto(p.url().split('#')[0]+'#flight/runup/6')
  await lab(p,'Run-up 6')
  assert.equal(await wide(),0)
  assert(await p.$$eval('#leg .where *,#leg .go a,#leg .task',all=>all.every(e=>{const r=e.getBoundingClientRect();return r.right<=innerWidth&&r.bottom<innerHeight/2})),'step does not fit')
  assert((await p.locator('#stage').boundingBox()).height>=590)
  assert.equal(await p.isVisible('#leg .why'),false)
  await p.tap('#legMore')
  assert.equal(await p.isVisible('#leg .why'),true)
  await p.evaluate(()=>window.scrollTo(0,999))
  assert.equal(await p.evaluate(()=>Math.round(document.querySelector('.bar').getBoundingClientRect().top)),0)
  // The next step starts at the top again. The explanation stays open. The simulator scrolls to its instruments, the step stays on screen.
  await p.goto(p.url().split('#')[0]+'#flight/runup/8')
  await lab(p,'Run-up 8')
  await p.waitForFunction(()=>shown==='dials'&&!held)
  assert.equal(await p.evaluate(()=>scrollY),0)
  assert.equal(await p.isVisible('#leg .why'),true)
  await p.tap('#legNext')
  await lab(p,'Take-off and climb 1')
 },
 // Another site may show a lab in a sandboxed frame. There a page cannot reach into its inner frame.
 async sandbox({p,base}){
  await p.route(base+'box',r=>r.fulfill({contentType:'text/html',body:'<iframe sandbox="allow-scripts" width=1200 height=800 src="systems/DA40-Architecture.html"></iframe>'}))
  await p.goto(base+'box')
  await p.waitForFunction(()=>document.querySelector('iframe'))
  const outer=p.frames().find(f=>f.url().includes('Architecture'))
  await outer.waitForSelector('#board')
  let inner
  for(let i=0;i<50&&!inner;i++){inner=p.frames().find(f=>f.parentFrame()===outer);await p.waitForTimeout(100)}
  await inner.waitForFunction(()=>document.getElementById('pfd')?.innerHTML.length>999)
  assert.equal(await inner.$eval('#deck',e=>e.dataset.layout),'stack')
  await outer.selectOption('#case','pfd')
  await inner.waitForFunction(()=>!/TAS /.test(document.getElementById('pfd').innerHTML))
  await outer.click('#reset')
  await inner.waitForFunction(()=>/TAS /.test(document.getElementById('pfd').innerHTML))
  await inner.evaluate(()=>document.getElementById('backup').onclick())
  await outer.waitForFunction(()=>document.getElementById('backup').textContent==='Exit backup')
 },
 // The G1000 signal paths: a unit fails on the diagram, the loss reaches the displays, the exercise can be solved.
 async signals({p,base}){
  await p.goto(base+'#lab/architecture')
  await lab(p,'G1000 Architecture')
  const f=p.frames().find(x=>x.url().includes('Architecture')),deck=()=>f.evaluate(()=>{const w=$('cockpit').contentWindow;return {pfd:w.document.getElementById('pfd').innerHTML.length,layout:w.document.getElementById('deck').dataset.layout}})
  await f.waitForFunction(()=>$('cockpit').contentWindow.document.getElementById('pfd')?.innerHTML.length>999)
  assert.equal((await deck()).layout,'stack')
  assert(await f.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),'everything fits on one screen')
  // Data moves, and stops on request.
  const dots=()=>f.evaluate(()=>[...document.querySelectorAll('#packets circle')].map(c=>c.getAttribute('cx')+c.getAttribute('cy')).join())
  let a=await dots()
  await p.waitForTimeout(500)
  assert.notEqual(await dots(),a)
  await f.click('#motion')
  await p.waitForTimeout(80)
  a=await dots()
  await p.waitForTimeout(300)
  assert.equal(await dots(),a)
  const healthy=await f.evaluate(()=>$('cockpit').contentWindow.document.getElementById('pfd').innerHTML)
  await f.click('[data-flip=mag]')
  assert.equal(await f.textContent('#count'),'1 failed')
  assert.equal(await f.evaluate(()=>$('cockpit').contentWindow.document.getElementById('pfd').innerHTML),healthy,'the displays change last')
  await f.waitForFunction(h=>$('cockpit').contentWindow.document.getElementById('pfd').innerHTML!==h,healthy,{timeout:3000})
  await f.click('#chips button')
  await f.waitForFunction(()=>$('count').textContent==='Normal')
  await f.selectOption('#case','gps1,gps2')
  await p.waitForFunction(()=>location.hash==='#lab/architecture/gps')
  await f.locator('body').press('f')
  await p.waitForFunction(()=>location.hash==='#lab/architecture/quiz')
  const id=await f.evaluate(()=>quiz.id),other=id==='gea'?'mag':'gea'
  await f.click('[data-id='+other+']')
  assert.match(await f.textContent('#verdict'),/^Not /)
  await f.click('[data-id='+id+']')
  assert.match(await f.textContent('#question'),/^Correct/)
  await f.click('#stop')
  await p.waitForFunction(()=>location.hash==='#lab/architecture')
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
