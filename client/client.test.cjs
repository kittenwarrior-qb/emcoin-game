// From the home page to a shared table, on two phones: create, invite, join, lose the server, come back, leave.
//   node client/client.test.cjs [folder for screenshots]
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),create=require('../server/index.cjs')
const shots=process.argv[2],dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'emcoin-'))
;(async()=>{
 let server=create({dataDir,dice:()=>[1,1]});await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const port=server.address().port,base='http://127.0.0.1:'+port,errors=[]
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
 const open=async(url,size=[844,390],more)=>{
  const c=await browser.newContext({viewport:{width:size[0],height:size[1]},reducedMotion:'reduce',...more}),p=await c.newPage()
  p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));await p.goto(base+url);return p
 }
 const shot=async(p,name)=>{if(shots){await p.waitForTimeout(500);await p.screenshot({path:path.join(shots,name+'.png')})}}
 const phase=(p,k)=>p.waitForSelector('body[data-phase="'+k+'"]'),tap=(p,a)=>p.locator('[data-a="'+a+'"]:visible').first().click()
 try{
  // The home page never needs sideways scrolling, and on a sideways phone nothing is cut off.
  await Promise.all([[1280,720],[390,844],[844,390],[667,375],[360,640],[768,1024]].map(async size=>{
   const p=await open('/',size)
   for(const tab of ['new','join','solo']){
    await p.click('#tab-'+tab)
    const r=await p.evaluate(()=>({wide:document.documentElement.scrollWidth-innerWidth,tall:document.documentElement.scrollHeight-innerHeight,small:[...document.querySelectorAll('button,.seats b')].filter(b=>b.offsetParent&&b.offsetHeight<36).map(b=>b.textContent)}))
    assert.ok(r.wide<=0,size+' '+tab+' rộng quá '+r.wide);if(size[0]>size[1])assert.ok(r.tall<=0,size+' '+tab+' cao quá '+r.tall)
    assert.deepEqual(r.small,[])
   }
   await p.click('#tab-new');await shot(p,'home-'+size.join('x'));await p.context().close()
  }))
  const a=await open('/',[844,390])
  await a.fill('#name','Bống');await a.check('[value=AnhSao]',{force:true});await a.click('#new .go')
  await a.waitForURL('**/AnhSao.html?room=*');await a.waitForSelector('#gather')
  const code=new URL(a.url()).searchParams.get('room');assert.match(code,/^[A-Z2-9]{5}$/);assert.equal(await a.locator('#gather b').innerText(),code)
  await shot(a,'room-wait')
  // The gathering card keeps clear of the banner, the board controls and the faces.
  const over=await a.evaluate(()=>{const g=document.querySelector('#gather').getBoundingClientRect();return [...document.querySelectorAll('header>.row>*,#coach,.seat,.dock button,#openChat')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.left<g.right&&r.right>g.left&&r.top<g.bottom&&r.bottom>g.top}).map(e=>e.className||e.id)})
  assert.deepEqual(over,[])
  await a.click('#gather button');await a.waitForSelector('#invite[open] .qr path',{state:'attached'})
  const link=await a.inputValue('#invite input');await shot(a,'invite')
  assert.ok(await a.evaluate(()=>{const r=document.querySelector('#invite').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}))
  await a.keyboard.press('Escape');assert.equal(await a.locator('#invite').count(),0)

  const b=await open(link.replace(base,''))
  await b.waitForSelector('#found:has-text("Bống")');assert.ok(await b.isChecked('[value=AnhSao]'));await shot(b,'home-invited')
  await b.fill('#name','<b>Na</b>');await b.click('#join .go');await b.waitForSelector('.seat.self')
  assert.match(await b.locator('.seat.self').innerText(),/bNab/)
  await a.waitForSelector('.roster:has-text("2/5")')
  await tap(a,'next');await phase(b,'roles');assert.equal(await a.locator('#gather').count(),0);await tap(a,'next');await phase(b,'roll')
  await tap(b,'go');await phase(a,'effect');await tap(b,'next');await phase(a,'situation');await shot(b,'situation')

  // The server goes away in the middle of a step and comes back.
  await new Promise(r=>server.close(r));await a.waitForSelector('#say:has-text("Đang nối lại")',{state:'attached'})
  server=create({dataDir,dice:()=>[1,1]});await new Promise(r=>server.listen(port,'127.0.0.1',r))
  for(const p of [a,b])await p.waitForSelector('.roster:has-text("2/5")',{state:'attached'})
  assert.match(await b.locator('.seat.self').textContent(),/bNab/)
  await tap(b,'next');await phase(a,'emotion');await tap(b,'pick:3');await a.waitForSelector('[data-a="pick:3"].chosen');await shot(b,'emotion');await tap(b,'next');await phase(a,'story')

  // Leaving gives the seat to the host; the home page offers the way back for whoever only closed the page.
  await a.goto(base+'/');await a.waitForSelector('#resume:has-text("'+code+'")');await a.click('#resume');await a.waitForSelector('.seat.self')
  assert.match(await a.locator('.seat.self').textContent(),/Bống/)
  if(await b.locator('#shade.stage').count())await b.keyboard.press('Escape')
  await tap(b,'menu');await tap(b,'leave');await tap(b,'leaveNow');await b.waitForSelector('#tables')
  assert.ok(await b.isHidden('#resume'));await a.waitForSelector('.roster:has-text("1/5")',{state:'attached'})
  await b.click('#tab-join');await b.fill('#code','zzzz9');await b.click('#join .go');await b.waitForSelector('#problem:has-text("Không thấy phòng")')
  await b.click('#tab-solo');await b.click('#solo .go');await b.waitForSelector('.seat');assert.equal(await b.locator('#gather').count(),0)

  // An upright phone: the game sits in the turning frame, leaving goes home for the whole page.
  const c=await open('/AnhSao.html?room='+code,[390,664],{hasTouch:true,isMobile:true}),frame=c.frameLocator('iframe')
  await frame.locator('#rotate button').tap();await frame.locator('.seat.self').waitFor();await a.waitForSelector('.roster:has-text("2/5")',{state:'attached'});await shot(c,'phone-turned')
  const bar=await frame.locator('#coach').evaluate(e=>{const r=e.getBoundingClientRect(),[l,g]=[...document.querySelectorAll('header>.row')].map(x=>x.getBoundingClientRect());return {top:r.top,bottom:r.bottom,clear:r.left>=l.right&&r.right<=g.left}})
  assert.ok(bar.top>=0&&bar.bottom<=74&&bar.clear,'dải hướng dẫn che bàn '+JSON.stringify(bar))
  if(await frame.locator('#shade [data-a=close]').count())await frame.locator('#shade [data-a=close]').first().tap()
  for(const x of ['menu','leave','leaveNow'])await frame.locator('[data-a='+x+']:visible').first().tap()
  await c.waitForSelector('#tables');assert.equal(await c.locator('iframe').count(),0)
  assert.deepEqual(errors,[]);console.log('client ok')
 }finally{await browser.close();server.close();fs.rmSync(dataDir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exit(1)})
