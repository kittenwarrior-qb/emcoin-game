// Ties the prototype's table to the server. Runs before the game and hands it window.emcoinClient (see room.js).
import css from './link.css'
import qrcode from 'qrcode-generator'
import {me,seat,recent,table,cleanCode,inviteUrl,TABLES} from './store.js'

const params=new URLSearchParams(location.search),code=cleanCode(params.get('room'))
const here=location.pathname.match(/(\w+)\.html$/)?.[1]
const place=Object.hasOwn(TABLES,here)?here:'GocHocTap'
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n}
document.head.append(el('style',{textContent:css}))
const goHome=()=>{(top.location.origin===location.origin?top:window).location.href='/'}

const GONE={4001:'Phòng đã đủ bạn',4002:'Mã phòng chưa đúng',4003:'Bạn đang chơi ở cửa sổ khác',4004:'Phòng này đã đóng'}
let socket,rev=-1
const send=data=>{if(socket?.readyState===1)socket.send(JSON.stringify(data))}

function connect(receive,chat,status){
 let mine=-1,tries=0,timer,over=false
 function open(){
  clearTimeout(timer)
  const url=new URL('/room',location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:';url.searchParams.set('room',code)
  if(params.get('seats'))url.searchParams.set('seats',params.get('seats'))
  const ws=socket=new WebSocket(url)
  ws.onopen=()=>ws.send(JSON.stringify({type:'join',name:me.name,...seat.read(code)}))
  ws.onmessage=e=>{
   if(ws!==socket)return
   const msg=JSON.parse(e.data)
   if(msg.type==='seat'){mine=msg.id;tries=0;seat.write(code,msg.token);recent.set({code,table:place});table.last=place}
   else if(msg.type==='chat')chat(msg.id,msg.text)
   else if(msg.type==='state'){rev=msg.rev;receive(msg,mine);welcome(msg)}
  }
  ws.onclose=e=>{
   if(ws!==socket)return
   rev=-1;welcome(null)
   if(GONE[e.code]){
    over=true
    if(e.code===4004)recent.set(null)
    if(e.code===4003)seat.close(code)
    return status(GONE[e.code])
   }
   status('Đang nối lại…')
   timer=setTimeout(open,Math.min(8000,500*2**tries++)+Math.random()*400)
  }
 }
 // Waking the phone or finding the network again should not wait for the next try.
 const wake=()=>{if(!over&&!document.hidden&&socket?.readyState===3){tries=0;open()}}
 addEventListener('online',wake);document.addEventListener('visibilitychange',wake)
 open()
 return {move:(action,value)=>send({type:'move',action,value,rev}),say:text=>send({type:'chat',text})}
}

// While the first players gather, the code stays in sight.
let card=null
function welcome(msg){
 const show=msg&&msg.game.phase==='journal-before'&&msg.game.turn===1&&msg.online.length<msg.game.count
 if(!show){card?.remove();card=null;return}
 if(!card){
  card=el('aside',{id:'gather'},el('small',{textContent:'Mã phòng'}),el('b',{textContent:code}),el('span'),el('button',{type:'button',textContent:'Mời bạn',onclick:()=>invite()}))
  document.body.append(card)
 }
 card.querySelector('span').textContent=msg.online.length+' / '+msg.game.count+' bạn đã vào'
}

function picture(text){
 const qr=qrcode(0,'M');qr.addData(text);qr.make()
 const n=qr.getModuleCount();let d=''
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))d+='M'+x+' '+y+'h1v1h-1z'
 const box=el('div',{className:'qr'})
 box.innerHTML='<svg viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" role="img" aria-label="Mã QR vào phòng" shape-rendering="crispEdges"><path d="'+d+'"/></svg>'
 return box
}
function invite(notify=()=>{}){
 const url=inviteUrl(code,place),field=el('input',{readOnly:true,value:url,ariaLabel:'Đường dẫn mời'})
 const copy=el('button',{type:'button',className:'main',textContent:'Sao chép đường dẫn'}),shut=el('button',{type:'button',className:'x',textContent:'×',ariaLabel:'Đóng'})
 const words=el('div',{className:'words'},el('small',{textContent:'Mã phòng'}),el('b',{className:'code',textContent:code}),el('p',{textContent:'Quét mã, hoặc mở trang chủ rồi gõ mã phòng. Thiếu bạn vẫn chơi được: chủ phòng chơi thay ghế trống.'}),field,copy)
 const box=el('dialog',{id:'invite',ariaLabel:'Mời bạn vào phòng'},shut,picture(url),words)
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(url);copy.textContent='Đã sao chép ✓'}
  // Clipboard needs https; on a home network the text is selected for copying by hand.
  catch{field.focus();field.select();copy.textContent=document.execCommand?.('copy')?'Đã sao chép ✓':'Giữ vào đường dẫn để chép'}
  setTimeout(()=>copy.textContent='Sao chép đường dẫn',2200)
 }
 if(navigator.share)words.append(el('button',{type:'button',textContent:'Gửi cho bạn',onclick:()=>navigator.share({title:'EmCoin',text:'Vào chơi EmCoin với mình nhé! Mã phòng '+code,url}).catch(()=>{})}))
 shut.onclick=()=>box.close()
 box.onclick=e=>{e.stopPropagation();if(e.target===box)box.close()}
 // Escape closes this box only, not the game panel behind it.
 box.onkeydown=e=>e.stopPropagation()
 box.onclose=()=>box.remove()
 document.body.append(box);box.showModal();copy.focus()
}

window.emcoinClient={code,connect,invite,leave(){
 if(code){send({type:'leave'});seat.close(code);recent.set(null);socket&&(socket.onclose=null)}
 goHome()
}}

// The prototype carries its cards inside the page. Here they come over the network, so fetch and decode them all before the first draw.
const ahead=[]
addEventListener('load',()=>{
 const waiting=Object.values(window.printCards)
 const next=async()=>{for(let url;url=waiting.shift();){const img=new Image();img.src=url;ahead.push(img);await img.decode().catch(()=>{})}}
 for(let i=0;i<4;i++)next()
})

// The clock can make the banner taller after it was placed; keep its top edge on the screen.
const banner=document.getElementById('coach')
function settle(){
 const least=banner.offsetHeight/2+4
 if(banner.offsetHeight&&banner.offsetTop<least)banner.style.top=least+'px'
}
const watch=new MutationObserver(settle)
watch.observe(banner,{attributes:true,childList:true,subtree:true})
watch.observe(document.body,{attributes:true,attributeFilter:['class']})
new ResizeObserver(settle).observe(banner)
