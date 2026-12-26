// One table: seats, turns and the shared clock. Knows nothing about HTTP or files, so it can be tested on its own.
// The messages are the ones the prototype's room.cjs speaks; names, returning players and saving are new.
const {randomUUID,randomInt,createHash}=require('node:crypto')
const R=require('../rules.js')
const LIMITS=[15,30,45,60,90],COUNTS=[5,6,7,8,9,10]
const RECLAIM=5*60e3
const hash=token=>createHash('sha256').update(token).digest('hex')
// Names are drawn as HTML by the game, so only letters, digits and a few plain marks get through.
const cleanName=v=>typeof v==='string'?[...v.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ._-]/gu,'').replace(/\s+/g,' ').trim()].slice(0,12).join('').trim():''
const rollDice=()=>[randomInt(1,7),randomInt(1,7)]

function createRoom({code,count=5,saved=null,dice=rollDice,onChange=()=>{},onError=console.error}){
 const clients=new Map()
 let s,rev=0,end=0,duration=45,limit=45,alarm,rolling=null,host=0,paused=0,seats,touched=Date.now(),closed=false

 const label=()=>s.players.forEach((p,i)=>{p.name=seats[i].name||p.name})
 function reset(){
  s=R.create(count>6?'full':'short',count)
  s.phase='journal-before';s.session=randomUUID();s.sender=(host+1)%count
  label()
 }
 const send=(c,data)=>{if(c.readyState===1)c.send(JSON.stringify(data))}
 const emit=data=>{const text=JSON.stringify(data);for(const c of clients.values())if(c.readyState===1)c.send(text)}
 function snapshot(){
  const {history,events,decks,journals,...game}=s
  return {type:'state',game,rev,now:Date.now(),end,duration,limit,rolling,host,online:[...clients.keys()]}
 }
 const share=()=>{emit(snapshot());touched=Date.now();onChange()}
 const guard=fn=>()=>{try{fn()}catch(e){onError(e)}}

 function pass(){
  if(s.phase==='emotion')s.emotions=[]
  s.story=s.muted===s.sender?'muted':'pass'
  s.phase='story';R.next(s)
 }
 function arm(ms){
  clearTimeout(alarm);end=0;paused=0
  if(!R.timed(s))return
  // Nobody is here: hold the clock until somebody comes back.
  if(!clients.size){paused=ms;return}
  end=Date.now()+ms
  alarm=setTimeout(guard(()=>{
   if(['emotion','story'].includes(s.phase))pass()
   else R.next(s)
   commit()
  }),ms)
 }
 function commit(){
  R.invariant(s);rev++
  duration=limit;arm(limit*1000);share()
 }
 function land(){const pair=rolling.dice;rolling=null;R.roll(s,pair);commit()}

 function handle(c,msg){
  const id=c.seat,k=s.phase,a=msg.action,n=msg.value
  if(msg.type==='leave')return leave(c)
  if(msg.type==='chat'){
   if(id===s.muted||typeof msg.text!=='string'||!msg.text.trim()||Date.now()-c.lastChat<400)return
   c.lastChat=Date.now();return emit({type:'chat',id,text:msg.text.trim().slice(0,240)})
  }
  if(msg.type!=='move'||rolling||msg.rev!==rev)return
  // The host plays for the seats nobody is sitting on.
  const acts=i=>i===id||(!clients.has(i)&&id===host)
  const mine=acts(R.owner(s,host))
  if(a==='restart'&&k==='finish'&&id===host){reset();return commit()}
  if(a==='limit'&&id===host&&LIMITS.includes(n)){limit=n;return share()}
  if(k==='finish')return
  if(a==='roll'&&k==='roll'&&mine){
   const pair=dice()
   rolling={dice:pair,at:Date.now()};rev++;share()
   alarm=setTimeout(guard(land),1000*R.rollSeconds(pair[0]+pair[1]));return
  }
  if(k==='deposit'&&a==='give'){if(Number.isInteger(n)&&acts(n)&&R.donate(s,n))share();return}
  if(k==='responses'&&a==='respond'){
   if(!Number.isInteger(n)||!s.players[n]||!acts(n)||n===s.sender||n===s.muted||s.responded.includes(n))return
   s.responded.push(n);return share()
  }
  if(!mine)return
  if(k==='emotion'&&a==='pick'&&R.MODES[s.mode].emotions.includes(n)){
   s.emotions=s.emotions.includes(n)?s.emotions.filter(v=>v!==n):[...s.emotions,n]
   return share()
  }
  if(a==='pass'&&['emotion','story'].includes(k)){pass();return commit()}
  if(k==='care'&&!s.carePicked&&a==='recipient'&&(n==='group'||Number.isInteger(n)&&s.players[n])){
   s.careTarget=n;s.carePicked=true;return commit()
  }
  if(k==='silence'){if(a!=='silence'||!Number.isInteger(n)||!R.silence(s,n))return}
  else if(k==='healing'&&a==='healing'){if(!Number.isInteger(n)||!R.heal(s,n))return}
  else if(a!=='next'||k==='roll'||k==='emotion'&&!s.emotions.length||k==='care'&&!s.carePicked)return
  R.next(s);commit()
 }

 // A seat nobody ever took, then one given up, then one whose player has been gone for a while.
 function freeSeat(){
  const open=seats.map((_,i)=>i).filter(i=>!clients.has(i)),now=Date.now()
  return open.find(i=>!seats[i].key)??open.find(i=>seats[i].left)??open.find(i=>now-seats[i].seen>RECLAIM)
 }
 function uniqueName(name,id){
  const taken=v=>s.players.some(p=>p.id!==id&&seats[p.id].key&&p.name===v)
  if(!taken(name))return name
  for(let i=2;;i++){const v=[...name].slice(0,10).join('')+' '+i;if(!taken(v))return v}
 }
 // Is the old connection really there? Phones often vanish without saying goodbye.
 function alive(c){
  return new Promise(done=>{
   const timer=setTimeout(()=>done(false),1500)
   c.once('pong',()=>{clearTimeout(timer);done(true)})
   try{c.ping()}catch{clearTimeout(timer);done(false)}
  })
 }
 // `weak` marks a token remembered by the browser, not by this tab: it may take back an empty seat but never push somebody off.
 async function join(c,{token,weak,name}={}){
  const key=typeof token==='string'&&token.length<80?hash(token):null
  let id=key?seats.findIndex(q=>q.key===key):-1
  if(id>=0&&weak&&clients.has(id)&&await alive(clients.get(id)))id=-1
  // The seat may have changed hands while we waited.
  if(id>=0&&seats[id].key!==key)id=-1
  if(closed||c.readyState!==1)return
  if(id>=0&&clients.has(id)){const old=clients.get(id);clients.delete(id);old.close(4003,'replaced')}
  if(id<0){
   id=freeSeat()
   if(id===undefined)return c.close(4001,'full')
   token=randomUUID();seats[id]={key:hash(token),name:''};s.players[id].name=R.NAMES[id]
  }
  const wanted=cleanName(name)
  if(wanted)seats[id].name=s.players[id].name=uniqueName(wanted,id)
  Object.assign(seats[id],{left:false,seen:Date.now()})
  c.seat=id;c.lastChat=0;clients.set(id,c)
  if(!clients.has(host))host=id
  if(paused)arm(paused)
  c.on('message',raw=>{
   let msg;try{msg=JSON.parse(raw)}catch{return}
   if(msg&&typeof msg==='object'&&clients.get(id)===c)try{handle(c,msg)}catch(e){onError(e)}
  })
  c.on('close',()=>drop(c))
  send(c,{type:'seat',id,token});share()
 }
 function drop(c){
  const id=c.seat
  if(closed||clients.get(id)!==c)return
  clients.delete(id);seats[id].seen=Date.now()
  if(id===host&&clients.size)host=clients.keys().next().value
  if(!clients.size&&end)arm(Math.max(1000,end-Date.now()))
  share()
 }
 function leave(c){seats[c.seat].left=true;drop(c);c.close(1000,'left')}

 if(saved){
  ({s,rev,limit,host,seats,count,touched}=saved)
  duration=limit
  if(saved.rolling){R.roll(s,saved.rolling.dice);R.invariant(s);rev++}
  if(R.timed(s))paused=saved.paused||limit*1000
 }else{
  seats=Array.from({length:count},()=>({key:null,name:''}));reset()
 }
 return {
  code,join,
  get online(){return clients.size},
  get touched(){return clients.size?Date.now():touched},
  info:()=>({code,count,online:clients.size,open:freeSeat()!==undefined,started:s.phase!=='journal-before'||s.turn>1,names:s.players.filter(p=>clients.has(p.id)).map(p=>p.name)}),
  save:()=>({v:1,code,count,s,rev,limit,host,seats,rolling,touched,paused:paused||(end?Math.max(1000,end-Date.now()):0)}),
  dispose(){closed=true;clearTimeout(alarm);for(const c of clients.values())c.close(1012,'restart');clients.clear()}
 }
}
module.exports={createRoom,cleanName,COUNTS}
