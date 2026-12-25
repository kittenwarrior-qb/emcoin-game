// A phone held upright: one tap turns the table sideways, taps still land where they should, and nothing reloads.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const server=http.createServer((q,r)=>{const f=path.join(__dirname,path.basename(new URL(q.url,'http://x').pathname));fs.readFile(f,(e,d)=>e?r.writeHead(404).end():r.writeHead(200,{'content-type':'text/html'}).end(d))})
;(async()=>{
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']}),errors=[]
 try{
  const c=await b.newContext({viewport:{width:390,height:664},hasTouch:true,isMobile:true,deviceScaleFactor:2,reducedMotion:'reduce'})
  // What an iPhone browser offers: no full screen, no orientation lock.
  await c.addInitScript(()=>{Element.prototype.requestFullscreen=undefined})
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000)
  await p.goto('http://127.0.0.1:'+server.address().port+'/AnhSao.html?lite')
  const game=()=>p.frames().find(f=>f!==p.mainFrame())
  const tap=s=>p.frameLocator('iframe').locator(s).first().tap()
  await p.frameLocator('iframe').locator('#rotate button').waitFor()
  assert.equal(await p.evaluate(()=>document.querySelector('canvas').offsetWidth),0)
  if(process.argv[2])await p.screenshot({path:process.argv[2]+'/doc-truoc.png'})
  await game().evaluate(()=>{window.kept=true});await tap('#rotate button')
  await game().waitForFunction(()=>innerWidth===664&&innerHeight===390)
  assert.ok(await game().evaluate(()=>getComputedStyle(document.querySelector('#rotate')).display==='none'))
  await tap('.dock [data-a=next]');await game().waitForFunction(()=>document.body.dataset.phase==='roles')
  await p.waitForTimeout(700)
  if(process.argv[2])await p.screenshot({path:process.argv[2]+'/doc-sau.png'})
  // Really turning the phone afterwards straightens the frame again.
  await p.setViewportSize({width:844,height:390});await game().waitForFunction(()=>innerWidth===844&&innerHeight===390)
  assert.equal(await p.evaluate(()=>document.querySelector('iframe').style.transform),'none')
  assert.ok(await game().evaluate(()=>window.kept&&document.body.dataset.phase==='roles'))
  // The next page of this visit does not ask again.
  await p.setViewportSize({width:390,height:664});await p.reload();await p.waitForFunction(()=>document.querySelector('iframe')?.style.transform.includes('rotate'))
  assert.deepEqual(errors,[]);console.log('turn ok')
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
