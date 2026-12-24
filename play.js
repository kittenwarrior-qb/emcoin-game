import {connectRoom} from './room.js'
const $=id=>document.getElementById(id)
const phases={situation:'Tình huống',connector:'Kết nối',responses:'Phản hồi',healing:'Chữa giọng',care:'Tự ôm',emotion:'Cảm xúc',story:'Kể chuyện',reflection:'Lắng nghe',deposit:'Góp Coin',gate:'Về đích'}
let timer
export function notify(message){
 $('notice').textContent=message
 clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',2300)
}
export function createClock(onTimeout){
 let key='',end=0,limit=45,duration=45
 let peer=null,local=null,send=null,reading=false,clean=false
 function display(){
  const data=local||peer
  document.body.classList.toggle('watching',!!peer&&!local)
  $('pace').hidden=!data||clean
  $('pace').classList.toggle('onboard',!reading)
  if(!data)return
  $('progress').textContent=(local?'':data.name+' · ')+'Bước '+data.step+' / '+data.count
  $('time').textContent=''
 }
 function update(){
  const data=local||peer
  if(!data)return false
  const left=Math.max(0,Math.ceil((data.end-Date.now())/1000))
  const stamp=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
  if($('time').textContent!==stamp){
   $('time').textContent=stamp
   $('pace').classList.toggle('urgent',left<=8)
   $('timerRing').style.setProperty('--time',100*left/data.duration+'%')
  }
  if(left)return false
  if(!local){peer=null;display();return false}
  end=0;onTimeout();notify('Hết giờ · Đã chuyển bước')
  return true
 }
 setInterval(update,200)
 return {
  update,
  publish(fn){send=fn;if(local)send?.(local)},
  follow(state){
   peer=state?.end>Date.now()?state:null
   display();update()
  },
  get observing(){return !local&&peer?.end>Date.now()},
  reset(){if(local)send?.(null);key='';end=0;local=null},
  set(value){limit=value},
  get limit(){return limit},
  sync(s,isReading,isClean){
   reading=isReading;clean=isClean
   const route=window.EmCoinRules.route(s).filter(k=>phases[k])
   if(s.phase==='gate'&&!route.includes('gate'))route.push('gate')
   const next=s.turn+'/'+s.phase+(s.phase==='care'&&s.carePicked?'/picked':'')
   const timed=route.includes(s.phase)&&!s.finished&&!(s.phase==='care'&&!s.carePicked)
   if(key!==next){
    duration=limit;end=timed?Date.now()+duration*1000:0;key=next
    const wasLocal=!!local
    local=timed?{end,duration,step:route.indexOf(s.phase)+1,count:route.length,name:s.players[s.sender].name}:null
    if(local||wasLocal)send?.(local)
   }
   display()
   $('pace').title=local?route.map(k=>phases[k]).join(' → '):'Đồng hồ chung'
   update()
  }
 }
}
export function installChat(say,clock){
 const list=$('messages'),form=$('composer'),input=$('message'),drawer=$('chat')
 let channel,unread=0,current
 let room=new URLSearchParams(location.search).get('room')
 function connect(){
  channel?.close();channel=null
  $('chatMode').textContent='Ván mẫu · Chỉ trên máy này'
  if(room&&/^[a-zA-Z0-9_-]{4,32}$/.test(room)){
   channel=connectRoom(room,clock,add,label=>$('chatMode').textContent=label)
  }
 }
 $('roomCode').value=room||''
 $('chatRoom').onsubmit=e=>{
  e.preventDefault()
  room=$('roomCode').value.trim();list.replaceChildren();input.value=''
  connect();$('roomOptions').open=false
 }
 function add(name,text){
  const line=document.createElement('p'),tag=document.createElement('b')
  tag.textContent=name
  line.append(tag,document.createTextNode(text));list.append(line)
  if(list.childElementCount>60)list.firstChild.remove()
  list.scrollTop=list.scrollHeight
  if(drawer.hidden)$('unread').textContent=String(++unread)
 }
 function toggle(open){
  drawer.hidden=!open
  if(open){unread=0;$('unread').textContent='';list.scrollTop=list.scrollHeight;input.focus()}
 }
 $('openChat').onclick=()=>toggle(drawer.hidden)
 $('closeChat').onclick=()=>toggle(false)
 form.onsubmit=e=>{
  e.preventDefault()
  const text=input.value.trim(),name=$('speaker').selectedOptions[0].text
  if(current?.muted===Number($('speaker').value))return notify('Bạn đang im lặng trong lượt này')
  if(!text)return
  add(name,text);channel?.postMessage({name,text});input.value='';say(text)
 }
 $('quick').onclick=e=>{if(e.target.tagName==='BUTTON'){input.value=e.target.textContent;form.requestSubmit()}}
 return function resetChat(s){
  current=s
  $('speaker').replaceChildren(...s.players.map(q=>new Option(q.name,q.id)))
  $('speaker').value=String(s.sender);list.replaceChildren();input.value=''
  unread=0;$('unread').textContent=''
  // A shared code is opt-in. No messages or journal data are persisted.
  if(!channel)connect()
 }
}
