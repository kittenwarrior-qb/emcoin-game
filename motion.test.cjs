const {chromium}=require('playwright'),assert=require('node:assert/strict')
const R=require('./rules.js')
const url=require('url').pathToFileURL
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:960,height:490}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e))
 await p.goto(url(require('path').resolve('GocHocTap.html')).href+'?render')
 await p.waitForFunction(()=>window.renderShot(.4).calls>0)
 await p.waitForTimeout(500)
 const frame=async (time,start=0,angle=0)=>p.evaluate(([time,start,angle])=>renderRoll(time,4,3,angle,start).calls,[time,start,angle])
 const hit=i=>R.timing.walk+i*R.timing.step
 for(const [name,t,start,angle] of [['step',hit(4)+.105,0,0],['landing',hit(7)+.17,0,0],['rest',hit(7)+.35,0,0],['wrap',hit(7)+.17,23,.21]]){
  const calls=await frame(t,start,angle)
  console.log(name,calls)
  assert.equal(calls,name==='landing'||name==='wrap'?30:29)
  await p.screenshot({path:'coin-'+name+'.png'})
 }
 assert.deepEqual(errors,[])
 if(process.argv.includes('--video')){
  const ff=require('node:child_process').spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-i','-','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','coin.mp4'],{stdio:['pipe','inherit','inherit']})
  const done=new Promise(resolve=>ff.on('close',resolve))
  await frame(hit(0),0,-.21)
  for(let i=0;i<99;i++){
   const data=await p.evaluate(t=>{renderRoll(t,4,3);return document.querySelector('canvas').toDataURL('image/jpeg',.94).split(',')[1]},hit(0)-.37+i/30)
   ff.stdin.write(Buffer.from(data,'base64'))
  }
  ff.stdin.end();assert.equal(await done,0)
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
