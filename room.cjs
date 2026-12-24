const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {randomUUID,randomInt}=require('node:crypto')
const {WebSocketServer}=require('ws')
const R=require('./rules.js')
function createServer({dice=()=>[randomInt(1,7),randomInt(1,7)]}={}){
 const pages=new Map(['EmCoin','GocHocTap','AnhSao'].map(n=>['/'+n+'.html',fs.readFileSync(path.join(__dirname,n+'.html'),'utf8').replace('<meta charset','<meta name="emcoin-room" content="1"><meta charset')]))
 const server=http.createServer((req,res)=>{
  const page=req.url.split('?')[0]
  const html=pages.get(page==='/'?'/GocHocTap.html':page)
  if(!html){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
  res.end(html)
 })
 const rooms=new Map()
 const ws=new WebSocketServer({server,path:'/room',maxPayload:4096,verifyClient:({req,origin})=>origin==='http://'+req.headers.host||origin==='https://'+req.headers.host})
 function makeRoom(code,count){
  const clients=new Map(),tokens=new Map()
  let s,rev=0,end=0,duration=45,limit=45,alarm,expiry,rolling=null,host=0
  function reset(){
   s=R.create(count>6?'full':'short',count)
   s.phase='journal-before'
   s.session=randomUUID()
   s.sender=(host+1)%count
  }
  reset()
  function send(c,data){if(c.readyState===1)c.send(JSON.stringify(data))}
  function snapshot(){
   const {history,events,decks,journals,...game}=s
   return {type:'state',game,rev,now:Date.now(),end,duration,limit,rolling,host,online:[...clients.keys()]}
  }
  function emit(msg){for(const c of clients.values())send(c,msg)}
  function commit(){
   R.invariant(s);rev++;clearTimeout(alarm)
   duration=limit
   end=R.timed(s)?Date.now()+limit*1000:0
   if(end)alarm=setTimeout(()=>{
    if(['emotion','story'].includes(s.phase))pass()
    else R.next(s)
    commit()
   },limit*1000)
   emit(snapshot())
  }
  function pass(){
   if(s.phase==='emotion')s.emotions=[]
   s.story=s.muted===s.sender?'muted':'pass'
   s.phase='story';R.next(s)
  }
  function handle(c,msg){
   const id=c.seat,k=s.phase,a=msg.action,n=msg.value
   if(msg.type==='chat'){
    if(id===s.muted||typeof msg.text!=='string'||!msg.text.trim()||Date.now()-c.lastChat<400)return
    c.lastChat=Date.now();emit({type:'chat',id,text:msg.text.trim().slice(0,240)});return
   }
   if(msg.type!=='move'||rolling||msg.rev!==rev)return
   const acts=i=>i===id||(!clients.has(i)&&id===host)
   const mine=acts(R.owner(s,host))
   if(a==='restart'&&k==='finish'&&id===host){reset();return commit()}
   if(a==='limit'&&id===host&&[15,30,45,60,90].includes(n)){limit=n;emit(snapshot());return}
   if(k==='finish')return
   if(a==='roll'&&k==='roll'&&mine){
    const pair=dice()
    rolling={dice:pair,at:Date.now()};rev++;emit(snapshot())
    alarm=setTimeout(()=>{rolling=null;R.roll(s,pair);commit()},1000*R.rollSeconds(pair[0]+pair[1]))
    return
   }
   if(k==='deposit'&&a==='give'&&Number.isInteger(n)&&acts(n)&&R.donate(s,n)){emit(snapshot());return}
   if(k==='responses'&&a==='respond'&&Number.isInteger(n)&&s.players[n]&&acts(n)&&n!==s.sender&&n!==s.muted&&!s.responded.includes(n)){
    s.responded.push(n);emit(snapshot());return
   }
   if(!mine)return
   if(k==='emotion'&&a==='pick'&&R.MODES[s.mode].emotions.includes(n)){
    s.emotions=s.emotions.includes(n)?s.emotions.filter(v=>v!==n):[...s.emotions,n]
    emit(snapshot());return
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
  return {join(c,token){
   let id=tokens.get(token)
   if(id===undefined||clients.has(id)){
    id=s.players.find(p=>![...tokens.values()].includes(p.id))?.id
    if(id===undefined)return c.close(4001,'full')
    token=randomUUID();tokens.set(token,id)
   }
   clearTimeout(expiry)
   c.seat=id;c.lastChat=0;clients.set(id,c)
   if(!clients.has(host))host=id
   send(c,{type:'seat',id,token});emit(snapshot())
   c.on('message',raw=>{
    let msg;try{msg=JSON.parse(raw)}catch{return}
    if(msg&&clients.get(id)===c)handle(c,msg)
   })
   c.on('close',()=>{
    if(clients.get(id)!==c)return
    clients.delete(id)
    if(id===host&&clients.size)host=clients.keys().next().value
    emit(snapshot())
    if(!clients.size)expiry=setTimeout(()=>{clearTimeout(alarm);rooms.delete(code)},300000).unref()
   })
  },dispose(){clearTimeout(alarm);clearTimeout(expiry)}}
 }
 ws.on('connection',(c,req)=>{
  const params=new URL(req.url,'http://localhost').searchParams,code=params.get('room')
  if(!/^[a-zA-Z0-9_-]{4,32}$/.test(code||''))return c.close(4002,'room')
  const count=Number(params.get('seats'))
  if(!rooms.has(code))rooms.set(code,makeRoom(code,[5,6,7,8,9,10].includes(count)?count:5))
  const timer=setTimeout(()=>c.close(),8000)
  c.once('message',raw=>{
   clearTimeout(timer)
   let hello;try{hello=JSON.parse(raw)}catch{return c.close()}
   if(hello?.type!=='join')return c.close()
   rooms.get(code)?.join(c,hello.token)
  })
 })
 server.on('close',()=>{for(const room of rooms.values())room.dispose()})
 return server
}
module.exports=createServer
if(require.main===module){
 const lan=process.argv.includes('--lan')
 createServer().listen(4186,lan?'0.0.0.0':'127.0.0.1',()=>{
  console.log('http://127.0.0.1:4186/?room=emcoin')
  if(lan)for(const a of Object.values(require('os').networkInterfaces()).flat())
   if(a.family==='IPv4'&&!a.internal)console.log('http://'+a.address+':4186/?room=emcoin')
 })
}
