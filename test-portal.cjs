// Behaviour test of the home page and the lab frame in a real browser.
//   NODE_PATH=$(npm root -g) node test-portal.cjs [part …]      needs Playwright with Chromium
// Parts: map, cabin, thermal, explorer, library, numbers, landing, flight, maneuvers, references, oral, frame, links, names, phone, pad, app, sandbox, signals, calm. Without arguments all of them run at the same time.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium,devices}=require('playwright')
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2','.webmanifest':'application/manifest+json'}
const open=path.join(__dirname,'public')
// Answers like the live site: with a tag for each file, and "not modified" for a file the browser has.
// net can cut the connection, slow it down, or replace a file by newer text.
const serve=(net={})=>http.createServer(async(q,r)=>{
 const name=decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/,'/index.html').slice(1),f=path.join(open,name)
 if(net.down)return q.socket.destroy()
 if(net.wait)await new Promise(ok=>setTimeout(ok,net.wait))
 fs.readFile(f,(e,d)=>{
  if(e)return r.writeHead(404).end()
  if(net.newer?.[name])d=Buffer.from(net.newer[name])
  const etag='"'+d.length+'-'+fs.statSync(f).mtimeMs+'"',head={'content-type':types[path.extname(f)]??'application/octet-stream',etag,'cache-control':'public, max-age=0, must-revalidate'}
  if(q.headers['if-none-match']===etag){net.same=(net.same??0)+1;return r.writeHead(304,head).end()}
  net.sent?.push(name)
  r.writeHead(200,head).end(d)
 })
})
const server=serve(),servers=[server]
const hash=p=>p.evaluate(()=>location.hash)
const lab=async(p,name)=>{
 await p.waitForFunction(n=>document.title.startsWith(n)&&document.querySelector('#loading').hidden,name,{timeout:45000})
}
const parts={
 async explorer({p,base}){
  const link=p.locator('#lead a[href="explorer.html"]')
  assert(await link.isVisible())
  await link.click()
  await p.waitForFunction(()=>document.querySelector('#loader')?.hidden===true,null,{timeout:85000})
  assert(await p.isVisible('#model'))
  await p.click('#pause')
  assert.equal(await p.locator('#rail button').count(),12)
  await p.click('#rail [data-view=walk]')
  assert.equal(await hash(p),'#walk')
  assert(await p.locator('#pins [aria-label="Inspect L NACA"]').isVisible())
  await p.locator('#side [data-toggle=vents]').uncheck()
  assert.equal(await p.locator('#pins [aria-label="Inspect L NACA"]').count(),0)
  await p.click('#sides [data-side=below]')
  await p.click('#pins [aria-label="Inspect Underwing NACA"]')
  assert.equal(await hash(p),'#stub')
  assert.equal(await p.getAttribute('#side .primary','href'),'./#lab/cabin/vents')
  await p.click('#side [data-view=ventilation]')
  assert.equal(await hash(p),'#ventilation')
  const optional=p.locator('#pins [aria-label="Inspect OÄM 40-099"]')
  assert.equal(await optional.count(),0)
  await p.locator('#side [data-toggle=vents]').check()
  assert.equal(await optional.count(),1)
  await p.locator('#side [data-toggle=ramDemo]').check()
  // The separate flow layer must draw while paused and leave pointer input
  // to the 3D canvas. Removing the option hides only its two purple streams.
  await p.waitForFunction(()=>{
   const air=document.querySelector('#airflow')
   if(!air||air.hidden||getComputedStyle(air).pointerEvents!=='none')return false
   const data=air.getContext('2d').getImageData(0,0,air.width,air.height).data
   return data.some((v,i)=>i%4===3&&v>60)
  })
  await p.uncheck('#side [data-toggle=airTrace]')
  await p.waitForSelector('#airflow',{state:'hidden'})
  await p.check('#side [data-toggle=airTrace]')
  await p.waitForSelector('#airflow',{state:'visible'})
  await p.click('#side [data-air=close]')
  assert.match(await p.textContent('#explain'),/All wing-fed outlets closed/)
  await p.click('#side .airShortcuts [data-part=panelAir]')
  assert.equal(await p.inputValue('#side [data-adjust=panelAirL]'),'0')
  await p.locator('#side [data-adjust=panelAirL]').press('End')
  assert.equal(await p.inputValue('#side [data-adjust=panelAirL]'),'1')
  await p.click('#side .secondary[data-part=extraAir]')
  await p.locator('#side [data-toggle=vents]').uncheck()
  assert(await p.isDisabled('#side [data-adjust=extraAirL]'))
  assert(await p.isChecked('#side [data-toggle=ramDemo]'))
  await p.click('#rail [data-view=ventilation]')
  await p.click('#side [data-air=open]')
  await p.click('#side .airShortcuts [data-part=roofAir]')
  assert.equal(await p.inputValue('#side [data-adjust=roofAirR]'),'1')
  await p.locator('#side [data-adjust=roofAirRTurn]').press('Home')
  assert.equal(await p.inputValue('#side [data-adjust=roofAirRTurn]'),'-1')
  await p.click('#rail [data-view=controls]')
  await p.click('#side [data-part=actuator]')
  assert.equal(await hash(p),'#actuator')
  assert.equal(await p.getAttribute('#side .primary','href'),'./#lab/controls/linkage')
  await p.click('#search')
  await p.fill('#query','GMU 44')
  await p.click('#results [data-part=gmu]')
  assert.match(await p.textContent('#side h1'),/magnetometer/)
  await p.click('#find')
  assert.equal(await p.locator('.pin.quiz').count(),4)
  await p.locator('.pin.quiz').first().click()
  assert(await p.isVisible('#side [data-act=next]'))
  await p.click('#find')
  await p.setViewportSize({width:375,height:780})
  await p.click('#rail [data-view=ventilation]')
  await p.click('#side .airShortcuts [data-part=heatAir]')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.locator('#side [data-adjust=defrost]').press('End')
  assert.equal(await p.inputValue('#side [data-adjust=defrost]'),'1')
  await p.click('#rail [data-view=overview]')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert(await p.isVisible('#run'))
  await p.click('#home')
  await p.waitForSelector('#lead')
  assert.equal(await hash(p),'#hangar')
 },
 // Every system opens inside the aircraft, shows its picture, labels and working links, and closes again.
 async map({p}){
  assert.equal(await p.locator('.pin').count(),8)
  for(const id of await p.$$eval('#rail [data-system]',all=>all.map(b=>b.dataset.system).filter(Boolean))){
   await p.click('#rail [data-system='+id+']')
   await p.waitForFunction(id=>document.querySelector('#shot-'+id+'.on')&&document.querySelector('.ready'),id)
   assert.equal(await p.isVisible('#lead'),false)
   const links=await p.$$eval('#about li a,#notes .note',all=>all.map(a=>a.getAttribute('href')))
   assert(links.length>2,id)
   const stations=links.filter(l=>l.startsWith('explorer.html#'))
   if(id==='cabin'){
    assert.equal(await hash(p),'#hangar/cabin')
    await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:value=>window.copied=value}}))
    await p.click('#home .share')
    assert.equal(await p.evaluate(()=>window.copied),p.url())
    assert.deepEqual(stations.sort(),['collector','heatAir','outflow','panelAir','roofAir','ventilation'].map(k=>'explorer.html#'+k))
    assert(links.includes('#lab/cabin'))
   }else assert.equal(stations.length,0)
   // A link may only name a lab and a view that exist.
   for(const l of links.filter(l=>!stations.includes(l)))assert(await p.evaluate(l=>{const [id,t]=l.slice(5).split('/');return !!byId(id)&&(!t||validTopic(byId(id),t))},l),l)
   await p.waitForTimeout(1150)
   const over=await p.$$eval('.note:not([hidden]) span',all=>{const r=all.map(x=>x.getBoundingClientRect());return r.some((a,i)=>r.some((b,j)=>j>i&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom))})
   assert(!over,id+': labels overlap')
  }
  await p.keyboard.press('Escape')
  assert(await p.isVisible('#lead'))
  assert.equal(await hash(p),'#hangar')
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
 async cabin({p,base}){
  await p.setViewportSize({width:390,height:844})
  await p.goto(base+'#hangar/cabin')
  await p.reload()
  await p.waitForSelector('#shot-cabin.on')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.waitForSelector('#notes .note span')
  assert.equal(await p.locator('#notes .note span:visible').count(),5)
  for(const key of ['fresh','extra','exit','heat']){
   const button=p.locator('.airLegend [data-flow='+key+']')
   await button.click()
   assert.equal(await button.getAttribute('aria-pressed'),'true')
   const paths=await p.$$eval('#runs path:not(.muted)',all=>all.map(a=>a.dataset.circuit))
   assert(paths.length>0&&paths.every(tag=>tag===key),key)
  }
  // The right cowl air changes colour at the shroud but stays on the heat circuit.
  assert.equal(await p.$$eval('#runs path:not(.muted)',all=>new Set(all.map(a=>a.getAttribute('stroke'))).size),2)
  await p.click('.airLegend [data-flow=heat]')
  assert.equal(await p.locator('#runs .muted').count(),0)
  await p.click('#about .airExplore')
  await p.waitForFunction(()=>document.querySelector('#loader')?.hidden===true,null,{timeout:85000})
  assert.equal(await hash(p),'#ventilation')
  assert.equal(await p.locator('#side [data-toggle=ramDemo]').count(),1)
 },
 async thermal({p}){
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.locator('.card a.main[href="#lab/cabin"] h3').click()
  await lab(p,'Cabin Heat')
  const frame=p.frameLocator('#stage iframe')
  await frame.locator('#view-vent').click()
  await p.waitForFunction(()=>location.hash==='#lab/cabin/vents')
  const select=frame.locator('#nozzle')
  assert.equal(await select.locator('option').count(),10)
  assert.equal(await frame.locator('#additional').getAttribute('aria-pressed'),'true')
  await select.selectOption('roofAirR')
  assert.equal(await frame.locator('#camera').inputValue(),'overheadVents')
  await frame.locator('#outletOpen').press('Home')
  await select.selectOption('roofAirL')
  assert.equal(await frame.locator('#outletOpen').inputValue(),'65')
  await select.selectOption('extraAirL')
  await frame.locator('#additional').click()
  assert.equal(await select.locator('option').count(),8)
  assert.equal(await frame.locator('#camera').inputValue(),'vent')
  await frame.locator('#view-valves').click()
  await frame.locator('#leak').click()
  assert.match(await frame.locator('#alert').textContent(),/CO PATH/)
  await frame.locator('#heat').press('Home')
  assert.match(await frame.locator('#alert').textContent(),/HEAT OFF/)
  await frame.locator('#swap').click()
  await lab(p,'Engine Cooling')
  await frame.locator('#swap').click()
  await lab(p,'Cabin Heat')
  assert.equal(await frame.locator('#heat').inputValue(),'0')
  await frame.locator('#view-vent').click()
  assert.equal(await select.locator('option').count(),8)
  await select.selectOption('roofAirR')
  assert.equal(await frame.locator('#outletOpen').inputValue(),'0')
  await p.setViewportSize({width:390,height:844})
  assert(await frame.locator('body').evaluate(el=>el.scrollWidth<=innerWidth))
 },
 async propeller({p,base}){
  assert.equal(await p.locator('.card a.main[href="#lab/propeller"]').count(),1)
  assert.equal(await p.locator('.card a.main[href="#lab/governor"]').count(),0)
  await p.goto(base+'#lab/governor')
  await lab(p,'Propeller & Governor')
  const frame=p.frameLocator('#stage iframe')
  await frame.locator('[data-view=governor][aria-pressed=true]').waitFor()
  assert.equal(await hash(p),'#lab/propeller/governor')
  await frame.locator('#test').selectOption('jam')
  await frame.locator('[data-view=hub]').click()
  await p.waitForFunction(()=>location.hash==='#lab/propeller/hub')
  assert.equal(await frame.locator('#test').inputValue(),'jam')
  await p.goto(base+'#lab/governor/pump')
  await frame.locator('[data-view=pump][aria-pressed=true]').waitFor()
  await p.goto(base+'systems/DA40-Propeller.html#hub')
  await p.waitForURL('**/DA40-Propeller-Study.html#hub')
  await p.locator('[data-view=hub][aria-pressed=true]').waitFor()
 },
 // The engine is one system. Its pages are chapters with a bar of their own.
 async chapters({p,base}){
  await p.emulateMedia({reducedMotion:'reduce'})
  const here=()=>p.textContent('#chapters [aria-current]'),names=['Inside the engine','Valves & combustion','In the aircraft','Starting','Starter drive']
  assert.deepEqual(await p.evaluate(()=>[systems.length,entries.length,groups.flatMap(g=>g[2]).sort().join()===entries.map(s=>s.id).sort().join()]),[21,18,true])
  // Every page has its chapter, and every chapter opens a view that exists.
  assert.deepEqual(await p.evaluate(()=>chapters.engine.filter(([at,,only])=>{const [id,view]=at.split('/');return !byId(id)||view&&!validTopic(byId(id),view)||only?.some(v=>!views[id][v])})),[])
  assert.deepEqual(await p.$$eval('.card a[href^="#lab/engine"],.card a[href^="#lab/drive"],.card a[href^="#lab/starting"],.card a[href^="#lab/compartment"]',a=>[...new Set(a.map(x=>x.closest('.card').querySelector('h3').textContent))]),['Engine'])
  await p.click('.card a.main[href="#lab/engine"] h3')
  await lab(p,'Engine')
  assert.deepEqual(await p.$$eval('#chapters a',a=>a.map(x=>x.textContent)),names)
  assert.equal(await here(),names[0])
  assert.equal(await p.isVisible('#related'),false)
  await p.click('#next')
  await lab(p,'Starter & Combustion')
  assert.equal(await here(),names[1])
  assert.equal(await p.textContent('#jump span'),'Engine')
  // A tab inside the page can lead to the other chapter of the same page.
  await p.frameLocator('#stage iframe').locator('nav [data-view=mesh]').click()
  await p.waitForFunction(()=>location.hash==='#lab/drive/mesh')
  assert.equal(await here(),names[4])
  await p.click('#chapters a:nth-child(2)')
  await p.waitForFunction(n=>document.querySelector('#chapters [aria-current]').textContent===n,names[1])
  await p.click('#chapters a:nth-child(3)')
  await lab(p,'Engine Compartment')
  assert.equal(await here(),names[2])
  await p.click('#fav')
  await p.click('#jump')
  assert.deepEqual(await p.$$eval('#choices h3',a=>a.slice(0,3).map(x=>x.textContent)),['Chapters','Views in this chapter','Works with Engine'])
  await p.click('#switcher [data-dismiss]')
  // A small screen shows the chapters in a row below the bar, with the open one in sight.
  await p.setViewportSize({width:390,height:844})
  await p.goto(base+'#lab/drive/starter')
  await lab(p,'Starter & Combustion')
  const [row,bar,open]=await p.evaluate(()=>['#chapters','#bar','#chapters [aria-current]'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}))
  assert(row[1]>=bar[3]&&open[0]>=row[0]&&open[2]<=row[2]+1,JSON.stringify([row,bar,open]))
  await p.click('#return')
  await p.waitForFunction(()=>document.activeElement.hash==='#lab/engine')
  assert.match(await p.textContent('#progress'),/1 of 18/)
  assert.equal(await p.textContent('#savedCount'),'1')
  // A bookmark from the time of the four separate cards.
  await p.evaluate(()=>{localStorage.setItem('da40:saved','["starting","drive","oil"]')})
  await p.reload()
  assert.equal(await p.textContent('#savedCount'),'2')
 },
 async compartment({p,base}){
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.goto(base+'#lab/compartment/oil')
  await lab(p,'Engine Compartment')
  const f=p.frameLocator('#stage iframe')
  await f.locator('#v-oil[aria-pressed=true]').waitFor({timeout:60000})
  await f.locator('#fault').selectOption('sensor')
  await f.locator('#v-drive').click()
  await p.waitForFunction(()=>location.hash==='#lab/compartment/drive')
  assert.equal(await f.locator('#fault').inputValue(),'sensor')
  assert.equal(await f.locator('#g-oil').textContent(),'12')
 },
 async library({p}){
  assert.equal(await p.locator('.card').count(),18)
  assert.equal(await p.locator('.group').count(),4)
  await p.keyboard.press('/')
  await p.keyboard.type('gascolator')
  assert.deepEqual(await p.$$eval('.card h3',a=>a.map(x=>x.textContent)),['Fuel & Injection'])
  await p.keyboard.press('Escape')
  await p.fill('#search','valve train')
  assert.deepEqual(await p.$$eval('.views.hit a',all=>all.map(a=>a.hash)),['#lab/drive/train'])
  await p.fill('#search','NACA')
  assert.equal(await p.getAttribute('.views.hit .airCard','href'),'explorer.html#ventilation')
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
  // Damaged stored data must not empty the page.
  for(const [saved,seen] of [['{}','{"oil":null}'],['5','{"oil":[1,5]}'],['"oil"','"x"'],['["oil","none"]','[]']]){
   await p.evaluate(([a,b])=>{localStorage.setItem('da40:saved',a);localStorage.setItem('da40:seen',b);location.hash=''},[saved,seen])
   await p.reload()
   assert.equal(await p.locator('.card').count(),18)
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
  const places=()=>p.$$eval('#sheet dd,#sheet ol li',all=>all.map(e=>Math.round(e.getBoundingClientRect().top)))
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
  assert.equal(await p.locator('.card').count(),18)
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
  assert.match(await p.textContent('#progress'),/4 of 18/)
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
  assert.deepEqual(await p.evaluate(()=>legs.filter(l=>[l.title,l.why,l.task].some(t=>!t||t.length<9)||!/^p\.\d+( (to|and) \d+)?$/.test([l.where].flat().at(-1))).map(l=>l.key)),[])
  await p.click('#profile a[href="#flight/cruise"]')
  await p.waitForFunction(()=>Math.abs(document.getElementById('phase-cruise').getBoundingClientRect().top)<innerHeight*.6)
  // A step opens its lab at its view. The panel shows the steps of the phase with the open one in full.
  await p.click('#fly')
  await lab(p,'Walk-around 1')
  assert.equal(await hash(p),'#flight/walk/1')
  assert.equal(await p.locator('#leg li').count(),11)
  assert.equal(await p.locator('#leg .task').count(),1)
  assert.match(await p.textContent('#leg .now'),/Ignition key out.*Try it.*UNVERIFIED/s)
  assert.equal(await p.isVisible('#related'),false)
  assert.equal(await p.isVisible('#legBack'),false)
  await p.click('#legNext')
  await lab(p,'Walk-around 2 · Fuel')
  // The next step in the same lab changes the view and keeps the lab.
  await p.click('#leg a[href="#flight/walk/5"]')
  await lab(p,'Walk-around 5 · Fuel')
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
 // Cross-country: the sums, and each of the four exercises from the first tap to the verdict.
 async crosscountry({p,base}){
  await p.goto(base+'#crosscountry/plan')
  await p.waitForSelector('#xcMap')
  const bad=await p.evaluate(()=>{
   const out=[],c=crossCountry.tools,rad=Math.PI/180,near=(a,b,d,t)=>{if(!(Math.abs(a-b)<=d))out.push(t+': '+a+' and '+b)}
   // Every wind triangle closes: heading and wind together give the course and the groundspeed.
   for(let tc=0;tc<360;tc+=30)for(let from=0;from<360;from+=40)for(const kt of [0,12,35]){
    const a={x:20,y:20},b={x:20+10*Math.sin(tc*rad),y:20+10*Math.cos(tc*rad)},s=c.sums(a,b,{from,kt}),q=c.drift(a,s.th,120,{from,kt},s.min)
    near(c.dist(q,b),0,.01,'triangle '+tc+' '+from+' '+kt);near(c.norm(s.th-s.mh),13,.01,'variation');near(s.min,s.d/s.gs*60,.001,'time');near(s.fuel,s.min/6,.001,'fuel')
   }
   near(c.sums({x:0,y:0},{x:0,y:10},{from:0,kt:20}).gs,100,.01,'headwind');near(c.sums({x:0,y:0},{x:0,y:10},{from:90,kt:20}).wca,9.6,.05,'crosswind')
   // The checkpoints lie on the line and in order. Each of them lies at the things that its text names.
   for(const {name,points:q} of c.routes){
    let old=-9
    for(const r of q){const d=c.bearing(q[0],q.at(-1))-c.bearing(q[0],r),v=r===q[0]?0:c.dist(q[0],r),on=v*Math.cos(d*rad);near(v*Math.sin(d*rad),0,.5,name+', '+r.name);if(on<old+2)out.push('order '+r.name);old=on}
    for(const r of q.slice(1))if(!r.look)out.push('no text '+r.name)
   }
   const off=(kind,name,p)=>Math.min(...c.trace(c.land[kind].find(l=>l[0]===name)[1]).flatMap(l=>l.slice(1).flatMap((b,i)=>Array.from({length:61},(_,k)=>c.dist(p,{x:l[i].x+(b.x-l[i].x)*k/60,y:l[i].y+(b.y-l[i].y)*k/60})))))
   for(const [i,n,...of] of [[0,1,['rivers','American River']],[0,2,['highways','I-80'],['rails','Martinez']],[0,4,['highways','65',1.5]],[1,1,['highways','99'],['rails','Fresno']],[1,2,['highways','I-5'],['rails','Sacramento',.9],['rivers','Mokelumne River',.9]],[1,3,['rivers','Sacramento River'],['roads','160']],[2,1,['canal','Folsom South Canal'],['rails','Ione Ind Ld',1]],[2,2,['highways','99'],['rails','Fresno']],[2,3,['rivers','Cosumnes River']],[2,4,['rails','Sacramento',1]],[3,2,['roads','49',.6]]])for(const [kind,name,far=.5] of of){const r=c.routes[i].points[n],v=off(kind,name,r);if(!(v<far))out.push(r.name+' is '+v.toFixed(2)+' NM from '+name)}
   // The distances from Mather agree with the school's own list.
   const field=id=>c.airports.find(a=>a.id===id),towers=c.routes[1].points[0]
   for(const [id,nm] of Object.entries({mcc:8.3,lhm:21.4,sac:9.6,riu:10,f72:16.3,o88:28.9,jaq:26,dwa:26.3}))near(c.dist(field('mhr'),field(id)),nm,.3,'distance to '+id)
   for(const a of c.airports){
    if(!a.runways.every(([p,q,t,len,turns])=>Math.abs((c.norm(t-c.VAR-10*parseInt(p)+180)-180))<12&&(parseInt(q)+36-parseInt(p))%36===18&&len>2000&&/^[LR]{2}$/.test(turns)))out.push('runways of '+a.id)
    if(a.tower!==(c.space.some(s=>s.kind==='D'&&c.inside(a,s.ring))||undefined))out.push('tower of '+a.id)
    if(a.pub?a.tpa<a.elev+790||a.tpa>a.elev+1100:a.tpa!==Math.ceil((a.elev+1000)/100)*100)out.push('pattern altitude of '+a.id)
   }
   // Height: the masts between Franklin and Rio Vista, and the hills in the east.
   const west=c.highest(towers,field('o88')),east=c.highest(towers,field('jaq'))
   if(west.top!==2051||!/masts/.test(west.what)||east.top<1700||east.top>2400)out.push('heights '+west.top+' '+east.top)
   // A charted mast near the line counts too. Nothing in the list of obstacles close to a line is higher than the answer.
   if(c.highest(field('mhr'),field('sac')).top!==343)out.push('mast near Executive')
   for(const a of c.airports)for(const b of c.airports)if(a!==b){const h=c.highest(a,b).top;for(const [x,y,t] of c.land.masts)for(let k=0;k<=40;k++)if(t>h&&c.dist({x,y},{x:a.x+(b.x-a.x)*k/40,y:a.y+(b.y-a.y)*k/40})<1.4){out.push('obstacle '+t+' between '+a.id+' and '+b.id);break}}
   if(c.through(field('mhr'),field('mcc')).map(s=>s.id+s.kind).sort().join()!=='mhrD,smfC')out.push('airspace to McClellan')
   // A bearing counts from the station's own north, 17 degrees. Linden to the towers: about radial 324, 17 NM.
   const lin=c.stations.find(s=>s.id==='LIN');near(c.norm(c.bearing(lin,towers)-lin.var),324,2,'radial of Linden');near(c.dist(lin,towers),17,.5,'distance to Linden')
   if(!c.land.lakes.some(l=>c.trace(l[1]).some(q=>q.some(p=>c.dist(p,towers)<1.8))))out.push('no lake at the cooling towers')
   if(c.land.ground.length!==56||c.land.ground.some(r=>r.length!==57))out.push('ground')
   for(const [id,k] of Object.entries(crossCountry.check))if(!/^p\.\d+( to \d+)?$/.test(k.page)||k.looks.length<3||!k.limits.length||!/^VI\.[ACD]$/.test(k.tasks[0][0]))out.push('check '+id)
   for(const [id,l] of Object.entries(crossCountry.facts))if(!l.length||l.some(f=>f.length<3))out.push('facts '+id)
   return out
  })
  assert.deepEqual(bad,[])
  const text=s=>p.textContent(s),value=f=>p.evaluate(f)
  // The chart lies where the numbers say: each airport of the lists has its symbol there, each station its blue sign.
  assert.deepEqual(await value(async()=>{
   const c=crossCountry.tools,m=c.chart,img=new Image,out=[]
   img.src=m.file;await img.decode()
   if(img.naturalWidth!==(m.right-m.left)*m.scale||img.naturalHeight!==(m.top-m.bottom)*m.scale)out.push('size '+img.naturalWidth+' '+img.naturalHeight)
   const g=Object.assign(document.createElement('canvas'),{width:img.naturalWidth,height:img.naturalHeight}).getContext('2d');g.drawImage(img,0,0)
   const ink=(p,r,is)=>{const d=g.getImageData(Math.round((p.x-m.left)*m.scale)-r,Math.round((m.top-p.y)*m.scale)-r,2*r,2*r).data;let n=0;for(let i=0;i<d.length;i+=4)if(is(d[i],d[i+1],d[i+2]))n++;return n/(4*r*r)}
   const magenta=(r,g,b)=>r>80&&r<170&&g<85&&b>40&&b<130,blue=(r,g,b)=>r<70&&g>75&&g<145&&b>50 /* green above a yellow city */
   for(const a of c.airports){const v=ink(a,9,a.tower?blue:magenta);if(v<.3)out.push(a.id+' '+v.toFixed(2))}
   return out
  }),[])
  assert.deepEqual(await value(()=>['2027-01-05T12:00Z','2027-02-18T12:00Z'].map(d=>crossCountry.tools.edition(new Date(d)))),['FAA San Francisco Sectional, 24 December 2026 to 18 February 2027. For training only.','FAA San Francisco Sectional, 24 December 2026 to 18 February 2027. <strong>This edition is out of date.</strong> For training only.'])
  // Larger, move, back. The edges of the chart are the limit. Two fingers change the size.
  const view=()=>value(()=>({...crossCountry.tools.view})),home=await view(),map=await p.locator('#xcMap').boundingBox(),mid=[map.x+map.width/2,map.y+map.height/2]
  await p.click('[data-zoom=in]');assert((await view()).s>home.s*1.5)
  await p.mouse.move(mid[0]+90,mid[1]);await p.mouse.down();await p.mouse.move(mid[0]-10,mid[1]+50,{steps:5});await p.mouse.up()
  let v=await view();assert(Math.abs(v.x-home.x-100/v.s)<.3&&Math.abs(v.y-home.y-50/v.s)<.3,JSON.stringify([home,v]))
  for(let i=0;i<9;i++)await p.click('[data-zoom=out]')
  assert(await value(()=>{const c=crossCountry.tools,b=c.box,m=c.chart;return b.x>=m.left-.01&&b.y>=m.bottom-.01&&b.x+b.w<=m.right+.01&&b.y+b.h<=m.top+.01}))
  assert.equal(await p.locator('#xcMap.far').count(),1)
  await p.click('[data-zoom=fit]');assert.deepEqual(await view(),home)
  const hand=await p.context().newCDPSession(p),touch=(type,...x)=>hand.send('Input.dispatchTouchEvent',{type,touchPoints:x.map((x,id)=>({x,y:mid[1],id}))})
  await touch('touchStart',mid[0]-40,mid[0]+40);for(const d of [60,80,100])await touch('touchMove',mid[0]-d,mid[0]+d);await touch('touchEnd')
  v=await view();assert(v.s>home.s*1.9&&v.s<home.s*2.8&&Math.abs(v.x-home.x)<2,JSON.stringify([home,v]))
  // One finger moves the chart once it is larger.
  await touch('touchStart',mid[0]+50);for(const d of [20,-20,-50])await touch('touchMove',mid[0]+d);await touch('touchEnd')
  {const w=await view();assert(Math.abs(w.x-v.x-100/v.s)<.5&&w.s===v.s,JSON.stringify([v,w]))}
  await p.focus('#xcMap');await p.keyboard.press('0');assert.deepEqual(await view(),home)
  // Plan: the log follows the plotter, which a finger can pull; then the own sums.
  assert.match(await text('#xcLog'),/True course.*353°.*Magnetic course340°.*Magnetic heading334°.*Distance21 NM.*Cruising altitude.*4,500 or 6,500 ft.*Mather Class D, surface to 2,600 ft/)
  const grip=await p.locator('[data-grip=b] .hit').boundingBox()
  await p.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);await p.mouse.down();await p.mouse.move(grip.x-60,grip.y+150,{steps:4});await p.mouse.up()
  assert.doesNotMatch(await text('#xcLog'),/Distance21 NM/)
  assert.equal(await p.$eval('#xcB',e=>e.selectedOptions[0].textContent),'Free point')
  await p.selectOption('#xcB',{label:'Lincoln KLHM'});await p.click('[data-work="1"]')
  for(const [i,v] of ['340','334','110','12','9'].entries())await p.fill('#xcF'+i,v)
  await p.press('#xcF4','Enter')
  assert.match(await text('#xcBox'),/4 of 5/)
  assert.match(await text('#xcBox .bad'),/Fuel.*Not quite.*1\.9 gallons/)
  // Fly: a wrong mark is refused. With the heading that the page gives after each checkpoint, the leg stays within the limits.
  await p.click('#xcSteps a[href$="/fly"]');await p.waitForSelector('#xcMark')
  await p.click('#xcMark');assert.match(await text('#xcSay'),/This is not/)
  for(const [id,n] of [['lhm',4],['o88',4],['f72',4],['jaq',2]]){
   await p.selectOption('#xcWay',id)
   assert.match(await text('#xcSay'),id==='o88'?/10:00.*at 4,500 feet.*TV masts.*2,051 feet.*First checkpoint/:/10:00.*First checkpoint/)
   assert(await value(()=>{const f=crossCountry.tools.flight;return f.alt>=f.high.top+1000}),id)
   await value(()=>{
    const c=crossCountry.tools,f=c.flight,box=document.getElementById('xcSay')
    while(!f.over){
     f.heading+=20;c.advance(.3);f.heading-=40;c.advance(.3);f.heading+=20
     let best=99;for(;;){const d=c.dist(f.p,f.route[f.next]);if(d>best&&best<3)break;best=d;if(f.over)return;c.advance(.05)}
     document.getElementById('xcMark').click()
     if(!f.over){document.getElementById('xcHint').click();f.heading=+box.textContent.match(/steer about (\d+)°/)[1]}
    }
   })
   assert.match(await text('#xcSay'),new RegExp('Within the limits.*Checkpoints noted: '+n+' of '+n),id)
   assert.equal(await p.locator('#xcLive .track').count(),1)
  }
  // Who never notes a checkpoint misses each of them, and the flight still ends.
  await p.click('#xcAgain');await value(()=>{const c=crossCountry.tools;for(let i=0;i<400&&!c.flight.over;i++)c.advance(.1)})
  assert.match(await text('#xcSay'),/Not yet within the limits.*noted: 0 of 2/)
  // The button flies the aircraft, and another page stops it.
  await p.click('#xcAgain');await p.click('#xcPlay')
  await p.waitForFunction(()=>crossCountry.tools.flight.t>.2)
  await p.click('#xcSteps a[href$="/lost"]');await p.waitForSelector('[data-five]')
  assert.equal(await value(()=>crossCountry.tools.flight.playing),false)
  // The view outside is the satellite picture. Landmarks lie in it where their coordinates say: dark water, a pale runway.
  const spotAt=(lat,lon)=>p.evaluate(async([lat,lon])=>{
   const o=crossCountry.tools.outside,x=(lon+121.9)*47.102,y=(lat-38.03)*59.938,i=Math.floor(x/o.side),j=Math.floor(y/o.side),img=new Image
   img.src=o.folder+i+'-'+j+'.webp';await img.decode()
   const c=document.createElement('canvas'),s=img.naturalWidth/o.side;c.width=c.height=5
   const g=c.getContext('2d');g.drawImage(img,Math.round((x-i*o.side)*s)-2,Math.round(((j+1)*o.side-y)*s)-2,5,5,0,0,5,5)
   const d=g.getImageData(0,0,5,5).data,m=[0,0,0];for(let k=0;k<d.length;k+=4)for(let q=0;q<3;q++)m[q]+=d[k+q]/25
   return {m:m.map(Math.round),light:(m[0]+m[1]+m[2])/3,size:img.naturalWidth}
  },[lat,lon])
  for(const [name,lat,lon,dark] of [['lake at the cooling towers',38.3375,-121.0995,true],['Folsom Lake',38.73,-121.13,true],['runway of Mather',38.5584,-121.2897,false],['runway of McClellan',38.6676,-121.4006,false]]){
   const q=await spotAt(lat,lon);assert(dark?q.light<95:q.light>140,name+' '+JSON.stringify(q));assert.equal(q.size,1440)
  }
  const ground=()=>value(()=>{const c=document.getElementById('xcLand'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,k=new Set;for(let i=0;i<d.length;i+=404)k.add(d[i]>>3<<10|d[i+1]>>3<<5|d[i+2]>>3);return k.size})
  const drawn=()=>p.waitForFunction(()=>{const {photos}=crossCountry.tools;return photos.size&&[...photos.values()].every(q=>q.ready)}).then(ground)
  await p.goto(base+'#crosscountry/fly');assert(await drawn()>100,'no satellite picture')
  assert.match(await text('#xcCredit'),/^Satellite picture of 13 May 2026, masts are too thin to show\. Contains modified Copernicus Sentinel data 2026\.$/)
  // The first button marks the landmarks, the second makes the picture large. Both choices stay for the next exercise.
  const wide=()=>p.locator('#xcOutside').evaluate(e=>e.clientWidth),small=await wide()
  assert.equal(await p.isVisible('#xcThings'),false)
  await p.click('[data-sight=lines]');await p.click('[data-sight=large]')
  assert(await p.isVisible('#xcThings')&&await wide()>small*1.5,'large picture with lines')
  await p.click('#xcSteps a[href$="/lost"]');await p.waitForSelector('[data-five]')
  assert(await p.isVisible('#xcThings')&&await wide()>small*1.5&&await drawn()>100,'large picture in the next exercise')
  await p.click('[data-sight=lines]');await p.click('[data-sight=large]');assert.equal(await wide(),small)
  // Without a connection the lines take the place of the picture, and it comes back with the next exercise.
  await p.route('**/charts/view/**',r=>r.abort());await p.reload();await p.waitForFunction(()=>/did not load/.test(document.getElementById('xcCredit').textContent))
  assert.equal(await p.isVisible('#xcThings'),true)
  await p.unroute('**/charts/view/**');await p.click('#xcSteps a[href$="/fly"]');assert(await drawn()>100,'the picture does not come back')
  assert.match(await text('#xcCredit'),/^Satellite/);assert.equal(await p.isVisible('#xcThings'),false)
  await p.click('#xcSteps a[href$="/lost"]');await p.waitForSelector('[data-five]')
  // Lost: every position has landmarks and lies on the chart. Two bearings cross where the aircraft is.
  const press=s=>p.click(s)
  for(let i=0;i<12;i++){
   const l=await value(()=>{const c=crossCountry.tools,l=c.lost,b=c.box;return {p:l.p,shown:l.p.x>b.x&&l.p.x<b.x+b.w&&l.p.y>b.y&&l.p.y<b.y+b.h,start:c.dist(l.c,l.p),dr:c.dist(c.drift(l.c,l.heading+c.VAR,120,{from:0,kt:0},l.min),l.p),r:28*l.min/60}})
   assert(l.p.x>=6&&l.p.x<=52&&l.p.y>=6&&l.p.y<=51&&l.shown&&l.start>=7&&l.dr<=l.r,JSON.stringify(l))
   await press('#xcAgain')
  }
  assert.equal(await p.isDisabled('#xcGuess'),true)
  for(const a of ['dr','SAC','LIN'])await press('[data-aid="'+a+'"]')
  assert.equal(await p.locator('#xcLive .aid').count(),4)
  for(const i of [0,1,3])await press('[data-five="'+i+'"]')
  assert.match(await text('#xcSay'),/position uncertain/)
  const tap=off=>p.evaluate(off=>{const m=document.getElementById('xcMap'),l=crossCountry.tools.lost.p,r=m.getBoundingClientRect();const b=crossCountry.tools.box,k=Math.min(r.width/b.w,r.height/b.h);return {x:r.left+r.width/2+(l.x+off-b.x-b.w/2)*k,y:r.top+r.height/2-(l.y-b.y-b.h/2)*k}},off).then(q=>p.mouse.click(q.x,q.y))
  await tap(1);await press('#xcGuess');assert.match(await text('#xcSay'),/Found\./)
  await press('#xcAgain');await tap(await value(()=>crossCountry.tools.lost.p.x<crossCountry.tools.box.x+crossCountry.tools.box.w/2?4.5:-4.5));await press('#xcGuess');assert.match(await text('#xcSay'),/Not there\./)
  await press('#xcGo');await p.waitForSelector('[data-to]')
  assert.match(await p.evaluate(()=>location.hash),/divert/)
  // From every point of the chart, the cases that the page offers leave an airport that suits.
  assert.deepEqual(await value(()=>{const c=crossCountry.tools,out=[];for(let x=5;x<=52;x+=4)for(let y=5;y<=51;y+=4)for(let n=0;n<6;n++){c.newDivert({x,y});if(!c.suited().length)out.push([x,y,c.divert.s.say])}c.newDivert();return out}),[])
  await p.goto(base+'#crosscountry/plan');await p.goto(base+'#crosscountry/divert');await p.waitForSelector('[data-to]')
  // Diversion: each case leaves a suitable airport, a wrong choice gets a reason, and good answers give a full score.
  // From the practice area the cases lead to Franklin or Westover Amador, and one of them only to Rio Vista.
  assert.deepEqual(await value(()=>{const c=crossCountry.tools,first={};for(let n=0;n<300;n++){c.newDivert();const d=c.divert;(first[c.scenarios.indexOf(d.s)]??=new Set).add(c.suited()[0].id)}c.newDivert();if(!first[6].has('riu'))return 'Rancho Murieta counts in an emergency';delete first[6];return Object.fromEntries(Object.entries(first).map(([k,v])=>[k,[...v].sort().join()]))}),{0:'mcc',1:'mhr',2:'f72,jaq',3:'jaq',4:'o88',5:'mhr'})
  await p.goto(base+'#crosscountry/plan');await p.goto(base+'#crosscountry/divert');await p.waitForSelector('[data-to]')
  const seen=new Set,all=await value(()=>crossCountry.tools.scenarios.length)
  for(let n=0;n<160&&seen.size<all;n++){
   const d=await value(()=>{const c=crossCountry.tools;return {say:c.divert.s.say,urgent:!!c.divert.s.urgent,to:c.suited().map(a=>a.id),no:c.airports.filter(a=>c.against(a)).map(a=>a.id)}})
   assert(d.to.length&&d.no.includes('riu')!==d.urgent,JSON.stringify(d))
   if(seen.has(d.say)){await p.evaluate(()=>{crossCountry.tools.divert.stage=9});await p.evaluate(()=>{const c=crossCountry.tools.divert;c.stage=4;c.field=crossCountry.tools.airports[0];c.plotter=true;crossCountry.open('divert')});await press('[data-entry="0"]');await press('#xcAgain');continue}
   seen.add(d.say)
   if(d.no.includes('riu')){await press('[data-to=riu]');assert.match(await text('#xcSay'),/only to practice emergency landings|has no tower/)}
   await press('[data-to='+d.to[0]+']')
   assert.match(await text('#xcSay'),/The nearest airport that suits/)
   // Leaving and coming back must not block the page or count anything twice.
   await press('#xcSteps a[href$="/plan"]');await press('#xcSteps a[href$="/divert"]');await press('[data-to='+d.to[0]+']')
   await press('#xcNext')
   const s=await value(()=>{const c=crossCountry.tools,d=c.divert;return c.sums(d.p,d.field,d.wind)})
   await p.fill('#xcF0',String(Math.round(s.mc)));await p.fill('#xcF1',String(Math.round(s.d)));await p.selectOption('#xcF2',s.mc<180?'5500':await value(()=>{const c=crossCountry.tools,d=c.divert;return c.highest(d.p,d.field).top>3500})?'6500':'4500')
   await press('.xcAsk .btn');assert.equal(await p.locator('.xcAsk .good').count(),3,await text('#xcPart'))
   await press('#xcNext')
   await press('[data-act="0"]');await press('#xcSteps a[href$="/plan"]');await press('#xcSteps a[href$="/divert"]')
   if(seen.size===2){await press('[data-act="2"]');assert.match(await text('#xcSay'),/First: turn/)}
   for(const i of [0,1,2])await press('[data-act="'+i+'"]')
   await press('#xcNext')
   // Top of descent: the height counts down to the field, not to the pattern altitude. With a bad engine the page asks for the glide.
   const down=await value(()=>{const d=crossCountry.tools.divert;return (d.alt-d.field.elev)/1000*(d.s.urgent?1.45:3)})
   await p.fill('#xcF0',s.min.toFixed(1));await p.fill('#xcF1',s.fuel.toFixed(1));await p.fill('#xcF2',down.toFixed(1))
   await press('.xcAsk .btn');assert.equal(await p.locator('.xcAsk .good').count(),3,await text('#xcPart'))
   await press('#xcNext')
   assert.equal(await p.locator('[data-entry]').count(),await value(()=>{const a=crossCountry.tools.divert.field;return a.tower?2:a.id==='mcc'?4:3}))
   await press('[data-entry="0"]')
   assert.match(await text('#xcSay'),/\d of 8 answers were good/)
   const score=+(await text('#xcSay')).match(/(\d) of 8/)[1];assert(score>=6,'score '+score)
   await press('#xcAgain')
  }
  assert.equal(seen.size,all)
  // The height over the field: 1,000 ft above the pattern, but never inside Class C or D. At McClellan Class C begins at 1,600 ft.
  const arrive=(id,low,comes,entry)=>p.evaluate(([id,low,comes,entry])=>{
   const c=crossCountry.tools,a=c.airports.find(a=>a.id===id),r=comes*Math.PI/180
   do c.newDivert({x:a.x+Math.sin(r)*12,y:a.y+Math.cos(r)*12});while(c.divert.s.urgent)
   Object.assign(c.divert,{stage:4,field:a,low:{from:low,kt:10}});crossCountry.open('divert')
   const ways=[...document.querySelectorAll('[data-entry]')].map(b=>b.textContent);document.querySelector('[data-entry="'+entry+'"]').click()
   return {ways,text:document.getElementById('xcSay').textContent}
  },[id,low,comes,entry])
  const heights=await value(()=>{const c=crossCountry.tools;return Object.fromEntries(c.airports.filter(a=>!a.tower).map(a=>[a.id,[c.over(a),a.tpa,c.space.some(s=>s.kind!=='A'&&c.inside(a,s.ring)&&c.over(a)>=s.from&&c.over(a)<=s.to)]]))})
  assert.deepEqual(heights,{mcc:[1500,1153,false],lhm:[2200,1200,false],f72:[2100,1100,false],o88:[2100,1100,false],jaq:[3700,2700,false],riu:[1900,944,false],dwa:[2100,1100,false]})
  for(const low of [160,340]){
   const right=await arrive('mcc',low,90,1),wrong=await arrive('mcc',low,90,3)
   assert.match(right.ways.join(),/2,200 ft.*1,500 ft/);assert.match(right.text,/Right\..*Cross at 1,500 feet.*350 feet above it/);assert.match(wrong.text,/Not like that\..*inside Class C.*1,600/)
  }
  assert.match((await arrive('dwa',160,90,1)).text,/Right\..*Cross at 2,100 feet.*Parachutes/)
  assert.match((await arrive('jaq',200,100,0)).text,/Right\..*on your side/)
  // Close to the field there is no top of descent any more, and a rough engine keeps its height.
  const late=async(id,urgent,nm)=>{
   await p.evaluate(([id,urgent,nm])=>{const c=crossCountry.tools,a=c.airports.find(a=>a.id===id);do c.newDivert({x:a.x+nm,y:a.y});while(!!c.divert.s.urgent!==urgent);Object.assign(c.divert,{stage:3,field:a,alt:3500});crossCountry.open('divert')},[id,urgent,nm])
   for(const i of [0,1,2])await p.fill('#xcF'+i,'5')
   await press('.xcAsk .btn');return text('#xcSay')
  }
  assert.match(await late('mcc',false,4.5),/Start down now.*too high.*outside Class C/)
  assert.match(await late('mcc',false,25),/before the field.*stop at 1,500 feet/)
  assert.match(await late('riu',true,9),/Keep your height/)
  await value(()=>crossCountry.tools.newDivert())
  // A narrow phone does not scroll sideways on the flight pages.
  const size=p.viewportSize()
  for(const width of [320,390]){
   await p.setViewportSize({width,height:844})
   for(const at of ['flight','maneuvers','crosscountry/plan','crosscountry/divert']){await p.goto(base+'#'+at);await p.waitForTimeout(150);assert(await value(()=>document.documentElement.scrollWidth<=innerWidth),at+' is wider than '+width)}
  }
  await p.setViewportSize(size)
  // Short runways are not in use: at Rio Vista always 07 or 25.
  assert.deepEqual(await value(()=>{const c=crossCountry.tools,out=new Set;for(let from=0;from<360;from+=30){c.newDivert();Object.assign(c.divert,{stage:4,field:c.airports.find(a=>a.id==='o88'),low:{from,kt:10}});crossCountry.open('divert');out.add(document.getElementById('xcPart').textContent.match(/Runway in use(\d+)/)[1])}c.newDivert();return [...out].sort()}),['07','25'])
  // The school's checks lead to the exercises, and the exercises name the check.
  assert.match(await text('#xcCheck'),/Stage 2 check.*VI\.C/)
  assert.equal(await p.getAttribute('[data-page=flight]','aria-current'),'page')
  for(const at of ['#crosscountry','#crosscountry/nothing']){await p.goto(base+at);await p.reload();assert.equal(await p.evaluate(()=>document.querySelector('#xcSteps [aria-current]').hash),'#crosscountry/plan')}
 },
 // Maneuvers: every path reaches its targets, the page plays them, and mass, wind and camera change the drawing.
 async maneuvers({p,base}){
  await p.goto(base+'#maneuvers')
  const bad=await p.evaluate(()=>maneuvers.flatMap(m=>{
   const out=[],say=t=>out.push(m.id+': '+t),peak=(all,k)=>Math.max(...all.map(s=>Math.abs(s[k])))
   if(new Set(maneuvers.map(x=>x.id)).size!==maneuvers.length||!/^[a-z-]+$/.test(m.id))say('id')
   for(const t of [m.name,m.lead,m.group,...m.steps.flatMap(s=>s.slice(0,2)),...m.errors])if(!t||t.length<4)say('short text '+t)
   if(m.errors.length<4)say('errors')
   for(const [at] of m.see){const s=byId(at.split('/')[0]);if(!s||!validTopic(s,at.split('/')[1]))say('lab view '+at)}
   if(!Array.isArray(m.from)||!/^p\.[\d-]+( (to|and) [\d-]+)?$/.test(m.from[1]))say('source')
   const c=m.check
   if(!c?.tasks.length||c.tasks.some(([code,name])=>!/^(III|IV|V|VII|VIII|IX)\.[A-N]$/.test(code)||!name)||!/^p\.\d+( to \d+)?$/.test(c.page)||c.looks.length<3||!c.limits.length)say('check')
   if(!m.mass&&/\{(climb|cruise|approach)\}/.test(JSON.stringify(m)))say('speeds without mass')
   if(m.path.some(([i],k)=>i<(m.path[k-1]?.[0]??0))||new Set(m.path.map(x=>x[0])).size!==m.steps.length)say('steps of the path')
   for(const i of m.mass?[0,1,2,3]:[3])for(const kt of m.wind?[0,m.wind.kt,m.wind.max]:[0]){
    const run=fly(m,speedsFor(i),kt),a=run.all,e=a.at(-1),end='mass '+i+' wind '+kt+' '
    if(a.some(s=>Object.values(s).some(v=>!Number.isFinite(v))))say(end+'no number')
    if(a.some((s,k)=>k&&s.t<a[k-1].t))say(end+'time')
    if(Math.min(...a.map(s=>s.alt))<(m.floor??0)-1)say(end+'too low')
    if(m.ground?.runway&&Math.abs(e.x)>3)say(end+'not on the centreline: '+e.x)
    if(m.ground?.runway&&e.alt<1&&e.y>m.ground.runway)say(end+'behind the runway')
    if(!['steep','rectangle','s-turns','emergency-descent','unusual-attitudes'].includes(m.id)&&peak(a,'bank')>30)say(end+'bank '+peak(a,'bank'))
    if(['pattern','short-landing','soft-landing'].includes(m.id)&&a.some(s=>s.alt>60&&s.alt<300&&s.flaps===2&&(()=>{const q=a.find(x=>x.t>=s.t+8);return q&&q.alt>40&&(s.alt-q.alt)/(q.t-s.t)*60>530})()))say(end+'sinks too fast on final')
   }
   return out
  }))
  assert.deepEqual(bad,[])
  const values=await p.evaluate(()=>{
   const run=id=>fly(maneuvers.find(m=>m.id===id),speedsFor(3)),mid=(r,i)=>momentAt(r,(r.steps[i]+(r.steps[i+1]??r.time))/2),steep=mid(run('steep'),2),around=run('around'),base=run('pattern')
   return {bank:steep.bank,circle:360/Math.abs((momentAt(run('steep'),20).hdg-momentAt(run('steep'),18).hdg)*180/Math.PI/2),down:mid(around,0).gs/KNOT,up:momentAt(around,(around.steps[2]+around.steps[3])/2).gs/KNOT,
    first:Math.max(...around.all.filter(s=>s.step===1).map(s=>Math.abs(s.bank))),least:Math.min(...around.all.filter(s=>s.step===2).map(s=>Math.abs(s.bank))),high:Math.max(...base.all.map(s=>s.alt)),off:Math.min(...base.all.map(s=>s.x))/6076}
  })
  assert(Math.abs(values.bank+45)<1.5&&Math.abs(values.circle-33)<1.5,JSON.stringify(values))
  assert(Math.abs(values.down-115)<1&&values.up<86&&values.first>values.least*1.7,JSON.stringify(values))
  assert(Math.abs(values.high-1000)<5&&values.off<-.75&&values.off>-1.2,JSON.stringify(values))
  // The list, then one maneuver. Flight is marked in the navigation.
  assert.equal(await p.locator('#mvAll .paths a').count(),await p.evaluate(()=>window.maneuvers.length))
  assert.equal(await p.getAttribute('[data-page=flight]','aria-current'),'page')
  // The three stage checks of the school lead the page, in the school's order, with the FAA code behind each task.
  const table=await p.evaluate(()=>{
   const good=at=>{const [kind,id,view]=at.split('/')
     return kind==='maneuvers'?maneuvers.some(m=>m.id===id):kind==='oral'?!id||asks.some(q=>q.id===id):kind==='crosscountry'?id in crossCountry.steps:kind==='flight'?trip.some(p=>p.id===id):!!byId(id)&&validTopic(byId(id),view)}
   const keys=list=>list.split(' ').filter(Boolean),{items,list,rest}=stages,used=new Set([...list.flatMap(s=>s.parts.flatMap(p=>keys(p[1]))),...keys(rest)])
   return {order:list.map(s=>s.id),unknown:[...used].filter(k=>!items[k]),unused:Object.keys(items).filter(k=>!used.has(k)),broken:Object.values(items).flatMap(x=>x.slice(2)).filter(at=>!good(at)),
    twice:list.filter(s=>{const k=s.parts.flatMap(p=>keys(p[1]));return new Set(k).size!==k.length}).map(s=>s.id),codes:[...new Set([...used].flatMap(k=>items[k][1].split(/[ ,]+/)))]}
  })
  assert.deepEqual(table.order,['stage-1','stage-2','stage-3'])
  for(const k of ['unknown','unused','broken','twice'])assert.deepEqual(table[k],[],k)
  assert.deepEqual('III.A III.B IV.A IV.B IV.C IV.D IV.E IV.F IV.M IV.N V.A V.B VI.A VI.B VI.C VI.D VII.A VII.B VII.C VII.D VIII.A VIII.B VIII.C VIII.D VIII.E VIII.F IX.A IX.B IX.C IX.D'.split(' ').filter(c=>!table.codes.includes(c)),[])
  const tasks=()=>p.$$eval('#mvStages .tasklist li',a=>a.map(x=>x.textContent)),one=await tasks()
  await p.click('#mvStages a[href="#maneuvers/stage-2"]')
  await p.waitForFunction(()=>document.querySelector('#mvStages .switch [aria-current]')?.hash==='#maneuvers/stage-2')
  const two=await tasks(),at=n=>two.findIndex(x=>x.startsWith(n))
  assert.notDeepEqual(one,two)
  assert(at('Pilotage')>0&&at('Pilotage')<at('Lost procedures')&&at('Lost procedures')<at('Diversion')&&at('Diversion')<at('Traffic pattern'),two.join(' | '))
  assert.match(await p.textContent('#checkTasks'),/nobody fails on them/)
  await p.goto(base+'#maneuvers');await p.reload()
  assert.equal(await p.evaluate(()=>document.querySelector('#mvStages .switch [aria-current]').hash),'#maneuvers/stage-2','the page remembers the check')
  await p.click('#mvAll .paths a[href="#maneuvers/pattern"]')
  await p.waitForSelector('#mvSky')
  assert.match(await p.textContent('#mvCheck'),/In the check.*Stage 1 check.*III\.BTraffic patterns.*What the examiner looks for.*±100 ft.*UNVERIFIED — check p\.16 to 20/)
  assert.equal(await p.evaluate(()=>document.activeElement.id),'mvName')
  assert.match(await p.title(),/^Traffic pattern/)
  const picture=()=>p.evaluate(()=>document.getElementById('mvSky').toDataURL().length+document.getElementById('mvSky').toDataURL().slice(-4000)),first=await picture()
  // A step flies only itself and stops before the next one.
  await p.evaluate(()=>{mv.rate=60})
  await p.click('#mvSteps [data-step="6"]')
  assert.match(await p.textContent('#mvNow'),/^7Abeam the threshold/)
  await p.waitForFunction(()=>!mv.playing&&mv.t>mv.run.steps[6]+20)
  assert.match(await p.textContent('#mvNow'),/^7Abeam/)
  const live=()=>p.$$eval('#mvLive div',a=>Object.fromEntries(a.map(d=>[d.firstChild.textContent,d.lastChild.textContent])))
  assert.deepEqual([(await live()).KIAS,(await live()).Flaps,(await live()).MAP,(await live())['Height ft']],['80','T/O','13.0','800'])
  assert.notEqual(await picture(),first)
  // Play goes on to the end and then offers to start again.
  await p.click('#mvPlay')
  await p.waitForFunction(()=>!mv.playing&&mv.t===mv.run.time)
  assert.match(await p.textContent('#mvPlay'),/Again/)
  await p.click('#mvBar [data-go="-1"]')
  assert.match(await p.textContent('#mvNow'),/^11|^10/)
  // The mass changes the speeds in text, table and flight. The wind shows groundspeed and crab.
  await p.selectOption('#mvMass','1')
  assert.match(await p.textContent('#mvSteps'),/60 knots with flaps T\/O/)
  assert.match(await p.textContent('#mvFacts'),/Final−2\.5°2,70016LDG63/)
  await p.fill('#mvWind','12')
  assert.equal(await p.textContent('#mvKnots'),'12 kt')
  assert('Crab' in await live())
  await p.evaluate(()=>mvStep(5,false))
  assert(Math.abs(parseInt((await live()).Crab))>=3)
  for(const cam of ['above','follow','path']){const old=await picture();await p.click('[data-cam='+cam+']');assert.notEqual(await picture(),old)}
  const old=await picture(),box=await p.locator('#mvSky').boundingBox()
  await p.mouse.move(box.x+box.width/2,box.y+box.height*.8);await p.mouse.down();await p.mouse.move(box.x+box.width/2+120,box.y+box.height*.8+20,{steps:4});await p.mouse.up()
  assert.notEqual(await picture(),old)
  // Test yourself covers steps, table and live values. A cover opens by itself.
  await p.click('#mvQuiz')
  assert(await p.locator('#mvSteps .cover').count()>=11)
  assert.equal((await live()).KIAS,'?')
  await p.locator('#mvSteps .cover').first().click()
  assert.match(await p.textContent('#mvSteps li'),/Throttle MAX/)
  await p.click('#mvQuiz')
  assert.equal(await p.locator('#mvOne .cover').count(),0)
  // A lab from this page and back: the maneuver is still at the same moment.
  const t=await p.evaluate(()=>mv.t)
  await p.click('#mvOne .asks a')
  await lab(p,'G1000')
  await p.click('#return')
  await p.waitForSelector('#mvSky')
  assert.equal(await hash(p),'#maneuvers/pattern')
  assert.equal(await p.evaluate(()=>mv.t),t)
  // Keys, the next maneuver, an unknown one, and the search.
  await p.keyboard.press(']')
  assert.match(await p.textContent('#mvNow'),/^7/)
  await p.click('#mvOn')
  await p.waitForFunction(()=>document.title.startsWith('Go-around'))
  await p.goto(base+'#maneuvers/nothing')
  await p.waitForSelector('#mvAll .paths')
  await p.fill('#search','stall')
  await p.waitForSelector('#cards .paths a[href="#maneuvers/power-off"]')
  await p.goto(base+'#flight')
  await p.click('#phase-approach a[href="#maneuvers/pattern"]')
  await p.waitForSelector('#mvSky')
 },
 // References: every source is in the list once, a mark changes the tag on this device, and the result can be copied.
 async references({p,base}){
  await p.goto(base+'#numbers')
  await p.click('#numbers .more a')
  await p.waitForSelector('#refAll details')
  assert.equal(await p.getAttribute('[data-page=numbers]','aria-current'),'page')
  const count=await p.evaluate(()=>{
   const pages=new Set(sources.map(r=>r.id)),blocks=new Set(Object.values(window.sheets).flatMap(f=>[...f.limits,...f.checks,...f.fails]))
   return {all:sources.length,ids:pages.size,least:blocks.size+legs.length+window.oral.reduce((n,q)=>n+q.parts.length,0)+window.maneuvers.length,
    labs:window.references.labs.filter(([,,lab])=>lab!=='integrated'&&!byId(lab)).length,bad:sources.filter(r=>!r.doc||!r.page||!r.title||r.text.length<8||/\{|undefined|object Object/.test(r.text+r.title)).map(r=>r.title+': '+r.text),
    school:sources.filter(r=>/\bEVA\b/.test(r.doc+r.text)).length}
  })
  assert.equal(count.ids,count.all)
  assert(count.all>=count.least*.97,JSON.stringify(count))
  assert.deepEqual([count.labs,count.bad,count.school],[0,[],0])
  // The documents are closed at first. An open one shows its entries in the order of the pages.
  assert.equal(await p.locator('#refAll li').count(),0)
  const school=p.locator('#refAll details[data-doc="School procedures Rev. 5"]')
  await school.locator('summary').click()
  await p.waitForFunction(()=>document.querySelectorAll('#refAll li').length>100)
  const pages=(await school.locator('h4').allTextContents()).map(t=>+t.match(/\d+/)?.[0]).filter(Boolean)
  assert.deepEqual(pages,[...pages].sort((a,b)=>a-b))
  // One entry matches, one differs. The tag changes in the numbers, the rest keeps it.
  await p.fill('#search','glide p.30')
  const row=p.locator('#refAll li',{has:p.locator('strong',{hasText:/^Glide$/})}).first()
  await row.locator('[data-mark=ok]').click()
  assert.match(await p.textContent('#refDone'),/^1 of \d+ compared$/)
  await p.fill('#search','')
  await school.locator('li').first().locator('[data-mark=no]').click()
  await p.fill('#refAll li input','Page 7 says "brakes" & more')
  await p.keyboard.press('Tab')
  assert.match(await p.textContent('#refDone'),/^2 of \d+ compared, 1 differs$/)
  await p.context().grantPermissions(['clipboard-read','clipboard-write'])
  await p.click('#refCopy')
  await p.waitForSelector('#toast:not([hidden])')
  const text=await p.evaluate(()=>navigator.clipboard.readText())
  assert.match(text,/2 of \d+\n.*DIFFERS: Page 7 says "brakes" & more \| \w+\n.*Glide \| matches \| \w+$/)
  await p.click('#refParts [data-part=differs]')
  assert.equal(await p.locator('#refAll li').count(),1)
  assert.equal(await p.inputValue('#refAll li input'),'Page 7 says "brakes" & more')
  await p.reload()
  await p.goto(base+'#numbers/fails')
  await p.fill('#search','glide')
  assert.match(await p.locator('#all .facts',{has:p.locator('h4',{hasText:/^Glide/})}).first().textContent(),/Rev\. 5, p\.30 compared by you/)
  assert(await p.locator('#all .source',{hasText:'UNVERIFIED'}).count()>0)
  // An id in references.js takes the tag away for everybody, as long as text and page stay the same.
  const id=text.trim().split(' ').at(-1)
  await p.evaluate(()=>localStorage.clear())
  await p.route('**/references.js',async r=>{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replace('checked:[',"checked:['"+id+"',")})})
  await p.reload()
  await p.fill('#search','glide')
  assert.match(await p.locator('#all .facts',{has:p.locator('h4',{hasText:/^Glide/})}).first().locator('.source').textContent(),/Rev\. 5, p\.30$/)
 },
 // Oral practice: the questions are complete, one unfolds part by part, the lab answers it, the mock oral ends with a result.
 async oral({p,base}){
  await p.goto(base+'#oral')
  await p.waitForSelector('.asks a')
  // Every entry of oral.js is complete, and no lab view of an answer has another name now.
  assert.deepEqual(await p.evaluate(()=>window.oral.filter((q,i,all)=>!/^[a-z0-9-]+$/.test(q.id)||all.findIndex(x=>x.id===q.id)!==i||!['scenario','explain'].includes(q.kind)||!byId(q.about)||!q.title||!q.parts?.length||q.kind==='scenario'&&!q.parts[0].now).map(q=>q.id)),[])
  assert.deepEqual(await p.evaluate(()=>asks.flatMap(q=>q.parts.filter(x=>!x.ask?.endsWith(q.id==='electrical-system'||/^(Describe|Explain|Follow|Name)/.test(x.ask)||/instead\.$|START\.$/.test(x.ask)?'':'?')||x.points.length<2||x.points.some(t=>t.length<4||/[.*]$|\*/.test(t))||x.from?.length!==2||x.see&&(!x.s||!/\S{3}/.test(x.see[1])||x.see[1].split('*').length%2===0)).map(x=>q.id+': '+x.ask))),[])
  assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(window.oral)),/\bEVA\b/)
  // Every control that an answer names between stars is still in that lab.
  const named=await p.evaluate(()=>asks.flatMap(q=>q.parts.filter(x=>x.s).flatMap(x=>[...x.see[1].matchAll(/\*([^*]+)\*/g)].map(m=>[html(x.s),m[1],q.id])))),pages={}
  const plain=text=>text.replace(/&amp;/g,'&').toLowerCase()
  assert(named.length>150)
  assert.deepEqual(named.filter(([file,name])=>!(pages[file]??=plain(fs.readFileSync(path.join(__dirname,'public',file),'utf8').split('base64,').map((x,i)=>i?x.slice(x.search(/[^\w+/=]/)):x).join(''))).includes(plain(name))),[])
  const all=await p.evaluate(()=>asks.length),stories=await p.evaluate(()=>asks.filter(q=>q.kind==='scenario').length)
  assert(all>40&&stories>15)
  assert.equal(await p.locator('.asks a').count(),all)
  await p.click('#oralParts [data-part=scenario]')
  assert.equal(await p.locator('.asks a').count(),stories)
  await p.click('#oralParts [data-part=review]')
  assert.match(await p.textContent('#oralAll'),/Nothing to review/)
  await p.click('#oralParts [data-part=all]')
  // The search field narrows the questions. Enter opens the first one.
  await p.fill('#search','light gun signals')
  assert.match(await p.textContent('#oralAll'),/No matching question/)
  await p.fill('#search','flashing green')
  assert.equal(await p.locator('.asks a').count(),1)
  await p.press('#search','Enter')
  await p.waitForFunction(()=>location.hash==='#oral/no-radio'&&!document.querySelector('#question').hidden)
  await p.click('.way a')
  await p.waitForFunction(()=>location.hash==='#oral'&&!document.querySelector('#oralHome').hidden)
  assert.equal(await p.inputValue('#search'),'flashing green')
  await p.press('#search','Escape')
  assert.equal(await p.locator('.asks a').count(),all)
  // One scenario: the answer and the next part stay hidden until the student asks for them.
  await p.click('.asks a[href="#oral/alternator"]')
  await p.waitForFunction(()=>document.activeElement.tagName==='H2')
  assert.equal(await p.evaluate(()=>document.activeElement.textContent),await p.textContent('#question h2'))
  assert.equal(await p.locator('#question article').count(),1)
  assert.equal(await p.locator('#question input').count(),0)
  await p.click('[data-act=show]')
  assert.equal(await p.evaluate(()=>document.activeElement.type),'checkbox')
  assert.equal(await p.locator('.see').count(),1)
  assert.match(await p.textContent('#question .source'),/UNVERIFIED — check p\.\d/)
  await p.keyboard.press('Space')
  await p.locator('#question input').nth(1).check()
  // The lab opens at the view of this answer, with the question beside it. The way back keeps the ticks.
  await p.click('.see')
  await lab(p,'The red ALTERNATOR message · Electrical')
  assert.equal(await hash(p),'#oral/alternator/1')
  assert.match(await p.textContent('#leg'),/Try it.*Fail ALT.*UNVERIFIED/s)
  assert.equal(await p.locator('#leg .said').count(),2)
  assert.equal(await p.isVisible('#next'),false)
  await p.waitForFunction(()=>shown==='system')
  await p.frameLocator('#stage iframe').getByRole('button',{name:'Standby',exact:true}).first().click()
  await p.waitForFunction(()=>shown==='standby')
  assert.equal(await hash(p),'#oral/alternator/1')
  await p.frameLocator('#stage iframe').locator('body').press('[')
  await p.waitForFunction(()=>location.hash==='#oral/alternator'&&!document.querySelector('iframe'))
  assert.equal(await p.locator('#question input:checked').count(),2)
  assert.equal(await p.evaluate(()=>document.activeElement.className),'see')
  // The next parts unfold. After the last one the result counts all of them.
  const parts=await p.evaluate(()=>askOf('alternator').parts.length),points=await p.evaluate(()=>askOf('alternator').total)
  for(let i=1;i<parts;i++){
   assert.equal(await p.locator('.result').count(),0)
   await p.click('[data-act=more]')
   assert.equal(await p.locator('#question article').count(),i+1)
   assert.equal(await p.evaluate(()=>document.activeElement.tagName),'H3')
   await p.click('[data-act=show]')
  }
  assert.match(await p.textContent('.result'),new RegExp('You said 2 of '+points+' points.*To review'))
  await p.click('article:last-of-type [data-act=all]')
  const last=await p.locator('article:last-of-type input').count()
  assert.match(await p.textContent('.result'),new RegExp('You said '+(2+last)+' of '+points))
  await p.reload()
  await p.click('.way a')
  await p.waitForFunction(()=>!document.querySelector('#oralHome').hidden)
  assert.match(await p.textContent('#oralDone'),/^1 of \d+ questions answered, 1 to review/)
  await p.click('#oralParts [data-part=review]')
  assert.equal(await p.locator('.asks a').count(),1)
  assert.equal(await p.textContent('.asks em'),2+last+'/'+points)
  // An answered question starts again from its beginning.
  await p.click('.asks a')
  await p.waitForFunction(()=>!document.querySelector('#question').hidden)
  assert.equal(await p.locator('#question input').count(),0)
  await p.click('[data-page=oral]')
  await p.waitForFunction(()=>!document.querySelector('#oralHome').hidden)
  // The mock oral: eight different questions, three of them scenarios. It survives a reload and ends with a result.
  await p.click('#mock')
  await p.waitForSelector('#question h3')
  const list=await p.evaluate(()=>mock.list)
  assert.equal(new Set(list).size,8)
  assert.deepEqual(await p.evaluate(()=>mock.list.map(id=>askOf(id).kind==='scenario')),[false,false,true,false,true,false,false,true])
  assert(await p.evaluate(()=>new Set(mock.list.map(id=>askOf(id).about)).size)>=6)
  for(const [i,id] of list.entries()){
   await p.waitForFunction(id=>location.hash==='#oral/'+id&&document.querySelectorAll('#question article').length===1,id)
   assert.match(await p.textContent('.way'),new RegExp('Mock oralQuestion '+(i+1)+' of 8'))
   if(i===2){
    await p.click('.way a')
    await p.waitForFunction(()=>!document.querySelector('#oralHome').hidden)
    await p.reload()
    assert.match(await p.textContent('#mock'),/Continue the mock oral: question 3 of 8/)
    await p.click('#mock')
    await p.waitForSelector('[data-act=show]')
   }
   for(;;){
    await p.click('[data-act=show]')
    if(i)await p.click('article:last-of-type [data-act=all]')
    if(!await p.locator('[data-act=more]').count())break
    await p.click('[data-act=more]')
   }
   assert.equal(await p.textContent('[data-act=next]'),i<7?'Next question':'See the result')
   await p.click('[data-act=next]')
  }
  await p.waitForSelector('#mockResult h3')
  assert.equal(await hash(p),'#oral')
  assert.equal(await p.locator('#mockResult em.good').count(),7)
  const [got,of]=(await p.textContent('#mockResult h3')).match(/\d+/g).map(Number)
  assert.equal(of-got,await p.evaluate(id=>askOf(id).total,list[0]))
  assert.match(await p.textContent('#mock'),/Start a new mock oral/)
  // Beside a lab, Numbers ends with its questions. A shared address of an answer that was not given yet keeps the points hidden.
  await p.goto(base+'#lab/brakes')
  await lab(p,'Brake System')
  if(!await p.isVisible('#sheet'))await p.click('#facts')
  assert(await p.locator('#sheet .oral a').count()>=2)
  await p.goto(base+'#oral/brakes/2')
  await lab(p,'Brakes and parking brake')
  assert.equal(await p.locator('#leg ul').count(),0)
  await p.click('#return')
  await p.waitForFunction(()=>location.hash==='#oral/brakes'&&document.querySelectorAll('#question article').length===1)
  // Unknown questions open the page. The history clears.
  await p.goto(base+'#oral/unknown')
  await p.waitForFunction(()=>!document.querySelector('#oralHome').hidden)
  await p.click('#help')
  await p.click('#forget')
  assert.match(await p.textContent('#oralDone'),new RegExp('^'+all+' questions'))
  assert.equal(await p.isVisible('#mockResult'),false)
  assert.equal(await p.locator('.asks em').count(),0)
  // Small screens: no part is wider than the screen.
  for(const width of [320,375,768]){
   await p.setViewportSize({width,height:760})
   for(const at of ['#oral','#oral/intake-blocked']){
    await p.goto(base+at)
    await p.waitForSelector(at==='#oral'?'.asks a':'#question h3')
    if(await p.locator('#question [data-act=show]').count()&&at!=='#oral')await p.click('[data-act=show]')
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+at)
   }
  }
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
  // The spark booster has power only while the starter turns, and only with its fuse closed.
  await p.goto(base+'#lab/starting/boost')
  const row=k=>inside.locator('#sparks .lit[data-row='+k+']').waitFor(),spark=()=>inside.locator('#sparks').evaluate(e=>[e.hidden,e.querySelector('.lit')?.dataset.row,[...document.querySelectorAll('#data div')].find(d=>d.textContent.startsWith('Spark')).textContent.slice(5),document.querySelector('#title').textContent])
  await row('on')
  assert.deepEqual(await spark(),[false,'on','Boosted','The booster gives a strong spark'])
  await inside.locator('#fuse').click()
  await row('off')
  assert.deepEqual(await spark(),[false,'off','Weak','The booster has no power'])
  await inside.locator('#fuse').click()
  await inside.locator('#camera').selectOption('boost')
  await step(5)
  await row('run')
  assert.deepEqual(await spark(),[false,'run','Available','The booster is off again'])
  await inside.locator('#camera').selectOption('engine')
  await inside.locator('#sparks').waitFor({state:'hidden'})
  // SlickSTART in detail: a page over the lab. The two contacts decide when the left plug sparks.
  await p.goto(base+'#lab/starting/slickstart')
  await inside.locator('#slickPage[open]').waitFor()
  const at=async(run,fault,k)=>{
   await inside.locator('[data-run='+run+']').click()
   await inside.locator('[data-case='+fault+']').click()
   await inside.locator('#slickTurn').evaluate((e,k)=>{e.value=k;e.dispatchEvent(new Event('input'))},k)
   return inside.locator('#slickPage').evaluate(()=>['slickLeft','slickRight'].map(i=>document.getElementById(i).textContent))
  }
  const late='strong sparks, several',hold='grounded by the key'
  for(const [run,fault,k,left,right] of [
   ['start','none',-40,'no spark',hold],['start','none',-20,'no spark',hold],['start','none',5,late,hold],['start','none',59,late,hold],['start','none',61,'no spark',hold],
   ['start','fuse',-20,'one weak spark',hold],['start','fuse',5,'no spark',hold],['start','relay',5,late,hold],['start','right',-20,'no spark','one weak spark'],
   ['run','none',-20,'one strong spark','one strong spark'],['run','none',5,'no spark','no spark'],['run','fuse',-20,'one strong spark','one strong spark'],
   ['run','relay',-20,'no spark','one strong spark'],['run','relay',5,'one strong spark','no spark']])assert.deepEqual(await at(run,fault,k),[left,right],[run,fault,k].join(' '))
  await inside.locator('#slickSteps button').nth(3).click()
  assert.match(await inside.locator('#slickNow').textContent(),/again and again/)
  await inside.locator('#slickClose').click()
  await reads('#lab/starting/boost')
  await inside.locator('#slickOpen').click()
  await reads('#lab/starting/slickstart')
 },
 // The four pages with the details over a lab: open by address, show the right end of a case, close to a view of the lab.
 async details({p:first,base}){
  const cases=[
   ['electrical/regulator',[[['BAT and ALT','Control breaker out'],/Pin 1 has no power/],[['Belt broken'],/battery feeds everything/]]],
   ['controls/flapdrive',[[['LDG','LDG and limit stick'],/breaker has tripped/],[['T/O','All good'],/One light: T\/O/],[['Breaker out'],/lights are dark/]]],
   ['fuel/feed',[[['ON','Engine pump dead'],/the engine runs on/],[['OFF'],/Nothing moves the fuel/],[['All good','Both blocked'],/then change to the other tank/]]],
   ['oil/trouble',[[['Oil runs out'],/Emergency landing/],[['Pressure sender wrong'],/real pressure is 78 PSI/],[['Temperature sensor wrong'],/sensor has failed/]]]]
  // Two labs at a time: four would slow each other down without a graphics processor.
  await Promise.all([0,1].map(async()=>{
   const p=await first.context().newPage(),inside=p.frameLocator('#stage iframe'),page=inside.locator('#detailPage'),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   // On a slow computer the time of a frame lies before the click that started it.
   await p.addInitScript(()=>{const now=performance.now.bind(performance);performance.now=()=>now()+300})
   for(let x;x=cases.shift();){
    const [key,acts]=x
    await p.goto(base+'#lab/'+key)
    await inside.locator('#detailPage[open]').waitFor({timeout:30000})
    const now=page.locator('.kd-now')
    for(const [names,text] of acts){
     for(const n of names)await page.getByRole('button',{name:n,exact:true}).first().click()
     for(let i=0;i<160&&!text.test(await now.textContent());i++)await p.waitForTimeout(150)
     assert.match(await now.textContent(),text)
    }
    // Every step and every “Show it” works, and no drawing or text leaves the page.
    const said=await page.evaluate(async e=>{
     const out=[]
     for(const b of e.querySelectorAll('[data-step],[data-show]')){b.click();await new Promise(r=>setTimeout(r,60));out.push(e.querySelector('.kd-now').textContent)}
     return out
    })
    assert(said.length>7&&said.every(s=>s.length>20),key)
    assert.equal(await page.evaluate(e=>e.scrollWidth-e.clientWidth),0,key+' is too wide')
    assert.doesNotMatch(await page.textContent(),/\b(NaN|undefined|null|Infinity)\b/,key)
    await page.locator('[data-close]').click()
    await p.waitForFunction(key=>location.hash.startsWith('#lab/')&&!location.hash.endsWith(key),key)
    await inside.locator('[data-detail]:visible').first().click()
    await p.waitForFunction(key=>location.hash==='#lab/'+key,key)
    assert.deepEqual(errors,[],key)
   }
   await p.close()
  }))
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
  assert.equal(await p.getAttribute('#locate','href'),'explorer.html#fuel')
  await p.tap('#choices .views a')
  assert.equal(await wide(),0)
  // Numbers cover the lower part of the lab and close again. The title keeps its place beside the buttons.
  assert(await p.$$eval('.bar a,.bar button',all=>all.every(e=>e.getBoundingClientRect().right<=innerWidth)),'bar too wide')
  await p.tap('#facts')
  // A software renderer can delay the first frame of the slide-up animation.
  // Measure the existing geometry bounds after the panel has settled.
  await p.waitForSelector('#sheet:visible')
  await p.locator('#sheet').evaluate(e=>Promise.all(e.getAnimations().map(a=>a.finished)))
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
 // A tablet: the pages in a rail at the left, targets for a finger, Play always on the screen. A narrow window beside another app looks like a phone.
 async pad({p,base,context}){
  const tools=p=>({
   wide:()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),
   box:s=>p.$eval(s,e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width}}),
   go:async at=>{await p.evaluate(h=>location.hash=h,at);await p.waitForTimeout(250)}
  })
  const sizes=[[744,1133],[1133,744],[820,1180],[1180,820],[1024,1366],[1366,1024],[981,820]]
  await Promise.all([0,1,2].map(async()=>{for(let next;next=sizes.shift();){
   const [width,height]=next,p=await context.newPage(),{wide,box,go}=tools(p)
   p.setDefaultTimeout(20000)
   await p.setViewportSize({width,height})
   await p.goto(base)
   await p.waitForSelector('#rail button')
   const size=width+'x'+height+' '
   assert(await p.evaluate(()=>document.documentElement.classList.contains('pad')),size+'class pad is missing')
   const rail=await box('nav')
   assert(rail.x===0&&rail.width<100&&rail.bottom>=height-1,size+'rail '+JSON.stringify(rail))
   for(const at of ['hangar','flight','maneuvers','maneuvers/steep','maneuvers/pattern','maneuvers/stage-2','crosscountry/plan','crosscountry/fly','crosscountry/lost','crosscountry/divert','oral','oral/spin','saved','numbers','references','resources','app']){
    await go(at)
    assert.equal(await wide(),0,size+at+' is too wide')
    // An id that stands twice sends a lab into the wrong box.
    assert.deepEqual(await p.$$eval('[id]',all=>all.map(e=>e.id).filter((id,i,a)=>a.indexOf(id)!==i)),[],size+at+': id twice')
    const small=await p.$$eval('#home :is(a,button,select,summary)',all=>all.filter(e=>{const r=e.getBoundingClientRect();return r.width&&getComputedStyle(e).visibility==='visible'&&!e.closest('p,#mvSteps,.pin')&&Math.min(r.width,r.height)<36}).map(e=>e.id||e.className||e.textContent))
    assert.deepEqual(small,[],size+at+': targets too small')
    if(/^maneuvers\/(?!stage)/.test(at)){
     assert((await box('#mvBar')).bottom<=height,size+at+': Play is below the edge')
     assert((await box('#mvBox')).bottom-(await box('#mvBox')).y>=240,size+at+': drawing too low')
    }
   }
   await go('lab/cooling')
   await p.waitForSelector('#stage iframe')
   assert.equal(await wide(),0,size+'lab is too wide')
   assert(await p.$$eval('.bar a,.bar button',all=>all.every(e=>e.getBoundingClientRect().right<=innerWidth)),size+'lab bar is too wide')
   assert(await p.$eval('.title span',e=>e.scrollWidth<=e.clientWidth+1),size+'lab name is cut off')
   await p.close()
  }}))
  const {wide,box,go}=tools(p)
  // Held upright, a lab gives the model the whole width. The controls stand below it.
  for(const [width,height] of [[820,1180],[1024,1366]]){
   await p.setViewportSize({width,height})
   await go('hangar')
   await go('lab/cooling')
   const view=await (await p.waitForSelector('#stage iframe')).contentFrame()
   await view.waitForSelector('canvas')
   assert(await view.$$eval('canvas',(all,w)=>Math.max(...all.map(e=>e.getBoundingClientRect().width))>w*.9,width),width+': the model does not take the whole width')
  }
  // A finger may touch a step anywhere.
  await p.setViewportSize({width:1180,height:820})
  await go('maneuvers/steep')
  const step=await p.$eval('#mvSteps li:nth-child(2)',e=>{const r=e.getBoundingClientRect();return[r.right-12,r.bottom-8]})
  await p.touchscreen.tap(...step)
  await p.waitForFunction(()=>document.querySelector('#mvSteps [aria-current]')?.closest('li')===document.querySelector('#mvSteps li:nth-child(2)')||document.querySelector('#mvSteps li:nth-child(2)').matches('.on,.now,[aria-current]'))
  // The page about the app shows the steps for the iPad only.
  await go('app')
  assert(await p.isVisible('#onIpad')&&await p.isVisible('#besides'))
  for(const s of ['#onIphone','#onAndroid','#onDesk'])assert.equal(await p.isVisible(s),false,s)
  // Beside another app.
  for(const width of [678,639,507,375]){
   await p.setViewportSize({width,height:820})
   await go('hangar')
   const bar=await box('nav')
   assert(bar.y>700&&bar.width===width,width+': no bar at the bottom '+JSON.stringify(bar))
   for(const at of ['hangar','maneuvers/steep','numbers']){await go(at);assert.equal(await wide(),0,width+' '+at)}
  }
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
 // The app on the phone: starts without a connection, saves all labs, takes over changes, survives a weak connection.
 async app({context}){
  const net={sent:[]},own=serve(net)
  servers.push(own)
  await new Promise(r=>own.listen(0,r))
  const at='http://127.0.0.1:'+own.address().port+'/',p=await context.newPage()
  p.setDefaultTimeout(30000)
  const stored=()=>p.evaluate(async()=>[...await onDevice()].map(u=>new URL(u).pathname.slice(1)).sort())
  await p.goto(at)
  assert(await p.isVisible('#asApp'))
  for(let n=0;!await p.evaluate(async()=>{const have=await onDevice();return shell.every(f=>have.has(address(f)))});n++){
   assert(n<60,'the pages are not stored')
   await p.waitForTimeout(500)
  }
  // Every file of the pages is in the list. A new picture must be added to it.
  const files=fs.readdirSync(open,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>path.relative(open,path.join(f.parentPath,f.name)))
  const {pages,labs,room}=await p.evaluate(()=>({pages:shell,labs:packs.flatMap(p=>p[1]),room:ROOM}))
  const listed=new Set([...pages,...labs]),apart=['sw.js','systems/DA40-Propeller.html','images/DA40-Propeller.webp','images/DA40-Propeller-Study.webp']
  assert.deepEqual(files.filter(f=>!/^models\/|\.txt$/.test(f)&&!apart.includes(f)&&!listed.has(f)),[],'missing in shell or packs of app.js')
  assert.deepEqual([...listed].filter(f=>!files.includes(f)),[],'listed in app.js, but no such file')
  const size=[...pages,...labs].reduce((n,f)=>n+fs.statSync(path.join(open,f)).size,0)/1e6
  assert(Math.abs(size-room)<8,'app.js says '+room+' MB, the files have '+size.toFixed(0))
  // No connection: the pages work, a lab that is not on the device says so.
  net.down=true
  await p.goto(at+'#oral')
  await p.reload()
  await p.waitForSelector('#oralAll a')
  await p.tap('nav [data-page=hangar]')
  await p.locator('#cards').scrollIntoViewIfNeeded()
  await p.waitForFunction(()=>[...document.querySelectorAll('#frame .plane,#cards img')].slice(0,6).every(i=>i.complete&&i.naturalWidth>0))
  await p.evaluate(()=>location.hash='lab/oil')
  await p.frameLocator('#stage iframe').getByText('Not on this device yet').waitFor()
  await p.frameLocator('#stage iframe').getByText('See the saved labs').tap()
  await p.waitForSelector('#kept li')
  assert.equal(await p.locator('#kept .on').count(),0)
  await p.tap('#keepAll')
  await p.waitForFunction(()=>/connection was lost/.test(document.querySelector('#keptText').textContent))
  net.down=false
  await p.tap('#keepAll')
  await p.waitForFunction(()=>/^Everything/.test(document.querySelector('#keptText').textContent),null,{timeout:90000})
  assert.equal(await p.isVisible('#keepAll'),false)
  assert.deepEqual(await stored(),[...pages,...labs].sort())
  // Without a connection again, the labs open.
  net.down=true
  for(const [id,name] of [['oil','Oil System'],['nav','Instrument']]){
   await p.evaluate(id=>location.hash='lab/'+id,id)
   await lab(p,name)
   assert(await p.frameLocator('#stage iframe').locator('button').count()>3,id)
  }
  // A change on the server arrives with the next start. Everything else is not sent again.
  net.down=false
  net.sent.length=net.same=0
  // A file that the site no longer has leaves the device with the daily comparison.
  await p.evaluate(async()=>{await(await caches.open(BOX)).put(address('films/old.mp4'),new Response('x'));localStorage.setItem('da40:checked','0')})
  net.newer={'oral.js':fs.readFileSync(path.join(open,'oral.js'),'utf8')+'\nwindow.newer=1'}
  await p.goto(at)
  await p.waitForFunction(()=>window.newer===1)
  for(let n=0;(await stored()).includes('films/old.mp4');n++){assert(n<60,'an old file stays');await p.waitForTimeout(500)}
  assert(net.same>4)
  assert.deepEqual(net.sent.filter(f=>f!=='sw.js'),['oral.js'])
  // A connection that hardly answers does not hold up the start.
  net.wait=20000
  const start=Date.now()
  await p.reload({waitUntil:'commit'})
  await p.waitForSelector('#rail button')
  assert(Date.now()-start<8000,'start took '+(Date.now()-start))
  net.wait=0
  await p.evaluate(()=>location.hash='app')
  await p.waitForSelector('#kept .on')
  await p.tap('#keepNone')
  await p.waitForSelector('#keepAll:visible')
  assert.deepEqual(await stored(),[...pages].sort())
  // The hint stays away once it is closed.
  await p.evaluate(()=>location.hash='hangar')
  await p.tap('#asApp button')
  await p.reload()
  await p.waitForSelector('#rail button')
  assert.equal(await p.isVisible('#asApp'),false)
 },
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
  const context=await browser.newContext(n==='pad'?{viewport:{width:1180,height:820},screen:{width:820,height:1180},userAgent:devices['iPad Pro 11'].userAgent,hasTouch:true,isMobile:true,serviceWorkers:'block'}:['phone','app'].includes(n)?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:n==='app'?'allow':'block'}:{serviceWorkers:'block',viewport:{width:1440,height:900},reducedMotion:n==='calm'?'reduce':'no-preference'})
  const p=await context.newPage(),errors=[]
  p.setDefaultTimeout(20000)
  // The block of service workers is a script of Playwright. In a sandboxed frame it raises this error, on any page.
  p.on('pageerror',e=>n==='sandbox'&&/^Failed to read the 'serviceWorker' property/.test(e.message)||errors.push(e.message))
  p.on('response',r=>{if(r.status()>399&&!r.url().includes('favicon'))errors.push(r.status()+' '+r.url())})
  if(n!=='calm')await context.addInitScript(()=>{if(parent===window&&!localStorage.getItem('da40:toured'))localStorage.setItem('da40:toured','1')})
  await p.goto(base)
  await parts[n]({p,base,context})
  assert.deepEqual(errors,[])
  await context.close()
 }))
 await browser.close()
 for(const s of servers){s.closeAllConnections();s.close()}
 results.forEach((r,i)=>console.log(names[i],r.status==='fulfilled'?'passed':'FAILED '+(r.reason.stack??r.reason).split('\n').slice(0,6).join('\n  ')))
 process.exitCode=results.some(r=>r.status==='rejected')?1:0
})()
