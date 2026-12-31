// Keeps the site on the device, so that it starts without a connection.
// After a change to the site there is nothing to do here: no version number and no list of files.
// Each time a file is used, the server is asked whether it has changed. It answers "not modified" and the copy
// on the device is shown, or it sends the new file, which replaces the copy. app.js fills the same store.
const BOX='da40',WAIT=3000
let slow=0
const keyOf=url=>{
 const u=new URL(url)
 u.search=u.hash=''
 if(u.pathname.endsWith('/'))u.pathname+='index.html'
 return u.href
}
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 // Requests with a condition of their own come from app.js, which stores the answer itself.
 // The model downloads are large and stay on the server.
 if(r.method!=='GET'||u.origin!==self.location.origin||r.headers.has('if-none-match')||u.pathname.endsWith('.zip')||u.pathname.startsWith('/_vercel/'))return
 e.respondWith(r.headers.has('range')?piece(r):answer(e))
})
async function answer(e){
 const r=e.request,key=keyOf(r.url),box=await caches.open(BOX),have=await box.match(key,{ignoreVary:true})
 if(have&&navigator.onLine===false)return have
 const tag=have?.headers.get('etag')
 let stored
 const ask=fetch(key,{redirect:r.mode==='navigate'?'manual':'follow',headers:tag?{'if-none-match':tag}:{}}).then(res=>{
  if(have&&(res.status===304||res.status>499))return have
  if(res.status===200&&!res.redirected)stored=box.put(key,res.clone())
  return res
 })
 e.waitUntil(ask.then(()=>stored).catch(()=>{}))
 if(!have)return ask.catch(()=>r.mode==='navigate'?missing():Response.error())
 // On a weak connection the copy is shown after three seconds, and for the next half minute at once.
 if(Date.now()<slow)return have
 return new Promise(done=>{
  const t=setTimeout(()=>{slow=Date.now()+30000;done(have)},WAIT)
  ask.then(done,()=>done(have)).finally(()=>clearTimeout(t))
 })
}
// A video asks for a part of the file.
async function piece(r){
 try{return await fetch(r)}catch{
  const have=await(await caches.open(BOX)).match(keyOf(r.url),{ignoreVary:true})
  if(!have)return Response.error()
  const all=await have.blob(),[,from,to]=r.headers.get('range').match(/bytes=(\d+)-(\d*)/)??[0,0,''],a=+from,z=to?Math.min(+to,all.size-1):all.size-1
  return new Response(all.slice(a,z+1),{status:206,headers:{'content-type':have.headers.get('content-type')??'','content-range':'bytes '+a+'-'+z+'/'+all.size,'content-length':z-a+1,'accept-ranges':'bytes'}})
 }
}
const missing=()=>new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not on this device yet</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;box-sizing:border-box;text-align:center;color:#f3f7fc;background:#090f17;font:1rem/1.5 Inter,Arial,sans-serif}h1{font-size:1.25rem;margin:0}p{margin:0;max-width:34ch;color:#a4b4c6}a{color:#090f17;background:#67d5ff;border-radius:8px;padding:11px 18px;font-weight:600;text-decoration:none}</style><h1>Not on this device yet</h1><p>There is no connection. With a connection, open this lab once or save all labs.</p><a target="_top" href="'+new URL('./#app',self.registration.scope)+'">See the saved labs</a></html>',{status:200,headers:{'content-type':'text/html;charset=utf-8'}})
