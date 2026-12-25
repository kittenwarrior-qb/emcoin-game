const {chromium}=require('playwright'),assert=require('node:assert/strict')
const R=require('./rules.js'),url=file=>require('url').pathToFileURL(require('path').resolve(file)).href
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
 const errors=[]
 const open=async(file,width,height)=>{
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000)
  await p.goto(url(file)+'?lite');await p.waitForTimeout(700);return p
 }
 const title=p=>p.locator('.gText h2').innerText()
 // Every topic fits without scrolling, and every picture is packed.
 const topics=async(file,width,height)=>{
  const p=await open(file,width,height)
  await p.click('[data-a=rules]')
  const ids=[...Object.keys(R.TILE),'turn','story','roles','win']
  for(const id of ids){
   if(R.TILE[id])await p.click('.gTop [data-g=tiles]')
   await p.click('nav [data-g='+id+']')
   assert.equal(await p.locator('nav [data-g='+id+']').getAttribute('aria-pressed'),'true')
   const over=await p.evaluate(()=>['.gText','.gPanel','.gTop','.gKinds'].map(x=>document.querySelector(x)).filter(x=>x.scrollHeight>x.clientHeight+1||x.scrollWidth>x.clientWidth+1).map(x=>x.className))
   assert.deepEqual(over,[],file+' '+width+' '+id)
   await p.waitForFunction(()=>[...document.querySelectorAll('.gArt img')].every(x=>x.complete&&x.naturalWidth))
  }
  await p.close()
 }
 const play=async()=>{
  const p=await open('GocHocTap.html',960,540)
  const click=a=>p.evaluate(a=>document.querySelector('[data-a="'+a+'"]').click(),a)
  // A tap on a tile only points at the ? button, which then opens that tile. Once found, the arrow stays away.
  const names=await p.evaluate(()=>[...new Set(window.EmCoinRules.TILES)].map(k=>window.EmCoinRules.TILE[k].name))
  await p.mouse.click(450,340);await p.waitForSelector('#guidePointer')
  assert.ok(await p.locator('#guidebook').isHidden())
  await p.waitForTimeout(3600);assert.equal(await p.locator('#guidePointer').count(),0)
  await p.mouse.click(450,340);await p.click('[data-a=rules]');await p.waitForSelector('#guidebook:not([hidden])')
  assert.ok(!(await title(p)).includes(R.TILE.start.name))
  assert.ok((t=>names.some(n=>t.includes(n)))(await title(p)),await title(p))
  await p.keyboard.press('Escape');assert.ok(await p.locator('#guidebook').isHidden())
  await p.mouse.click(450,340);await p.waitForTimeout(200);assert.equal(await p.locator('#guidePointer').count(),0)
  // Each kind of tile offers its own guide when the coin stops there.
  for(const [kind,tile] of Object.entries(R.TILE)){
   for(const a of ['menu','scenes','scene:'+kind])await click(a)
   await p.waitForSelector('body[data-phase=effect]')
   await click('rules:'+kind)
   assert.ok((await title(p)).includes(tile.name),kind)
   await p.click('#gClose')
  }
  // Reading does not use up the turn.
  for(const a of ['menu','scenes','scene:rest'])await click(a)
  await p.waitForSelector('body[data-phase=effect]');await click('next');await p.waitForSelector('body[data-phase=deposit]')
  await p.waitForTimeout(300);await click('rules')
  const before=await p.locator('#time').textContent();await p.waitForTimeout(2300)
  await p.keyboard.press('Escape');await p.waitForTimeout(250)
  const seconds=t=>t.split(':').reduce((m,x)=>m*60+ +x,0)
  assert.ok(seconds(before)-seconds(await p.locator('#time').textContent())<=1)
  await p.close()
 }
 try{
  await Promise.all([topics('GocHocTap.html',1280,720),topics('EmCoin.html',800,360),topics('AnhSao.html',1024,768),play()])
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
