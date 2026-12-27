const {test}=require('node:test')
const assert=require('node:assert/strict')
const R=require('./rules.js')
const tiles='start storm normal lucky hug normal lucky storm hug rest normal storm normal lucky hug finish normal normal lucky storm storm normal hug lucky random normal hug lucky normal storm'.split(' ')
function start(n=5){
 const s=R.create(n<7?'short':'full',n)
 for(const step of ['journal-before','roles','roll'])assert.equal(R.next(s),step)
 return s
}
test('36 pairs × 30 starting squares, wrap, effect once, no extra roll',()=>{
 assert.deepEqual(R.TILES,tiles)
 for(let i=0;i<30;i++)for(let a=1;a<=6;a++)for(let b=1;b<=6;b++){
  const s=start();s.position=i
  assert.ok(R.roll(s,[a,b]))
  const expected=(i+a+b)%30,k=tiles[expected]
  assert.deepEqual([s.die,s.position,s.tile,s.phase],[a+b,expected,k,'effect'])
  assert.equal(s.players[1].wallet,k==='rest'?0:1+{start:1,normal:1,lucky:2,hug:1,random:1,finish:1,storm:0}[k])
  assert.equal(s.health,k==='rest'?1:0)
  const snap=R.clone(s)
  assert.equal(R.roll(s,[1,1]),false);R.resolve(s);assert.deepEqual(s,snap)
  R.invariant(s)
 }
})
test('invalid dice rejected without mutation',()=>{
 const s=start(),snap=R.clone(s)
 for(const d of [1,null,[],[1],[1,2,3],[1,0],[7,1],[2.4,3],[1,'3'],[NaN,1]]){
  assert.equal(R.roll(s,d),false);assert.deepEqual(s,snap)
 }
})
test('all 8 tile branches in all 6 group sizes',()=>{
 for(let n=5;n<=10;n++)for(const k of new Set(tiles)){
  const s=start(n)
  assert.equal(s.target,n*3);assert.equal(s.sender,1)
  assert.equal(R.MODES[s.mode].emotions.length,n<7?16:32)
  const roles=s.players.map(p=>p.role).sort()
  R.setScenario(s,k);R.roll(s,[1,1])
  const pos=s.position
  assert.equal(s.tile,k)
  const expected=['effect']
  if(k==='lucky'&&n>5)expected.push('healing')
  if(k==='hug')expected.push('care')
  if(k==='storm')expected.push('silence')
  if(k==='finish')expected.push('gate')
  if(!['lucky','rest','hug'].includes(k))expected.push('situation','emotion','story','connector','reflection','responses')
  expected.push('deposit')
  if(k==='normal')expected.push('shuffle')
  expected.push('journal-after','roll')
  for(const step of expected){
   assert.equal(s.phase,step,k)
   if(step==='silence'){
    const id=R.actor(s,'silencer')
    assert.equal(R.silence(s,id),false);assert.ok(R.silence(s,(id+1)%n))
    for(const role of ['connector','opener'])assert.ok(![s.sender,s.muted].includes(R.actor(s,role)))
   }
   if(step==='healing'){assert.ok(R.heal(s,2));assert.ok(!R.heal(s,2))}
   if(step==='emotion'){assert.equal(R.next(s),'emotion');s.emotions=[1,2]}
   if(['care','situation','reflection'].includes(step))assert.ok(s[step]>=1)
   if(step==='deposit'){
    if(k==='rest')assert.ok(!R.donate(s,s.sender))
    assert.ok(R.donate(s,0));assert.ok(!R.donate(s,0))
   }
   R.next(s);R.invariant(s)
  }
  assert.deepEqual([s.phase,s.turn,s.sender,s.position,s.muted],['roll',2,2,pos,null])
  assert.deepEqual(s.players.map(p=>p.role).sort(),roles)
  assert.equal(s.roleOverrides.length,k==='random'?1:0)
 }
})
test('storm subtracts once, sleep lasts three turns, no negative coins',()=>{
 const s=start()
 s.players[0].wallet=0;s.health=1
 R.setScenario(s,'storm');R.roll(s,[1,1]);R.resolve(s)
 assert.equal(s.health,0);assert.equal(s.stormLoss,1);R.invariant(s)
 const r=start();r.players[1].wallet=0;r.health=1
 R.setScenario(r,'rest');R.roll(r,[1,1]);assert.equal(r.health,1);R.invariant(r)
 const a=start();R.setScenario(a,'random');R.roll(a,[1,1])
 for(let i=3;i;i--){assert.equal(a.roleOverrides[0].remaining,i);R.newTurn(a)}
 assert.deepEqual(a.roleOverrides,[])
})
test('a group that always gives wins in the promised time',()=>{
 for(const n of [5,6]){
  const turns=Array.from({length:60},()=>{
   const s=start(n),die=()=>1+Math.floor(Math.random()*6)
   while(!s.finished){
    assert.ok(s.turn<120)
    R.roll(s,[die(),die()])
    while(s.phase!=='roll'&&!s.finished){
     if(s.phase==='silence')R.silence(s,(R.actor(s,'silencer')+1)%n)
     if(s.phase==='emotion')s.emotions=[1]
     if(s.phase==='deposit')s.players.forEach(p=>R.donate(s,p.id))
     R.next(s);R.invariant(s)
    }
   }
   return s.turn
  }).sort((a,b)=>a-b)
  assert.ok(turns[30]<=22,n+' bạn: '+turns[30]+' lượt')
 }
})
test('no repeats within a shuffled deck',()=>{
 const s=start()
 for(const [k,n] of Object.entries({situation:15,reflection:14,care:15}))
  for(let i=0;i<3;i++)assert.deepEqual(Array.from({length:n},()=>R.draw(s,k)).sort((a,b)=>a-b),Array.from({length:n},(_,i)=>i+1))
})
test('end gate requires empty wallets AND health; last journal precedes win',()=>{
 for(let n=5;n<=10;n++){
  const s=R.prepareFinale(n<=6?'short':'full',n)
  assert.equal(s.phase,'gate');assert.ok(R.readyToWin(s));assert.ok(!s.finished)
  assert.ok(!R.readyToWin({...s,health:s.target-1}))
  const copy=R.clone(s);copy.players[0].wallet++;assert.ok(!R.readyToWin(copy))
  assert.equal(R.next(s),'journal-after');assert.equal(R.next(s),'finish')
  assert.ok(s.commonInHealth&&s.finished);R.invariant(s)
 }
})
