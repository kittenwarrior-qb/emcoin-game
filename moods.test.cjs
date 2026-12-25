const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:960,height:540}})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto(require('url').pathToFileURL(require('path').resolve('BanNho.html')).href+'?sheet')
  await p.evaluate(()=>sheet(['sadness','angry','joy'],[.36,.62,1.4,1.7,2.4,3.1],160))
  await p.waitForTimeout(250);await p.screenshot({path:'moods.png',clip:{x:0,y:0,width:960,height:480}})
  await p.evaluate(()=>{
   const names=['angry','anticipation','joy','trust','fear','surprise','sadness','disgust']
   const labels=['Giận dữ','Mong đợi','Vui vẻ','Tin tưởng','Sợ hãi','Bất ngờ','Buồn bã','Chán ghét']
   const out=document.createElement('canvas');out.width=960;out.height=480
   const ctx=out.getContext('2d')
   ctx.textAlign='center';ctx.font='bold 19px system-ui';ctx.fillStyle='#284768'
   names.forEach((name,i)=>{
    sheet([name],[i===2?.55:i===3?1.35:1.6],240)
    const x=(i%4)*240,y=Math.floor(i/4)*240
    ctx.drawImage(document.querySelector('canvas'),x,y)
    ctx.fillText(labels[i],x+120,y+218)
   })
   document.body.replaceChildren(out)
  })
  await p.screenshot({path:'eight.png',clip:{x:0,y:0,width:960,height:480}})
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