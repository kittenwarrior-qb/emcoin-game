const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:960,height:540}})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto(require('url').pathToFileURL(require('path').resolve('BanNho.html')).href+'?sheet')
  await p.evaluate(()=>sheet(['sadness','angry','joy'],[.36,.62,1.4,1.7,2.4,3.1],160))
  await p.waitForTimeout(250);await p.screenshot({path:'moods.png',clip:{x:0,y:0,width:960,height:480}})
  if(process.argv.includes('--video')){
   await p.goto(require('url').pathToFileURL(require('path').resolve('BanNho.html')).href+'?trio&render')
   const ff=require('node:child_process').spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','emotions.mp4'],{stdio:['pipe','inherit','inherit']})
   const done=new Promise(resolve=>ff.on('close',resolve))
   for(let i=0;i<180;i++){
    const data=await p.evaluate(i=>{pose(i/30);return document.querySelector('canvas').toDataURL('image/jpeg',.96).split(',')[1]},i)
    ff.stdin.write(Buffer.from(data,'base64'))
   }
   ff.stdin.end();assert.equal(await done,0)
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()