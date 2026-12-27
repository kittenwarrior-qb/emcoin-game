const {test,after}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{EventEmitter}=require('node:events'),WebSocket=require('ws')
const create=require('./index.cjs'),{cleanName,createRoom}=require('./room.cjs'),R=require('../rules.js')
const open=[]
after(()=>open.forEach(s=>s.listening&&s.close()))
async function start(options){
 const server=create({dice:()=>[1,1],site:'none',...options});open.push(server)
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 server.base='127.0.0.1:'+server.address().port;return server
}
const make=async(server,seats=5)=>(await (await fetch('http://'+server.base+'/api/rooms',{method:'POST',body:JSON.stringify({seats})})).json()).code
function player(server,code,hello={}){
 const ws=new WebSocket('ws://'+server.base+'/room?room='+code,{origin:'http://'+server.base}),p={ws,chat:[],waits:[]}
 ws.on('open',()=>ws.send(JSON.stringify({type:'join',...hello})))
 ws.on('message',raw=>{
  const m=JSON.parse(raw)
  if(m.type==='seat'){p.id=m.id;p.token=m.token}
  if(m.type==='chat')p.chat.push(m)
  if(m.type==='state')p.state=m
  p.waits=p.waits.filter(w=>!w())
 })
 p.closed=new Promise(r=>ws.on('close',r));ws.on('error',()=>{})
 p.until=(f,what='state')=>new Promise((ok,no)=>{
  const t=setTimeout(()=>no(Error('timeout: '+what+', phase '+p.state?.game.phase)),9000)
  const w=()=>{if(!p.state||!f(p.state))return false;clearTimeout(t);ok(p.state);return true}
  if(!w())p.waits.push(w)
 })
 p.move=(action,value)=>ws.send(JSON.stringify({type:'move',action,value,rev:p.state.rev}))
 p.phase=k=>p.until(m=>m.game.phase===k&&!m.rolling,k)
 return p
}
const nap=ms=>new Promise(r=>setTimeout(r,ms))
// A phone without a network, for driving a room directly.
function phone(){
 const c=Object.assign(new EventEmitter(),{readyState:1,close(){},ping(){this.emit('pong')},send(t){const m=JSON.parse(t);if(m.type==='state')c.last=m}})
 c.move=(action,value)=>c.emit('message',JSON.stringify({type:'move',action,value,rev:c.last.rev}))
 return c
}

