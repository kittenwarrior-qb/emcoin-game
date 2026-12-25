const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:960,height:490}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await p.goto(require('url').pathToFileURL(require('path').resolve('AnhSao.html')).href+'?render&lite')
  const click=a=>p.evaluate(a=>document.querySelector('[data-a="'+a+'"]').click(),a)
  const frame=t=>p.evaluate(t=>renderShot(t).calls,t)
  await frame(.35)
  await click('menu');await click('guide')
  await frame(.4)
  const point=await p.evaluate(()=>{
   for(let y=160;y<380;y+=6)for(let x=35;x<300;x+=6)if(probeBoard(x,y)==='guide'&&probeBoard(x,y+8)==='guide')return [x,y+5]
  })
  assert.ok(point)
  await p.mouse.click(...point)
  assert.ok(await p.locator('#guideTools').isHidden())
  await p.mouse.click(...point)
  assert.ok(await p.locator('#guideTools').isVisible())
  await p.selectOption('#mood','trust')
  await p.selectOption('#motion','float')
  await p.evaluate(()=>document.getElementById('speak').click())
  for(let i=1;i<=12;i++)await frame(.4+i*.035)
  await p.screenshot({path:'guide-main.png'})
  for(const trick of ['clap','dance','wave']){
   await p.locator('[data-trick="'+trick+'"]').click()
   await frame(.84)
  }
  const moods=await p.locator('#mood optgroup').first().locator('option').evaluateAll(opts=>opts.map(o=>o.value))
  assert.equal(moods.length,8)
  for(const mood of moods){await p.selectOption('#mood',mood);await frame(.85)}
  await p.selectOption('#mood','wink')
  assert.equal(await p.inputValue('#mood'),'disgust')
  await p.locator('#buddyTabs button').last().click()
  for(const skin of ['bear','crown','bloom','none','bunny']){
   await p.locator('[data-skin="'+skin+'"]').click()
   await frame(.86)
  }
  await frame(.9)
  await p.screenshot({path:'wardrobe.png'})
  await click('hideTools')
  const start=await p.evaluate(()=>{
   for(let y=120;y<320;y+=5)for(let x=50;x<220;x+=5)if(probeBoard(x,y)==='guide')return [x,y]
  })
  assert.ok(start)
  await p.mouse.move(...start);await p.mouse.down();await p.mouse.move(350,265,{steps:6});await p.mouse.up()
  await frame(.93)
  assert.notEqual(await p.evaluate(([x,y])=>probeBoard(x,y),start),'guide')
  await click('menu');await click('guide')
  await frame(.95)
  assert.ok(await p.locator('#speech').isHidden())
  await p.reload()
  await frame(.4)
  await click('menu');await click('guide')
  assert.equal(await p.locator('input[type=color]').count(),0)
  assert.equal(await p.locator('[data-skin=bunny]').getAttribute('aria-pressed'),'true')
  const deck=await p.evaluate(()=>{
   for(let y=160;y<340;y+=6)for(let x=260;x<610;x+=6)if(probeBoard(x,y)==='emo')return [x,y]
  })
  assert.ok(deck)
  await p.mouse.click(...deck)
  await click('browse:emo')
  for(const [index,mood] of [...moods,'angry'].entries()){
   await click('inspect:'+(index+1))
   assert.equal(await p.inputValue('#mood'),mood)
   await click('inspect:0')
  }
  assert.deepEqual(errors,[])
  console.log('Guide OK',point)
 }finally{await b.close()}
})()
