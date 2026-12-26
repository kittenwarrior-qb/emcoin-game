// Draws the same moments in the prototype's pages and in the new client, and compares them pixel by pixel.
const {chromium}=require('playwright'),sharp=require('sharp'),assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url'),create=require('../server/index.cjs')
const moments=[['bàn chơi',()=>renderShot(.4)],...[[.5,3,4],[1.3,3,4],[2.6,3,4]].map(([age,a,b])=>['tung '+age+'s',([age,a,b])=>renderRoll(age,a,b),[age,a,b]]),
 // One landing for each kind of tile: the coin starts just before it.
 ...Object.entries({storm:1,normal:2,lucky:3,hug:4,rest:9,finish:15,random:24,start:0}).map(([kind,at])=>['ô '+kind,([from])=>{for(let t=0;t<5.2;t+=.1)renderRoll(t,1,1,0,from);return renderRoll(5.2,1,1,0,from)},[(at+28)%30]])]
;(async()=>{
 const server=create();await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']}),errors=[]
 try{
  await Promise.all(['GocHocTap','AnhSao','EmCoin'].map(async file=>{
   const pages=await Promise.all([pathToFileURL(path.join(__dirname,'..',file+'.html')).href,'http://127.0.0.1:'+server.address().port+'/'+file+'.html'].map(async url=>{
    const p=await browser.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>{let n=7;Math.random=()=>(n=n*16807%2147483647)/2147483647})
    await p.goto(url+'?render');await p.waitForFunction(()=>window.renderShot?.(.4).calls>0)
    await p.evaluate(()=>document.fonts.ready);await p.waitForLoadState('networkidle');await p.waitForTimeout(900)
    return p
   }))
   for(const [name,draw,arg] of moments){
    const [a,b]=await Promise.all(pages.map(async p=>{
     // The picture is read in the same task as the drawing, so nothing can come in between.
     const data=await p.evaluate(([code,arg])=>{const stats=(0,eval)('('+code+')')(arg);return {png:document.querySelector('canvas').toDataURL(),calls:stats?.calls}},[draw.toString(),arg])
     return {calls:data.calls,...await sharp(Buffer.from(data.png.split(',')[1],'base64')).raw().toBuffer({resolveWithObject:true})}
    }))
    assert.equal(a.data.length,b.data.length);let off=0,lit=0
    for(let i=0;i<a.data.length;i++){if(Math.abs(a.data[i]-b.data[i])>2)off++;if(a.data[i])lit++}
    assert.ok(lit>a.data.length/3,'ảnh trống');assert.equal(a.calls,b.calls)
    assert.ok(off/a.data.length<.0005,file+' · '+name+': lệch '+(off/a.data.length*100).toFixed(3)+'%')
    console.log(file+' · '+name+' · lệch '+(off/a.data.length*100).toFixed(4)+'%')
   }
  }))
  assert.deepEqual(errors,[]);console.log('Hình giống nhau')
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