test('names are safe to draw',()=>{
 assert.doesNotMatch(cleanName('<img src=x onerror="a">Bé'),/[<>"=&]/)
 assert.equal(cleanName('  Nguyễn   Ánh '),'Nguyễn Ánh');assert.ok([...cleanName('a'.repeat(99))].length<=12)
 assert.equal(cleanName({}),'');assert.equal(cleanName('<>&"\''),'')
})
test('rooms: only real ones open, sizes are checked',async()=>{
 const server=await start({perMinute:{create:3,look:99}}),url='http://'+server.base+'/api/rooms'
 assert.equal((await fetch(url,{method:'POST',body:'{"seats":4}'})).status,400)
 assert.equal((await fetch(url,{method:'POST',body:'x'})).status,400)
 assert.equal((await fetch(url+'/NOPE1')).status,404)
 assert.equal(await player(server,'NOPE1').closed,4004)
 const code=await make(server,7),info=await (await fetch(url+'/'+code.toLowerCase())).json()
 assert.deepEqual(info,{code,count:7,online:0,open:true,started:false,names:[]})
 assert.equal((await fetch(url,{method:'POST',body:'{"seats":5}'})).status,429)
})
test('a page from another site cannot connect',async()=>{
 const server=await start(),code=await make(server)
 const ws=new WebSocket('ws://'+server.base+'/room?room='+code,{origin:'http://evil.test'})
 assert.match((await new Promise(r=>ws.on('error',r))).message,/401/)
})
test('a full turn: host covers empty seats, stale and foreign moves do nothing',async()=>{
 const server=await start(),code=await make(server)
 const a=player(server,code,{name:'Bống'});await a.phase('journal-before')
 const b=player(server,code,{name:'Bống'})
 await Promise.all([a,b].map(p=>p.until(m=>m.online.length===2)))
 assert.deepEqual(a.state.game.players.slice(0,2).map(p=>p.name),['Bống','Bống 2'])
 for(const hidden of ['decks','history','events','journals'])assert.ok(!(hidden in a.state.game),hidden)
 b.move('next');await nap(80);assert.equal(b.state.game.phase,'journal-before')
 a.move('next');await a.phase('roles');a.move('next');await Promise.all([a.phase('roll'),b.phase('roll')])
 a.move('roll');await nap(80);assert.equal(a.state.rolling,null)
 b.move('roll');await a.until(m=>m.rolling);b.move('roll')
 const landed=await b.phase('effect');assert.equal(landed.game.position,2);assert.equal(landed.game.tile,'normal')
 b.move('next');await b.phase('situation');assert.ok(b.state.game.situation);assert.ok(b.state.end>Date.now())
 b.move('next');await b.phase('emotion')
 b.move('next');b.move('pick',99);b.move('pick',1);await b.until(m=>m.game.emotions.length)
 b.move('next');await Promise.all([a.phase('story'),b.phase('story')])
 b.ws.send(JSON.stringify({type:'chat',text:' Xin chào '}));await nap(60);assert.deepEqual(a.chat,[{type:'chat',id:1,text:'Xin chào'}])
 b.move('next');await a.phase('connector')
 for(const k of ['reflection','responses','deposit']){a.move('next');await a.phase(k)}
 await b.phase('deposit')
 b.move('give',0);a.move('give',0);await b.until(m=>m.game.health===1);b.move('give',1);await b.until(m=>m.game.health===2)
 b.move('give',1);await nap(60);assert.equal(b.state.game.health,2);assert.deepEqual(b.state.game.deposited,[0,1])
 await a.until(m=>m.game.health===2);a.move('next');await a.phase('shuffle');a.move('next');await a.phase('journal-after');a.move('next')
 const s=(await a.phase('roll')).game;assert.equal(s.turn,2);assert.equal(s.sender,2);assert.equal(s.players[0].name,'Bống')
})
test('coming back: same seat, a second tab gets its own, leaving frees a seat, a full room says so',async()=>{
 const server=await start(),code=await make(server),all=[]
 for(let i=0;i<5;i++){const p=player(server,code,{name:'P'+i});await p.until(m=>m.online.length===i+1);all.push(p)}
 assert.equal(await player(server,code).closed,4001)
 const again=player(server,code,{token:all[1].token});assert.equal(await all[1].closed,4003)
 await again.until(m=>m.online.length===5);assert.equal(again.id,1);assert.equal(again.state.game.players[1].name,'P1')
 // The browser remembers seat 2, but a live tab sits there.
 assert.equal(await player(server,code,{token:all[2].token,weak:true}).closed,4001)
 all[2].ws.send('{"type":"leave"}');await all[2].closed;await again.until(m=>m.online.length===4)
 const fresh=player(server,code,{name:'Mới'});await fresh.until(m=>m.online.length===5);assert.equal(fresh.id,2)
 assert.equal(fresh.state.game.players[2].name,'Mới')
 all[0].ws.close();assert.notEqual((await again.until(m=>!m.online.includes(0))).host,0)
 const back=player(server,code,{token:all[0].token,weak:true});await back.until(m=>m.online.length===5);assert.equal(back.id,0)
})
test('a restart keeps the game, the seats and the time left',async()=>{
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'emcoin-')),one=await start({dataDir}),code=await make(one)
 const a=player(one,code,{name:'Hoa'});await a.phase('journal-before')
 a.move('next');await a.phase('roles');a.move('next');await a.phase('roll');a.move('roll');await a.phase('effect');a.move('next')
 const before=(await a.phase('situation')).game;one.close();await a.closed
 assert.ok(!fs.readFileSync(path.join(dataDir,'room-'+code+'.json'),'utf8').includes(a.token))
 const two=await start({dataDir}),b=player(two,code,{token:a.token}),now=await b.phase('situation')
 assert.equal(b.id,0);assert.deepEqual(now.game,before);assert.ok(now.end>Date.now()&&now.end<=Date.now()+45e3)
 b.move('next');await b.phase('emotion');two.close()
 fs.rmSync(dataDir,{recursive:true,force:true})
})
test('the clock waits while nobody is there; a roll cut off by a restart still lands',async()=>{
 const room=createRoom({code:'TEST',dice:()=>[1,1]}),c=phone();await room.join(c,{})
 c.move('next');c.move('next');c.move('roll')
 const cut=createRoom({code:'TEST',saved:JSON.parse(JSON.stringify(room.save()))});room.dispose()
 assert.equal(cut.save().s.phase,'effect');assert.equal(cut.save().s.position,2)
 const d=phone();await cut.join(d,{});d.move('next');assert.equal(d.last.game.phase,'situation');assert.ok(d.last.end)
 d.emit('close');const held=cut.save().paused;assert.ok(held>40e3&&held<=45e3);await nap(120);assert.equal(cut.save().paused,held)
 const e=phone();await cut.join(e,{});assert.ok(e.last.end-Date.now()>held-200);cut.dispose()
})
test('whole games to the win, at every table size',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 for(let count=5;count<=10;count++){
  let s
  // Lucky pays two but only one can leave a wallet each turn, so the last coins come from a tile that pays one.
  const dice=()=>{const want=s.health+s.players.reduce((sum,p)=>sum+p.wallet,0)+2<s.target?'lucky':'hug',n=Array.from({length:11},(_,i)=>i+2).find(d=>R.TILES[(s.position+d)%30]===want)||2,a=Math.min(6,n-1);return [a,n-a]}
  const room=createRoom({code:'T'+count+'00',count,dice}),c=phone();await room.join(c,{})
  s=c.last.game
  for(let i=0;i<4000&&s.phase!=='finish';i++,s=c.last.game){
   if(c.last.rolling){t.mock.timers.tick(9000);continue}
   if(s.phase==='roll'){c.move('roll');continue}
   if(s.phase==='care')c.move('recipient','group')
   if(s.phase==='deposit')for(const p of s.players)c.move('give',p.id)
   c.move('next')
  }
  assert.equal(s.phase,'finish',count+' seats');assert.ok(s.health>=s.target)
  c.move('restart');assert.equal(c.last.game.phase,'journal-before');room.dispose()
 }
})
