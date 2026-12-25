// Every sound is made on the spot from a few sine waves and a little noise: nothing to download, almost nothing to compute.
// Wood (marimba) is for hands and pieces, bells are for the group's good moments. No music plays underneath.
const KEY='emcoin:sound'
// C major pentatonic, so notes that overlap always agree.
const note=i=>261.63*2**(([0,2,4,7,9][((i%5)+5)%5]+12*Math.floor(i/5))/12)

function tone(c,out,at,hz,{gain=.2,decay=.5,type='sine',to,attack=.004}={}){
 const o=c.createOscillator(),g=c.createGain()
 o.type=type;o.frequency.setValueAtTime(hz,at)
 if(to)o.frequency.exponentialRampToValueAtTime(to,at+decay)
 g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain,at+attack);g.gain.exponentialRampToValueAtTime(.0004,at+attack+decay)
 o.connect(g).connect(out);o.start(at);o.stop(at+attack+decay+.02)
}
const wood=(c,out,at,hz,gain=.24,decay=.42)=>{
 tone(c,out,at,hz,{gain,decay})
 tone(c,out,at,hz*3.93,{gain:gain*.26,decay:decay*.2,attack:.002})
}
const bell=(c,out,at,hz,gain=.13,decay=1.1)=>{
 tone(c,out,at,hz,{gain,decay})
 tone(c,out,at,hz*2.76,{gain:gain*.32,decay:decay*.42,attack:.002})
 tone(c,out,at,hz*5.4,{gain:gain*.1,decay:decay*.16,attack:.002})
}
const noises=new WeakMap()
function noise(c,out,at,{gain=.1,length=.2,from=900,to=from,q=1,type='bandpass',attack=.01}={}){
 let data=noises.get(c)
 if(!data){
  data=c.createBuffer(1,c.sampleRate,c.sampleRate)
  const d=data.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  noises.set(c,data)
 }
 const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain()
 src.buffer=data;src.loop=true
 f.type=type;f.Q.value=q;f.frequency.setValueAtTime(from,at);f.frequency.exponentialRampToValueAtTime(to,at+length)
 g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain,at+attack);g.gain.exponentialRampToValueAtTime(.0004,at+length)
 src.connect(f).connect(g).connect(out);src.start(at,Math.random()*.7);src.stop(at+length+.02)
}
const run=(play,c,out,at,notes,gap,gain,decay)=>notes.forEach((n,i)=>play(c,out,at+i*gap,note(n),gain,decay))

export const SOUNDS={
 tap:(c,o,t)=>wood(c,o,t,note(7),.1,.12),
 page:(c,o,t)=>noise(c,o,t,{gain:.09,length:.13,from:1500,to:3200,q:.8}),
 // n is how many faces of the emotion list down, so each feeling has its own note.
 pick:(c,o,t,n=0)=>{wood(c,o,t,note(5+n%6),.2,.4);bell(c,o,t+.05,note(10+n%6),.05,.6)},
 unpick:(c,o,t)=>wood(c,o,t,note(4),.12,.2),
 draw:(c,o,t)=>noise(c,o,t,{gain:.13,length:.3,from:700,to:2600,q:.7,attack:.09}),
 card:(c,o,t)=>{noise(c,o,t,{gain:.07,length:.07,from:2200,q:.8,attack:.002});run(bell,c,o,t+.02,[7,9],.09,.09,.9)},
 shake:(c,o,t)=>{for(let i=0;i<6;i++)wood(c,o,t+i*.052,1050+(i*397%420),.06,.05)},
 // The felt takes the edge off: a low knock with a short click on top.
 die:(c,o,t,soft=0)=>{tone(c,o,t,210,{gain:soft?.14:.3,decay:.11,to:120});wood(c,o,t,soft?980:820,soft?.07:.14,.07)},
 total:(c,o,t)=>run(bell,c,o,t,[5,8],.1,.12,.9),
 step:(c,o,t,i=1)=>wood(c,o,t,note(1+i),.21,.32),
 // Where the pawn stops. Short, and never frightening, also for the storm.
 normal:(c,o,t)=>run(wood,c,o,t,[5,7],.11,.24,.5),
 lucky:(c,o,t)=>run(bell,c,o,t,[5,7,9,10,12,14],.07,.12,1),
 hug:(c,o,t)=>{for(const n of [0,2,4])tone(c,o,t,note(n),{gain:.12,decay:1.2,attack:.09});bell(c,o,t+.16,note(9),.07,1)},
 storm:(c,o,t)=>{noise(c,o,t,{gain:.3,length:1.1,from:260,to:110,q:.6,type:'lowpass',attack:.12});run(wood,c,o,t+.08,[4,3,1],.15,.2,.5)},
 random:(c,o,t)=>run(bell,c,o,t,[9,7,5,2],.17,.1,1.1),
 rest:(c,o,t)=>run(wood,c,o,t,[4,2,5],.17,.2,.6),
 start:(c,o,t)=>run(wood,c,o,t,[3,5,7,8],.09,.23,.5),
 finish:(c,o,t)=>run(bell,c,o,t,[5,8,10],.12,.13,1.1),
 // Each coin sounds a little higher as the shared fund fills.
 coin:(c,o,t,full=0)=>{const n=7+Math.round(full*5);bell(c,o,t,note(n),.15,.35);bell(c,o,t+.075,note(n+2),.15,.9)},
 cheer:(c,o,t)=>{tone(c,o,t,note(2),{gain:.13,decay:.7,attack:.05});tone(c,o,t+.14,note(5),{gain:.13,decay:.9,attack:.05})},
 chat:(c,o,t)=>tone(c,o,t,note(5),{gain:.13,decay:.12,to:note(8)}),
 turn:(c,o,t)=>run(wood,c,o,t,[3,7],.13,.2,.5),
 mine:(c,o,t)=>run(bell,c,o,t,[5,7,10],.12,.13,.9),
 time:(c,o,t)=>run(wood,c,o,t,[4,2],.15,.16,.4),
 win:(c,o,t)=>{
  run(bell,c,o,t,[5,7,8,10],.13,.13,1);run(wood,c,o,t,[0,2,3,5],.13,.2,.5)
  for(const n of [5,7,9])bell(c,o,t+.58,note(n),.1,2)
  run(bell,c,o,t+.8,[10,12,14,15,17],.09,.06,1.2)
 }
}
export function chain(c,out){
 const input=c.createGain(),limit=c.createDynamicsCompressor(),echo=c.createDelay(.3),wet=c.createGain()
 limit.threshold.value=-14;limit.ratio.value=6;limit.attack.value=.003;limit.release.value=.18
 // One quiet reflection, enough to place the sound in a room.
 echo.delayTime.value=.13;wet.gain.value=.16
 input.connect(limit);input.connect(echo);echo.connect(wet).connect(limit);limit.connect(out)
 return input
}

