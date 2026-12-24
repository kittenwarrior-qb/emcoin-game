// Only public timing metadata and explicit chat messages cross the room boundary.
export function connectRoom(code,clock,onChat,onStatus){
 const network=location.protocol!=='file:'&&document.querySelector('meta[name="emcoin-room"]')
 let socket,channel,retry,disposed=false,shared=null,offset=0
 const broadcast=data=>{
  if(socket?.readyState===1)socket.send(JSON.stringify(data))
  else channel?.postMessage(data)
 }
 const send=state=>{
  shared=state
  broadcast({type:'timer',state:state?{...state,end:state.end+offset}:null})
 }
 function receive(data){
  if(!data)return
  if(data.type==='chat'&&typeof data.name==='string'&&typeof data.text==='string'){
   onChat(data.name.slice(0,20),data.text.slice(0,240));return
  }
  if(data.type==='query'&&shared?.end>Date.now())send(shared)
  if(data.type==='timer'){
   const r=data.state
   if(!r)clock.follow(null)
   else if(Number.isFinite(r.end)&&Number.isFinite(r.duration)&&r.duration>0&&r.duration<=90&&
     Number.isInteger(r.step)&&Number.isInteger(r.count)&&typeof r.name==='string'){
    clock.follow({...r,name:r.name.slice(0,20),end:r.end-offset})
   }
  }
 }
 function open(){
  const url=new URL('/room',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  url.searchParams.set('room',code)
  socket=new WebSocket(url)
  socket.onopen=()=>broadcast({type:'hello',at:Date.now()})
  socket.onmessage=e=>{
   if(disposed)return
   const data=JSON.parse(e.data)
   if(data.type==='hello'){
    offset=data.now-(Date.now()+data.at)/2
    onStatus('Phòng '+code+' · Đồng hồ và chat')
    if(shared?.end>Date.now())send(shared)
    broadcast({type:'query'})
   }else receive(data)
  }
  socket.onclose=()=>{
   if(disposed)return
   onStatus('Đang kết nối lại…')
   retry=setTimeout(open,1800)
  }
 }
 if(network)open()
 else if(window.BroadcastChannel){
  channel=new BroadcastChannel('emcoin-demo:'+code)
  channel.onmessage=e=>receive(e.data)
  onStatus('Cùng trình duyệt · '+code)
  broadcast({type:'query'})
 }
 clock.publish(send)
 return {
  postMessage:({name,text})=>broadcast({type:'chat',name,text}),
  close(){
   if(shared)send(null)
   disposed=true;clearTimeout(retry);clock.publish(null)
   channel?.close();socket?.close();clock.follow(null)
  }
 }
}
