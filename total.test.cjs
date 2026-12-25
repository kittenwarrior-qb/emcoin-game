const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=require('url').pathToFileURL

;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:960,height:500}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e))
 for(const [name,a,b,yaw] of [['GocHocTap',6,2,0],['AnhSao',6,6,.54],['EmCoin',4,3,-1.2]]){
  await p.setViewportSize(name==='GocHocTap'?{width:1290,height:1089}:{width:844,height:390})
  await p.goto(url(require('path').resolve(name+'.html')).href+(name==='GocHocTap'?'?render':'?render&lite'))
  await p.waitForFunction(()=>window.renderShot(.4).calls>0)
  await p.waitForTimeout(350)
  const frames=await p.evaluate(({a,b,yaw})=>{
   const base=renderRoll(.5,a,b,yaw).calls
   const visible=renderRoll(2.6,a,b).calls
   const landing=renderRoll(EmCoinRules.rollSeconds(a+b)+.1,a,b).calls
   const final=renderRoll(EmCoinRules.rollSeconds(a+b)+3.2,a,b).calls
   renderRoll(2.6,a,b)
   return [base,visible,final,landing]
  },{a,b,yaw})
  console.log(name,frames)
  assert.ok(frames[0]===frames[2]&&frames[1]>frames[0]&&frames[3]===frames[0]+5)
  await p.screenshot({path:'total-'+name+'.png'})
 }
 await p.evaluate(()=>{for(let n=2;n<=12;n++)renderRoll(1.6,Math.min(6,n-1),Math.max(1,n-6))})
 const arrivals=await p.evaluate(()=>{
  const {TILES,timing}=EmCoinRules,at=timing.walk+7*timing.step
  const base=renderRoll(.5,4,3).calls
  return [...new Set(TILES)].map(kind=>{
   const from=(TILES.indexOf(kind)+TILES.length-7)%TILES.length
   return [at+.17,at+.76,at+3.5].map(t=>renderRoll(t,4,3,0,from).calls-base)
  })
 })
 assert.equal(arrivals.length,8)
 for(const calls of arrivals)assert.deepEqual(calls,[5,5,0])
 await p.emulateMedia({reducedMotion:'reduce'})
 assert.equal(await p.evaluate(()=>renderRoll(1.6,6,6).calls-renderRoll(.5,6,6).calls),2)
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
