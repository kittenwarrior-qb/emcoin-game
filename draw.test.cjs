const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:960,height:540},hasTouch:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  let now=100,queue=[]
  window.requestAnimationFrame=fn=>queue.push(fn)
  performance.now=()=>now
  window.step=ms=>{now+=ms;queue.splice(0).forEach(fn=>fn(now))}
 })
 const click=a=>p.evaluate(a=>document.querySelector('[data-a="'+a+'"]').click(),a)
 const step=t=>p.evaluate(t=>step(t),t)
 const shot=name=>p.screenshot({path:'draw-'+name+'.png'})
 await p.goto(require('url').pathToFileURL(require('path').resolve('GocHocTap.html')).href+'?lite#test')
 await p.evaluate(()=>document.fonts.ready)
 await step(100)
 await p.waitForTimeout(400)
 await step(120)
 for(const a of ['menu','scenes','scene:normal'])await click(a)
 await step(6500)
 await p.waitForTimeout(900);await step(720);await p.waitForTimeout(500)
 if(process.env.VIDEO){
  const ff=require('child_process').spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','25','-i','-','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','draw.mp4'],{stdio:['pipe','inherit','inherit']})
  for(let i=0;i<84;i++){
   if(i===34){await p.mouse.click(332,233);await p.waitForTimeout(100)}
   if(i<63)await step(40)
   ff.stdin.write(await p.screenshot({type:'jpeg',quality:94}))
  }
  ff.stdin.end()
  await new Promise(resolve=>ff.on('exit',resolve))
  return
 }
 await shot('cue')
 assert.equal(await p.evaluate(()=>document.body.dataset.phase),'effect')
 await p.mouse.click(332,233)
 assert.ok(await p.locator('#shade.draw-card.dealing').count())
 await p.waitForTimeout(120)
 let last=0
 for(const t of [240,520,750,1040,1090]){
  await step(t-last);last=t
  await shot(t)
 }
 assert.equal(await p.locator('#shade').evaluate(el=>getComputedStyle(el).backgroundImage),'none')
 assert.ok(await p.locator('.heroCard img').isVisible())
 const flipped=async()=>p.locator('.turnCard').first().getAttribute('aria-pressed')
 await p.mouse.move(480,270);await p.mouse.down()
 await p.mouse.move(530,216,{steps:6})
 await shot('tilt')
 await p.mouse.move(645,270,{steps:5});await p.mouse.up()
 assert.equal(await flipped(),'true')
 await p.waitForTimeout(550);await shot('back')
 await p.touchscreen.tap(480,270)
 assert.equal(await flipped(),'false')
 await click('close')
 await step(300)
 await p.mouse.move(720,380);await p.mouse.down();await p.mouse.move(240,380,{steps:4});await p.mouse.up()
 await step(300);await step(450)
 await shot('rotated')
 // The drawn card floats over the board, facing the player from any side.
 {const at=await p.evaluate(()=>cardAt(document.querySelector("canvas").dataset.cards));assert.ok(at);await p.mouse.click(...at)}
 assert.equal(await p.locator('#shade').getAttribute('class'),'stage draw-card')
 await click('close')
 await step(280)
 await p.mouse.click(343,274)
 assert.equal(await p.locator('.flying').count(),1)
 for(const type of ['emo','ref','sit','care']){
  await click('browse:'+type)
  assert.equal(await p.locator('.flying').count(),0)
  assert.equal(await p.locator('.sheets').evaluate(el=>el.getAnimations().length),0)
 }
 await click('inspect:1')
 await p.waitForTimeout(550)
 await p.touchscreen.tap(480,248)
 assert.equal(await flipped(),'true')
 await p.waitForTimeout(520);await shot('album')
 await click('inspect:0')
 await click('browse:emo')
 await click('close')
 assert.equal(await p.locator('.returning .flying').count(),1)
 await p.waitForTimeout(250)
 await shot('return')
 await p.waitForSelector('#shade:empty',{state:'attached'})

 await p.mouse.click(343,274)
 await click('close')
 await p.waitForSelector('#shade:empty',{state:'attached',timeout:2000})
 await p.mouse.click(343,274)
 await click('browse:ref')
 await click('inspect:2')
 await click('close')
 await p.waitForSelector('#shade:empty',{state:'attached',timeout:2000})
 await p.mouse.click(343,274)
 await click('browse:emo')
 await p.keyboard.press('Escape')
 await p.waitForSelector('#shade:empty',{state:'attached',timeout:2000})
 await p.mouse.click(615,274)
 await click('next')
 await click('pick:1')
 assert.ok(await p.locator('.chosen').first().evaluate(el=>el.getAnimations().length>0))
 await click('next')
 assert.equal(await p.evaluate(()=>document.body.dataset.phase),'story')
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
