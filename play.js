import {network,code} from './room.js'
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

  $('pace').hidden=!data||clean
  $('pace').classList.toggle('onboard',!reading)
  if(!data)return
  $('progress').textContent='Bước '+data.step+' / '+data.count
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
  sync(s,isReading,isClean,shared){
   reading=isReading;clean=isClean
   const route=window.EmCoinRules.route(s).filter(k=>phases[k])
   if(s.phase==='gate'&&!route.includes('gate'))route.push('gate')
   const next=s.turn+'/'+s.phase+(s.phase==='care'&&s.carePicked?'/picked':'')
   const timed=window.EmCoinRules.timed(s)
   if(network){
    peer=shared?.end?{end:shared.end,duration:shared.duration,step:route.indexOf(s.phase)+1,count:route.length}:null
    display();update();return
   }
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
export function installChat(say,send){
 const list=$('messages'),form=$('composer'),input=$('message'),drawer=$('chat')
 let unread=0,current,self
 $('roomOptions').hidden=!network
 $('roomCode').value=code
 $('chatRoom').onsubmit=e=>{
  e.preventDefault()
  const url=new URL(location.href)
  url.searchParams.set('room',$('roomCode').value.trim())
  location.href=url.href
 }
 $('speaker').hidden=network
 function add(id,text){
  const line=document.createElement('p'),tag=document.createElement('b')
  tag.textContent=id===self?'Bạn':current.players[id].name
  line.classList.toggle('mine',id===self)
  line.append(tag,document.createTextNode(text));list.append(line)
  if(list.childElementCount>60)list.firstChild.remove()
  list.scrollTop=list.scrollHeight
  if(drawer.hidden)$('unread').textContent=String(++unread)
 }
 function toggle(open){
  drawer.hidden=!open
  if(open){unread=0;$('unread').textContent='';list.scrollTop=list.scrollHeight;if(matchMedia('(pointer:fine)').matches)input.focus()}
 }
 $('openChat').onclick=()=>toggle(drawer.hidden)
 $('closeChat').onclick=()=>toggle(false)
 form.onsubmit=e=>{
  e.preventDefault()
  const text=input.value.trim(),id=self??Number($('speaker').value)
  if(current?.muted===id)return notify('Bạn đang im lặng trong lượt này')
  if(!text)return
  if(network)send(text);else add(id,text)
  input.value='';say(text)
 }
 $('quick').onclick=e=>{if(e.target.tagName==='BUTTON'){input.value=e.target.textContent;form.requestSubmit()}}
 return {add,update(s,me,clear=false){
  current=s;self=me
  $('chatMode').textContent=network?'Phòng '+code+' · '+(s.players[me]?.name||'Đang vào bàn'):'Cùng chơi trên máy này'
  if(!clear)return
  $('speaker').replaceChildren(...s.players.map(q=>new Option(q.name,q.id)))
  $('speaker').value=String(s.sender);list.replaceChildren();input.value=''
  unread=0;$('unread').textContent=''
 }}
}
