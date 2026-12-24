const {chromium}=require('playwright'),assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url'),sharp=require('sharp')
const url=file=>pathToFileURL(path.resolve(file)).href
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.setDefaultTimeout(11000)
  p.on('pageerror',e=>{errors.push(e);console.error(e)})
  for(const [file,name] of [['GocHocTap','study'],['EmCoin','board'],['AnhSao','stars']]){
   await p.goto(url(file+'.html')+'?render')
   await p.waitForFunction(()=>window.renderShot(.4).calls>0)
   await p.evaluate(()=>document.fonts.ready)
   await p.waitForTimeout(480)
   console.log(file,await p.evaluate(()=>window.renderShot(.4)))
   await p.waitForTimeout(120)
   const shot=await p.screenshot({path:name+'.png'})
   await sharp(shot).resize(640).webp({quality:83}).toFile(name+'-preview.webp')
   const hits=await p.evaluate(()=>{
    let list=[]
    for(let i=0;i<2;i++){
     let j=0,xs=0,ys=0
     for(let y=202;y<=390;y+=13)for(let x=580+60*i;x<640+60*i;x+=13)if(probeBoard(x,y)==='die'){j++;xs+=x;ys+=y}
     list.push([xs/j,ys/j])
    }
    return list
   })
   assert.ok(hits.every(pair=>pair.every(Number.isFinite)))
   console.log('dice hits',hits)
  }
  await p.setViewportSize({width:800,height:360})
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.goto(url('GocHocTap.html')+'?lite')
  await p.waitForTimeout(650)
  await p.screenshot({path:'study-mobile.png'})
  const click=async a=>p.locator('[data-a="'+a+'"]').first().click()
  const phase=async k=>p.waitForSelector('#shade[data-step="'+k+'"]')
  await click('go');await phase('journal-before');await click('next');await phase('roles');await click('next')
  await p.evaluate(()=>{Math.random=()=>.999})
  await click('go');await phase('effect')
  console.log(await p.locator('#shade').innerText())
  assert.match(await p.locator('#shade').innerText(),/6 \+ 6 = 12/)
  for(const k of ['situation','emotion']){await click('next');await phase(k)}
  await click('pick:1');await click('next');await phase('story')
  for(const k of ['connector','reflection','responses','deposit']){await click('next');await phase(k)}
  await click('give:1');await click('give:1')
  for(const k of ['shuffle','round','journal-after','journal-before']){await click('next');await phase(k)}
  await click('next')
  assert.match(await p.locator('.player').innerText(),/Ô 12/)
  await click('menu');await click('scenes');await click('final');await phase('gate');await click('next');await phase('journal-after');await click('next');await phase('finish')
  await click('room');await click('new:10')
  assert.equal(await p.locator('.seat').count(),10)
  await click('go');await click('next');await phase('roles');await click('next')
  assert.ok(await p.evaluate(()=>document.querySelector('.roster').getBoundingClientRect().right<document.querySelector('.health').getBoundingClientRect().left))
  assert.deepEqual(errors,[])
  console.log('UI flow OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
