// Choosing feelings: four big cards at a time, arrows, dots and a swipe, on phone sizes, in both game lengths.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']}),errors=[]
 try{
  for(const [w,h,seats,total] of [[800,360,5,16],[667,375,7,32],[1072,849,5,16]]){
   const p=await b.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'});p.setDefaultTimeout(15000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(require('url').pathToFileURL(require('path').resolve('GocHocTap.html')).href+'?lite');await p.waitForTimeout(700)
   const tap=a=>p.evaluate(a=>(document.querySelector('#shade [data-a="'+a+'"]')||document.querySelector('[data-a="'+a+'"]')).click(),a)
   const phase=k=>p.waitForFunction(k=>document.body.dataset.phase===k,k,{timeout:30000})
   await tap('new:'+seats).catch(async()=>{await tap('menu');await tap('room');await tap('new:'+seats)})
   await tap('menu');await tap('scenes');await tap('scene:normal');await phase('effect');await tap('next');await phase('situation');await tap('next');await phase('emotion')
   const seen=()=>p.evaluate(()=>[...document.querySelectorAll('.feelings button:not([hidden])')].map(x=>x.dataset.a))
   const fits=()=>p.evaluate(()=>[...document.querySelectorAll('.feelings button:not([hidden])')].filter(x=>{
    const box=x.getBoundingClientRect(),text=x.querySelector('.meaning').getBoundingClientRect(),name=x.querySelector('strong')
    return text.bottom>box.bottom-3||name.scrollWidth>box.width||box.bottom>innerHeight
   }).map(x=>x.textContent))
   const first=await seen(),all=[];assert.equal(first.length,4)
   await p.click('[data-a="'+first[1]+'"]')
   for(let i=0;i<total/4;i++){all.push(...await seen());assert.deepEqual(await fits(),[],w+' group '+i);await p.click('[data-a="page:1"]')}
   assert.equal(new Set(all).size,total);assert.deepEqual(await seen(),first)
   assert.equal(await p.locator('.feelings .chosen').count(),1);assert.equal(await p.locator('.dots .has').count(),1)
   await p.click('[data-a="page:-1"]');assert.deepEqual(await seen(),all.slice(-4))
   await p.click('[data-a="group:0"]');assert.deepEqual(await seen(),first)
   const box=await p.locator('.feelings').boundingBox(),y=box.y+box.height/2
   await p.mouse.move(box.x+box.width*.7,y);await p.mouse.down();await p.mouse.move(box.x+box.width*.4,y,{steps:4});await p.mouse.up()
   assert.deepEqual(await seen(),all.slice(4,8));assert.equal(await p.locator('.feelings .chosen').count(),1)
   assert.match(await p.locator('.actions .primary').innerText(),/\(1\)/)
   await p.close()
  }
  assert.deepEqual(errors,[]);console.log('picker ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
