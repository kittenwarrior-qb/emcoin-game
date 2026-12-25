const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({hasTouch:true,viewport:{width:960,height:540}})
  const touch=await p.context().newCDPSession(p)
  const contact=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y}]})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  const frame=()=>p.evaluate(()=>renderShot(.5).calls)
  for(const file of ['AnhSao','GocHocTap','EmCoin']){
   await p.goto(require('url').pathToFileURL(require('path').resolve(file+'.html')).href+'?render&lite')
   await frame()
   await p.waitForTimeout(350);await frame()

   await p.waitForFunction(()=>renderShot(.5).calls>2)
   const points=await p.evaluate(()=>{
    const result={}

    for(let y=80;y<455;y+=12)for(let x=42;x<923;x+=12){
     const h=probeBoard(x,y)
     const key=String(h).startsWith('prop:')?'prop':h
     if(!['die','coin','emo','prop'].includes(key)||result[key])continue
     if(probeBoard(x+9,y)===h&&probeBoard(x,y+9)===h&&document.elementFromPoint(x,y)?.tagName==='CANVAS')result[key]=[x+4,y+4,h]
     if(Object.keys(result).length===4)return result
    }
    return result
   })
   console.log(file,points)
   for(const k of ['die','coin','emo','prop']){
    if(file!=='AnhSao'&&k!=='prop')continue
    const [x,y,hit]=points[k]
    const dest=[x<480?675:285,105]
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(...dest,{steps:4})
    await p.waitForTimeout(135);await frame()
    assert.ok(await p.evaluate(([x,y,h])=>{
     for(let u=-48;u<=48;u+=6)for(let v=-48;v<=48;v+=6)if(probeBoard(x+u,y+v)===h)return true
     return false
    },[...dest,hit]),k+' held')
    await p.mouse.move(475,436,{steps:3})
    await frame()
    assert.ok(await p.evaluate(()=>document.body.classList.contains('liftBottom')))
    if(process.argv.includes('--screens')){
     await p.waitForTimeout(240)
     await p.screenshot({path:'held-'+file+'-'+k+'.png'})
    }
    assert.ok(await p.evaluate(h=>{
     for(let x=430;x<=530;x+=7)for(let y=393;y<=489;y+=7)if(probeBoard(x,y)===h)return true
     return false
    },hit),k+' near lower edge')
    await p.mouse.up()
    await p.waitForTimeout(530);await frame()
    assert.equal(await p.evaluate(([x,y])=>probeBoard(x,y),[x,y]),hit,k+' returned')
    assert.equal(await p.locator('.album').count(),0)
    assert.equal(await p.locator('.liftBottom,.liftTop').count(),0)
   }
   if(file==='AnhSao'){
    const [x,y]=points.die
    await contact('touchStart',x,y)
    await p.waitForTimeout(470);await frame()
    assert.equal(await p.locator('canvas').first().evaluate(el=>el.style.cursor),'grabbing')
    if(process.argv.includes('--screens'))await p.screenshot({path:'hold.png'})
    await contact('touchMove',710,115)
    await p.waitForTimeout(160);await frame()
    assert.ok(await p.evaluate(()=>[690,710,730].some(x=>[104,120,136].some(y=>probeBoard(x,y)==='die'))))
    await contact('touchMove',530,537)
    await p.waitForTimeout(100)
    await frame()
    if(process.argv.includes('--screens'))await p.screenshot({path:'touch-edge.png'})
    assert.ok(await p.evaluate(()=>[495,515,535,555].some(x=>[485,500,515].some(y=>probeBoard(x,y)==='die'))))
    await contact('touchEnd')
    await p.waitForTimeout(530);await frame()
    assert.equal(await p.evaluate(([x,y])=>probeBoard(x,y),[x,y]),'die')
    // A tile stays put when the finger crosses the board.
    const tile=await p.evaluate(()=>{
     for(let y=295;y<365;y+=5)for(let x=300;x<670;x+=5)if(typeof probeBoard(x,y)==='number')return [x,y,probeBoard(x,y)]
    })
    await contact('touchStart',tile[0],tile[1])
    await contact('touchMove',690,147)
    await contact('touchEnd');await frame()
    assert.equal(await p.evaluate(([x,y])=>probeBoard(x,y),tile),tile[2])
   }
   const [x,y]=points.die
   await p.mouse.click(x,y)
   assert.equal(await p.locator('#notice').textContent(),'Chưa đến lượt bạn')
   for(let i=0;i<2;i++)await p.evaluate(()=>document.querySelector('[data-a=next]').click())
   await frame()
   if(file==='AnhSao'){
    await contact('touchStart',x,y)
    await p.waitForTimeout(450);await frame()
    await contact('touchEnd')
    await p.waitForTimeout(550);await frame()
    assert.match(await p.locator('[data-a=go]').innerText(),/Tung 2/)
   }
   await p.mouse.click(x,y)
   assert.match(await p.locator('[data-a=go]').innerText(),/Đang gieo/)
   assert.deepEqual(errors,[])
  }
 }finally{await browser.close()}
})()
