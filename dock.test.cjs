// Every step of a turn: at most two buttons, one of them the main one, nothing overlapping or off screen.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']}),errors=[]
 try{
  for(const seats of [5,10]){
   const p=await b.newPage({viewport:{width:800,height:360},reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message))
   await p.goto(require('url').pathToFileURL(require('path').resolve('GocHocTap.html')).href+'?lite');await p.waitForTimeout(800)
   const tap=a=>p.evaluate(a=>(document.querySelector('#shade [data-a="'+a+'"]')||document.querySelector('[data-a="'+a+'"]')).click(),a)
   const phase=()=>p.evaluate(()=>document.body.dataset.phase)
   const check=async()=>{
    const k=await phase();await p.evaluate(()=>document.querySelector('#shade.stage [data-a=close]')?.click())
    const r=await p.evaluate(()=>{
     const box=e=>{const r=e.getBoundingClientRect();return {t:e.innerText,l:r.left,r:r.right,b:r.bottom,y:r.top}}
     return {buttons:[...document.querySelectorAll('.dock button')].map(box),main:document.querySelectorAll('.dock .cta').length,coach:box(document.querySelector('#coach')),head:[...document.querySelectorAll('header>.row')].map(box),notes:[...document.querySelectorAll('.seat small')].filter(e=>e.innerText).map(box)}
    })
    assert.ok(r.coach.y>=0&&r.coach.b<=74,seats+' '+k+' banner on the board: '+JSON.stringify(r.coach))
    assert.ok(r.coach.l>=r.head[0].r&&r.coach.r<=r.head[1].l,seats+' '+k+' banner over the top bar: '+JSON.stringify([r.coach,r.head]))
    assert.ok(r.buttons.length<=2&&r.main<=1,k+' '+JSON.stringify(r.buttons))
    for(const x of [...r.buttons,...r.notes])assert.ok(x.l>=0&&x.r<=800&&x.b<=360,seats+' '+k+' off screen '+x.t)
    const row=[...r.notes].sort((a,b)=>a.l-b.l);row.forEach((x,i)=>i&&assert.ok(x.l>=row[i-1].r-1,seats+' '+k+' '+row[i-1].t+' | '+x.t))
    const edge=Math.max(...row.map(x=>x.r));for(const x of r.buttons)assert.ok(x.l>=edge-1||x.b<=row[0].y,seats+' '+k+' button over a face: '+x.t)
    return k
   }
   await tap('menu');await tap('room');await tap('new:'+seats)
   // The banner can be tucked away and stays that way in the next step.
   const words=p.locator('#say .words')
   assert.ok(await words.isVisible());await p.click('#say .fold');assert.ok(await words.isHidden())
   await tap('next');assert.ok(await words.isHidden());await p.click('#say .fold');assert.ok(await words.isVisible())
   await tap('menu');await tap('room');await tap('new:'+seats)
   const seen=[]
   for(const tile of ['','normal','storm','hug']){
    if(tile){await tap('menu');await tap('scenes');await tap('scene:'+tile);await p.waitForFunction(()=>document.body.dataset.phase==='effect',null,{timeout:20000})}
    for(let i=0;i<16;i++){
     const k=await check();seen.push(k);if(k==='roll')break
     if(k==='emotion'){await tap('go');await tap('pick:3')}
     if(k==='silence')await p.evaluate(()=>document.querySelector('[data-a^="silence:"]').click())
     else if(k==='care'&&await p.locator('[data-a="recipient:group"]').count())await tap('recipient:group')
     else await tap('next')
    }
   }
   for(const k of ['roles','shuffle','silence','care','responses','deposit','journal-after'])assert.ok(seen.includes(k),k)
   await p.close()
  }
  assert.deepEqual(errors,[]);console.log('dock ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
