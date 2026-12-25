const {chromium}=require('playwright'),create=require('./room.cjs'),assert=require('node:assert/strict')
const server=create({dice:()=>[1,1]})
const errors=[]
;(async()=>{
 await new Promise(res=>server.listen(0,'127.0.0.1',res))
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
 const base='http://127.0.0.1:'+server.address().port
 const phase=async k=>{console.log(k);await Promise.all(pages.map(p=>p.waitForSelector('body[data-phase="'+k+'"]')))}
 const click=async(p,a)=>p.locator('[data-a="'+a+'"]:visible').first().click()
 const pages=[]
 async function player(file){
  const p=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce'})
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>{errors.push(e);console.error(e)})
  await p.goto(base+'/'+file+'.html?room=test01&lite')
  await p.waitForSelector('.seat.self')
  pages.push(p)
  return p
 }
 try{
  const a=await player('GocHocTap'),b=await player('AnhSao')
  await a.waitForSelector('.roster:has-text("2/5")')
  await click(a,'next');await phase('roles');await click(a,'next');await phase('roll')
  assert.equal(await a.locator('[data-a=go]').count(),0)
  await click(b,'go');await phase('effect')
  await b.screenshot({path:'coop-effect.png'})
  await click(b,'next');await phase('situation')
  assert.equal(await a.locator('.heroCard img').last().getAttribute('src'),await b.locator('.heroCard img').last().getAttribute('src'))
  await click(b,'next');await phase('emotion');await click(b,'pick:1')
  await a.waitForSelector('[data-a="pick:1"].chosen')
  await click(b,'next');await phase('story')
  await a.locator('#openChat').click();await a.locator('#quick button').first().click()
  await b.waitForSelector('.bubble:has-text("Xin chào")')
  await b.screenshot({path:'coop-bubble.png'})
  await b.locator('#openChat').click()
  await b.waitForSelector('#messages p:not(.mine):has-text("Xin chào")')
  await a.waitForSelector('#messages p.mine:has-text("Xin chào")')
  assert.equal(await b.locator('#chat details,#chatMode,#chatRoom').count(),0)
  await b.screenshot({path:'coop-chat.png'})
  for(const p of pages)await p.locator('#closeChat').click()
  await click(b,'next');await phase('connector')
  await click(a,'next');await phase('reflection');await click(a,'next');await phase('responses')
  await click(a,'next');await phase('deposit')
  await a.screenshot({path:'coop-deposit.png'})
  await Promise.all(pages.map(p=>p.evaluate(()=>{document.querySelector('.wallet').click();document.querySelector('.wallet').click()})))
  for(const p of pages)await p.waitForSelector('.health:has-text("2 / 15")')
  await b.reload();await b.waitForSelector('.wallet:has-text("An")')
  assert.match(await b.locator('.wallet').innerText(),/Đã góp/)
  await click(a,'next');await phase('shuffle')
  await click(a,'next');await phase('round')
  await click(a,'next');await phase('journal-after')
  await click(a,'next');await phase('journal-before')
  await click(a,'next');await phase('roll')
  for(const p of pages)assert.match(await p.locator('.roster').innerText(),/Ô 2/)
  await click(b,'menu');await click(b,'changeRoom');await b.fill('#changeRoom input','test02');await b.click('#changeRoom button');await b.waitForURL('**/*room=test02*')
  assert.deepEqual(errors,[]);console.log('Co-op OK')
 }catch(e){for(const p of pages)console.log((await p.locator('body').innerText()).slice(0,300));throw e}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()})
