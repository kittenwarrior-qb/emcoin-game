// Coins must be seen: from the tile into a wallet, from a wallet into the shared purse, on one device and across a room.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const server=require('./room.cjs')({dice:()=>[1,2]})
server.listen(0,async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']}),errors=[]
 const open=async(url,size={width:844,height:390},more)=>{const p=await (await b.newContext({viewport:size,...more})).newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForSelector('.seat');return p}
 const tap=(p,a)=>p.evaluate(a=>(document.querySelector('#shade [data-a="'+a+'"]')||document.querySelector('[data-a="'+a+'"]')).click(),a)
 const phase=(p,k)=>p.waitForSelector('body[data-phase="'+k+'"]')
 const wallet=(p,id)=>p.locator('[data-seat="'+id+'"] .portrait i').innerText()
 const has=(p,id,n)=>p.waitForFunction(([id,n])=>document.querySelector('[data-seat="'+id+'"] .portrait i')?.textContent===String(n),[id,n])
 // Remember what the wallet said each time it changed.
 const watch=(p,id)=>p.evaluate(id=>{window.seen=[];const look=()=>{const v=document.querySelector('[data-seat="'+id+'"] .portrait i')?.textContent;if(v&&v!==seen.at(-1))seen.push(v)};new MutationObserver(look).observe(document.querySelector('#ui'),{childList:true,subtree:true,characterData:true});look()},id)
 try{
  const file=n=>pathToFileURL(path.resolve(n+'.html')).href+'?lite'
  await Promise.all([
   (async()=>{
    // Every tile, without motion: the number is right at once.
    const p=await open(file('GocHocTap'),undefined,{reducedMotion:'reduce'})
    for(const [tile,n] of Object.entries({start:2,normal:2,lucky:3,hug:2,random:2,finish:2,storm:1,rest:0})){
     await tap(p,'menu');await tap(p,'scenes');await tap(p,'scene:'+tile);await phase(p,'effect')
     assert.equal(await wallet(p,1),String(n),tile);assert.ok(await p.locator('#fund').isHidden())
     assert.equal(await p.locator('[data-seat="1"] .portrait i.empty').count(),n?0:1)
     if(n>1)assert.match(await p.locator('#say b').innerText(),new RegExp('nhận '+(n-1)+' xu'))
    }
    await p.context().close()
   })(),
   (async()=>{
    // With motion, one device: coins arrive one by one, a pale coin shows the way, the purse fills when the coin lands.
    const p=await open(file('AnhSao')+'#t');await watch(p,1)
    await tap(p,'menu');await tap(p,'scenes');await tap(p,'scene:lucky');await phase(p,'effect')
    await p.waitForSelector('.giftCoin');await p.waitForSelector('.coinSay.gain');await has(p,1,3)
    assert.deepEqual(await p.evaluate(()=>seen),['1','2','3'])
    await tap(p,'next');await phase(p,'deposit')
    assert.equal(await p.locator('#fund .slots i').count(),15);assert.equal(await p.locator('#fund .in').count(),0)
    await p.waitForSelector('.giftCoin.ghost')
    // On a shared device the purse cannot know whose coin it is.
    await p.click('#fund');assert.match(await p.locator('#notice').innerText(),/Chạm mặt/);assert.equal(await p.locator('.purse.paid').count(),0)
    await p.locator('[data-a="give:1"]').first().click();assert.equal(await p.locator('#fund .in').count(),0)
    await p.waitForSelector('#fund .in');assert.match(await p.locator('#fund b').innerText(),/1 \/ 15/);assert.equal(await wallet(p,1),'2')
    // Reading hides the purse, coming back shows it with the same coins.
    await tap(p,'menu');assert.ok(await p.locator('#fund').isHidden());await tap(p,'close');assert.equal(await p.locator('#fund .in').count(),1)
    // A new game in the middle of a flight starts from nothing.
    await tap(p,'give:0');await tap(p,'menu');await tap(p,'room');await tap(p,'new:5');await p.waitForTimeout(900)
    assert.equal(await wallet(p,0),'1');assert.ok(await p.locator('#fund').isHidden())
    await tap(p,'menu');await tap(p,'scenes');await tap(p,'final');await phase(p,'gate');await p.waitForSelector('#fund.full.ready')
    await tap(p,'next');await phase(p,'journal-after');assert.ok(await p.locator('#fund').isHidden())
    await p.context().close()
   })(),
   ...[[{width:800,height:360},{width:1366,height:768}],[{width:667,height:375},{width:1280,height:720}]].map(async sizes=>{
    // The purse keeps clear of the banner, the faces and the edges for every group size.
    const p=await open(file('EmCoin'),{width:800,height:360},{reducedMotion:'reduce'})
    for(const size of sizes){
     await p.setViewportSize(size)
     for(const n of [5,7,10]){
      await tap(p,'menu');await tap(p,'room');await tap(p,'new:'+n)
      await tap(p,'menu');await tap(p,'scenes');await tap(p,'scene:rest');await phase(p,'effect');await tap(p,'next');await phase(p,'deposit')
      const r=await p.evaluate(()=>{const box=s=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]});return {fund:box('#fund')[0],near:box('#coach,.seat,.dock button,header .round'),coin:box('#fund .slots i')[0]}})
      const [l,t,right,bottom]=r.fund,why=JSON.stringify([size,n,r.fund])
      assert.ok(l>=0&&t>=0&&right<=size.width&&bottom<=size.height,why);assert.ok(r.coin[2]-r.coin[0]>=16,why)
      for(const x of r.near)assert.ok(x[2]<=l||x[0]>=right||x[3]<=t||x[1]>=bottom,why+' chạm '+JSON.stringify(x))
     }
    }
    await p.context().close()
   }),
   (async()=>{
    // Two people in a room see the same coins move, and the purse takes your own coin.
    const url='http://127.0.0.1:'+server.address().port+'/?lite&room=xuchung&seats=5#t'
    const host=await open(url),guest=await open(url),both=f=>Promise.all([host,guest].map(f))
    await tap(host,'next');await phase(guest,'roles');await tap(host,'next');await both(p=>phase(p,'roll'));await both(p=>watch(p,1))
    await tap(guest,'go');await both(p=>phase(p,'effect'));await both(p=>has(p,1,3))
    for(const p of [host,guest])assert.deepEqual(await p.evaluate(()=>seen),['1','2','3'])
    await tap(guest,'next');await both(p=>phase(p,'deposit'))
    await Promise.all([host.waitForSelector('.giftCoin:not(.ghost)',{state:'attached'}),guest.click('#fund')])
    await both(p=>p.waitForFunction(()=>document.querySelectorAll('#fund .in').length===1));await both(p=>has(p,1,2))
    assert.ok(await guest.locator('[data-seat="1"].paid').count())
   })()
  ])
  assert.deepEqual(errors,[]);console.log('coins ok')
 }catch(e){console.error(e);process.exitCode=1}
 finally{await b.close();server.close();process.exit()}
})
