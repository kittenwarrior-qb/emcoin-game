// Renders every sound off-line and checks it is audible, never clips and ends; then plays a real roll and checks timing and the mute button.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),url=require('node:url'),path=require('node:path')
const lib=require('esbuild').buildSync({entryPoints:[path.join(__dirname,'sound.js')],bundle:true,format:'iife',globalName:'S',write:false}).outputFiles[0].text
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']}),errors=[]
 try{
  const p=await b.newPage();await p.goto('about:blank');await p.addScriptTag({content:lib})
  const heard=await p.evaluate(async()=>{
   const out={}
   for(const name of Object.keys(S.SOUNDS)){
    const c=new OfflineAudioContext(1,44100*5,44100)
    S.SOUNDS[name](c,S.chain(c,c.destination),.3) // The limiter needs a moment to settle, as in a running game.
    const d=(await c.startRendering()).getChannelData(0);let peak=0,end=0,energy=0
    for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);peak=Math.max(peak,v);energy+=v*v;if(v>.002)end=i/44100-.3}
    out[name]={peak:+peak.toFixed(3),seconds:+end.toFixed(2),energy:+energy.toFixed(0)}
   }
   return out
  })
  if(process.argv.includes('-v'))console.table(heard)
  for(const [name,x] of Object.entries(heard)){
   assert.ok(x.peak>.03&&x.peak<.9,name+' level '+x.peak)
   assert.ok(x.seconds<(name==='win'?3.6:2.4),name+' lasts '+x.seconds)
  }
  await p.close()
  const g=await b.newPage({viewport:{width:800,height:360},reducedMotion:'reduce'});g.on('pageerror',e=>errors.push(e.message))
  // Count the notes the game starts instead of listening.
  await g.addInitScript(()=>{
   window.notes=[];const start=OscillatorNode.prototype.start
   OscillatorNode.prototype.start=function(at){notes.push({at:at-this.context.currentTime,hz:this.frequency.value});return start.call(this,at)}
  })
  await g.goto(url.pathToFileURL(path.join(__dirname,'GocHocTap.html')).href+'?lite');await g.waitForTimeout(700)
  const phase=k=>g.waitForFunction(k=>document.body.dataset.phase===k,k,{timeout:20000}),tap=a=>g.locator('[data-a="'+a+'"]:visible').first().click()
  await tap('next');await phase('roles');await tap('next');await phase('roll')
  assert.ok(await g.evaluate(()=>notes.length)>0,'taps make a sound')
  await g.evaluate(()=>{notes.length=0});await tap('go')
  const total=await g.waitForFunction(()=>window.EmCoinRules&&notes.length>20&&notes.reduce((m,x)=>Math.max(m,x.at),0));assert.ok(await total.jsonValue()>3.6)
  await phase('effect')
  assert.equal(await g.locator('[data-a=sound]').getAttribute('aria-pressed'),'false')
  await tap('sound');await g.evaluate(()=>{notes.length=0});await tap('menu');await g.waitForTimeout(150)
  assert.equal(await g.evaluate(()=>notes.length),0,'muted game stays silent')
  await g.reload();await g.waitForTimeout(700)
  assert.equal(await g.locator('[data-a=sound]').getAttribute('aria-pressed'),'true','mute is remembered')
  await tap('sound');await g.waitForTimeout(100);assert.ok(await g.evaluate(()=>notes.length)>0)
  assert.deepEqual(errors,[]);console.log('sound ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
