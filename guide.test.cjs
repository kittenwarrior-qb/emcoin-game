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
  await p.selectOption('#mood','wink')
  await p.locator('#buddyTabs button').last().click()
  for(const skin of ['bear','crown','bloom','sprout','bunny']){
   await p.locator('[data-skin="'+skin+'"]').click()
   await frame(.86)
  }
  await p.locator('[data-color="#ff98b8"]').click()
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
  assert.equal(await p.locator('#tint').inputValue(),'#ff98b8')
  assert.equal(await p.locator('[data-skin=bunny]').getAttribute('aria-pressed'),'true')
  assert.deepEqual(errors,[])
  console.log('Guide OK',point)
 }finally{await b.close()}
})()
