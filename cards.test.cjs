// Three phones in one room: the same card floats for everyone, and closing or reopening is private.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const server=require('./room.cjs')({dice:()=>[1,1]})
server.listen(0,async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
 try{
  const url='http://127.0.0.1:'+server.address().port+'/?lite&room=thebai&seats=5#t',ps=[]
  for(const [w,h] of [[800,360],[800,360],[1226,640]]){const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();p.on('pageerror',e=>{console.log('ERR',e.message);process.exitCode=1});await p.goto(url);await p.waitForSelector('.seat');ps.push(p)}
  const phase=k=>Promise.all(ps.map(p=>p.waitForFunction(k=>document.body.dataset.phase===k,k,{timeout:15000})))
  const tap=(p,a)=>p.evaluate(a=>{const e=document.querySelector('[data-a="'+a+'"]');if(!e)throw Error('no '+a+' '+document.body.dataset.phase);e.click()},a)
  const all=a=>Promise.all(ps.map(p=>p.evaluate(a=>document.querySelector('#shade [data-a="'+a+'"]')?.click(),a)))
  const ids=p=>p.evaluate(()=>document.querySelector('canvas').dataset.cards||'')
  const same=async n=>{const l=await Promise.all(ps.map(ids));assert.equal(new Set(l).size,1,l.join(' / '));assert.equal(l[0]?l[0].split(',').length:0,n)}
  const move=async a=>{for(const p of ps){if(await p.evaluate(a=>{const e=document.querySelector('[data-a="'+a+'"]');if(!e)return false;e.click();return true},a))return}throw Error('nobody can '+a)}
  await phase('journal-before');await move('next');await phase('roles');await same(0);await move('next');await phase('roll')
  await move('go');await phase('effect');await all('close');await ps[0].waitForTimeout(2600);
  await move('next');await phase('situation');await ps[0].waitForTimeout(1500);await all('close');await same(1);
  // A card can be pulled away; let go, it returns to its place and nothing opens.
  {
   const p=ps[2],id=await ids(p),at=()=>p.evaluate(id=>cardAt(id),id)
   await p.waitForFunction(id=>cardAt(id),id);await p.waitForTimeout(700)
   const [x,y]=await at();await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+220,y+20,{steps:8});await p.waitForTimeout(500)
   assert.ok((await at())[0]>x+150,'card follows the pointer');await p.mouse.up()
   await p.waitForFunction(([id,x,y])=>{const c=cardAt(id);return c&&Math.hypot(c[0]-x,c[1]-y)<9},[id,x,y],{timeout:4000})
   assert.equal(await p.locator('.heroCard').count(),0)
  }
  // Reopen by a real tap on the floating card, on one phone only.
  const touch=async(p,id)=>{await p.waitForFunction(id=>cardAt(id),id);await p.waitForTimeout(700);await p.mouse.click(...await p.evaluate(id=>cardAt(id),id))}
  await touch(ps[0],await ids(ps[0]))
  assert.equal(await ps[0].locator('.heroCard').count(),1);assert.equal(await ps[1].locator('.heroCard').count(),0);await all('close')
  await move('next');await phase('emotion');for(const n of [1,4,7,9]){await tap(ps[1],'pick:'+n);await ps[1].waitForTimeout(120)};await all('close');await same(5);
  await tap(ps[1],'go');await move('next');await phase('story');await all('close');await same(5);
  await touch(ps[2],(await ids(ps[2])).split(',')[0]);assert.equal(await ps[2].locator('.story>div').count(),5);await all('close')
  await move('next');await phase('connector');
  await move('next');await phase('reflection');await ps[0].waitForTimeout(1500);await all('close');await same(6);
  await move('next');await phase('responses');await move('next');await phase('deposit');
  // A late phone sees the cards too.
  await ps[2].reload();await ps[2].waitForFunction(()=>document.querySelector('canvas')?.dataset.cards);await same(6)
  console.log('cards shared ok')
 }catch(e){console.error(e);process.exitCode=1}finally{await b.close();server.close();process.exit()}
})
