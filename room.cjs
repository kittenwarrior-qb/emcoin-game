// Development relay for a trusted network. No chat history or game state is stored.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {WebSocketServer}=require('ws')
function createServer(){
 const html=fs.readFileSync(path.join(__dirname,'EmCoin.html'),'utf8').replace('<meta charset','<meta name="emcoin-room" content="1"><meta charset')
 const server=http.createServer((req,res)=>{
  if(!['/','/EmCoin.html'].includes(req.url.split('?')[0])){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
  res.end(html)
 })
 const rooms=new Map()
 const ws=new WebSocketServer({server,path:'/room',maxPayload:4096,verifyClient:({req,origin})=>origin==='http://'+req.headers.host||origin==='https://'+req.headers.host})
 ws.on('connection',(client,req)=>{
  const code=new URL(req.url,'http://localhost').searchParams.get('room')
  if(!code||!/^[a-zA-Z0-9_-]{4,32}$/.test(code))return client.close()
  if(!rooms.has(code))rooms.set(code,{peers:new Set(),state:null,owner:null})
  const room=rooms.get(code)
  room.peers.add(client)
  function relay(data){
   for(const p of room.peers)if(p!==client&&p.readyState===1)p.send(JSON.stringify(data))
  }
  client.on('message',raw=>{
   let msg
   try{msg=JSON.parse(raw)}catch{return}
   if(!msg)return
   const now=Date.now()
   if(msg.type==='hello')client.send(JSON.stringify({type:'hello',now,at:msg.at}))
   if(msg.type==='query'&&room.state?.end>now&&room.owner!==client)
    client.send(JSON.stringify({type:'timer',state:room.state}))
   if(msg.type==='chat'&&typeof msg.name==='string'&&typeof msg.text==='string')
    relay({type:'chat',name:msg.name.slice(0,20),text:msg.text.slice(0,240)})
   if(msg.type!=='timer')return
   if(room.owner!==client&&room.owner&&room.state?.end>now)return
   const r=msg.state
   if(r==null){
    if(room.owner!==client)return
    room.owner=room.state=null
   }else{
    if(!Number.isFinite(r.end)||![15,30,45,60,90].includes(r.duration)||r.end<=now||
       !Number.isInteger(r.count)||!Number.isInteger(r.step)||r.step<1||r.step>r.count||r.count>12||typeof r.name!=='string')return
    room.owner=client
    room.state={end:Math.min(now+r.duration*1000,r.end),duration:r.duration,step:r.step,count:r.count,name:r.name.slice(0,20)}
   }
   relay({type:'timer',state:room.state})
  })
  client.on('close',()=>{
   room.peers.delete(client)
   if(room.owner===client)room.owner=null
   if(!room.peers.size)rooms.delete(code)
  })
 })
 return server
}
module.exports=createServer
if(require.main===module){
 const lan=process.argv.includes('--lan')
 createServer().listen(4186,lan?'0.0.0.0':'127.0.0.1',()=>{
  console.log('EmCoin http://127.0.0.1:4186/?room=beach01')
  if(lan)for(const a of Object.values(require('os').networkInterfaces()).flat())
   if(a.family==='IPv4'&&!a.internal)console.log('http://'+a.address+':4186/?room=beach01')
 })
}
