const {chromium}=require('playwright'),assert=require('node:assert/strict')
const R=require('./rules.js')
const url=require('url').pathToFileURL
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
 try{
  const open=async(query,reducedMotion)=>{
   const p=await browser.newPage({viewport:{width:900,height:500},reducedMotion})
   p.on('pageerror',e=>errors.push(e))
   await p.goto(url(require('path').resolve('EmCoin.html')).href+query)
   return p
  }
  const errors=[],hit=n=>R.timing.walk+n*R.timing.step
  // Dust, trail and tile particles share one draw and leave nothing behind.
  const calls=async reducedMotion=>{
   const p=await open('?render',reducedMotion)
   await p.waitForFunction(()=>window.renderShot(.4).calls>0);await p.waitForTimeout(400)
   return p.evaluate(times=>times.map(t=>renderRoll(t,4,3).calls),[.5,.95,hit(7)+3.5])
  }
  const [normal,reduced]=await Promise.all([calls(),calls('reduce')])
  assert.deepEqual(normal.map(n=>n-normal[0]),[0,1,0])
  assert.deepEqual(reduced.map(n=>n-reduced[0]),[0,0,0])
  // The shared win throws confetti once, then removes its canvas.
  const win=async reducedMotion=>{
   const p=await open('',reducedMotion)
   await p.waitForTimeout(3000)
   for(const a of ['menu','scenes','final'])await p.evaluate(a=>document.querySelector('[data-a="'+a+'"]').click(),a)
   for(let i=0;i<8&&await p.evaluate(()=>document.body.dataset.phase)!=='finish';i++){await p.evaluate(()=>document.querySelector('[data-a=next]').click());await p.waitForTimeout(120)}
   assert.equal(await p.evaluate(()=>document.body.dataset.phase),'finish')
   return p
  }
  const [p,still]=await Promise.all([win(),win('reduce')])
  assert.equal(await p.locator('#party').count(),1)
  assert.equal(await still.locator('#party').count(),0)
  await p.waitForFunction(()=>!document.querySelector('#party'),null,{timeout:25000})
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
