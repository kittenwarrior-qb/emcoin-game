const params=new URLSearchParams(location.search)
// Set by the emcoin-client page before the game loads: {code, connect, invite, leave}. No code means one shared device.
export const client=window.emcoinClient
export const network=!!client?.code||!!document.querySelector('meta[name="emcoin-room"]')
export const code=client?.code||(network?(/^[a-zA-Z0-9_-]{4,32}$/.test(params.get('room')||'')?params.get('room'):'emcoin'):'')
export function connectRoom(receive,chat,status,notice){
 if(client)return client.connect(receive,chat,status,notice)
 const key='seat:'+code
 let socket,rev=-1,me=-1
 function open(){
  const url=new URL('/room',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  url.searchParams.set('room',code)
  url.searchParams.set('seats',params.get('seats')||'5')
  socket=new WebSocket(url)
  socket.onopen=()=>send({type:'join',token:sessionStorage.getItem(key)})
  socket.onmessage=e=>{
   const msg=JSON.parse(e.data)
   if(msg.type==='seat'){me=msg.id;sessionStorage.setItem(key,msg.token)}
   if(msg.type==='chat')chat(msg.id,msg.text)
   if(msg.type==='state'){rev=msg.rev;receive(msg,me)}
  }
  socket.onclose=e=>{
   rev=-1
   if(e.code===4001||e.code===4002)return status(e.code===4001?'Phòng đã đủ bạn':'Mã phòng chưa đúng')
   status('Đang nối lại…');setTimeout(open,1400)
  }
 }
 function send(data){if(socket.readyState===1)socket.send(JSON.stringify(data))}
 open()
 return {move:(action,value)=>send({type:'move',action,value,rev}),say:text=>send({type:'chat',text})}
}
