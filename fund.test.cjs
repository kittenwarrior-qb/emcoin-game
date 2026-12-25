const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:800,height:360},reducedMotion:'reduce'})
 p.setDefaultTimeout(18000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e))
 await p.goto(pathToFileURL(require('node:path').resolve('AnhSao.html')).href+'?lite')
 const click=a=>p.locator('[data-a="'+a+'"]:visible').first().click()
 const phase=k=>p.waitForSelector('body[data-phase="'+k+'"]')

 await p.waitForTimeout(500)
 await p.screenshot({path:'learn.png'})
 for(const count of [5,10]){
  await click('menu');await click('room');await click('new:'+count)
  await click('menu');await click('scenes');await click('scene:rest');await phase('effect');await click('next')
  await phase('deposit')
  assert.equal(await p.locator('.purse').count(),count)
  assert.equal(await p.locator('.purse.paid').count(),1)
  await click('give:0')
  await p.screenshot({path:'wallet'+count+'.png'})
  await p.locator('.tipControl').click()
  await p.screenshot({path:'fund'+count+'.png'})
  assert.equal(await p.locator('.purse.paid').count(),2)
  assert.ok(await p.locator('.purse').evaluateAll(list=>list.every(el=>el.getBoundingClientRect().left>=0&&el.getBoundingClientRect().right<=innerWidth)))
  assert.ok(await p.locator('.tipText').isVisible())
  await click('next');await phase('round')
 }
 assert.deepEqual(errors,[])
 console.log('fund ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