let ctx,bus,rollBus,quiet=false,last={},on=true
try{on=localStorage.getItem(KEY)!=='off'}catch{}
const Audio=window.AudioContext||window.webkitAudioContext
export const soundOn=()=>on&&!!Audio
export const soundReady=()=>!!Audio
// Browsers only allow sound after a touch. Until then calls are simply skipped.
function wake(){
 if(!on||!Audio||document.hidden)return
 if(!ctx){ctx=new Audio({latencyHint:'interactive'});bus=chain(ctx,ctx.destination)}
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
}
for(const type of ['pointerdown','pointerup','click','keydown'])addEventListener(type,wake,{capture:true,passive:true})
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else wake()})
const live=()=>on&&ctx&&ctx.state!=='closed'&&!document.hidden

export function sound(name,value,delay=0){
 if(!live()||ctx.state!=='running'&&performance.now()-(last.wake??=performance.now())>1500)return
 const now=performance.now()
 // The same event can arrive twice, for example a tap and the answer from the room.
 if(now-(last[name]??-1e9)<45)return
 last[name]=now
 const out=ctx.createGain();out.gain.value=quiet?.35:1;out.connect(bus)
 SOUNDS[name](ctx,out,ctx.currentTime+.005+delay,value)
 setTimeout(()=>out.disconnect(),delay*1000+4200)
}
// Someone is telling a story: keep everything far in the background.
export const hush=value=>{quiet=value}
// The whole roll is written onto the audio clock at once, so dropped frames never shift a step.
export function rollSounds(n,tile,age,timing){
 stopRoll()
 if(!live())return
 const out=rollBus=ctx.createGain(),zero=ctx.currentTime+.005-age
 out.connect(bus)
 const at=(time,name,value)=>{if(time>=age-.01)SOUNDS[name](ctx,out,Math.max(ctx.currentTime,zero+time),value)}
 at(0,'shake')
 for(const i of [0,1]){at(.835+i*.075,'die');at(1.1+i*.075,'die',1)}
 at(timing.land+.12,'total')
 for(let i=1;i<=n;i++)at(timing.walk+timing.step*i,'step',i)
 at(timing.walk+timing.step*n+.13,tile)
 setTimeout(()=>out.disconnect(),(timing.walk+timing.step*n+4-age)*1000)
}
export function stopRoll(){rollBus?.disconnect();rollBus=null}
export function toggleSound(){
 on=!on
 try{localStorage.setItem(KEY,on?'on':'off')}catch{}
 if(on){wake();sound('total')}
 else{stopRoll();ctx?.suspend()}
 return on
}
