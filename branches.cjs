const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:800,height:360},reducedMotion:'reduce'})
 p.setDefaultTimeout(18000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e))
 await p.goto(pathToFileURL(require('node:path').resolve('GocHocTap.html')).href+'?lite')
 const click=a=>p.locator('[data-a="'+a+'"]:visible').first().click()
 const phase=k=>p.waitForSelector('body[data-phase="'+k+'"]')
 for(const [tile,step] of [['storm','silence'],['lucky','healing'],['hug','care'],['rest','deposit'],['finish','gate'],['random','situation'],['start','situation']]){
  await click('menu');await click('room');await click('new:10')
  await click('menu');await click('scenes');await click('scene:'+tile);await phase('effect');await click('next');await phase(step)
  console.log(tile,step)
  if(step==='silence'){await p.screenshot({path:'coop-target.png'});await p.locator('.seat.pick').first().click();await phase('situation')}
  if(step==='healing'){await click('healing:2');await phase('deposit')}
  if(step==='care'){await click('recipient:group');await p.waitForSelector('.heroCard');await click('next');await phase('deposit')}
  if(await p.locator('#shade.stage').count())await p.keyboard.press('Escape')
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
