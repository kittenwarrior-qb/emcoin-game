import {me,table,recent,cleanCode,roomUrl,TABLES} from './store.js'
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)]
const params=new URLSearchParams(location.search)
const tabs=all('[role=tab]'),tables=all('[name=table]')
const chosen=()=>tables.find(t=>t.checked).value
const problem=text=>{$('problem').textContent=text||''}

function setTable(name){
 for(const t of tables)t.checked=t.value===name
 document.body.dataset.table=name
}
for(const t of tables)t.onchange=()=>setTable(t.value)
setTable(Object.hasOwn(TABLES,params.get('ban'))?params.get('ban'):table.last)

function openTab(id){
 for(const t of tabs){
  const on=t.getAttribute('aria-controls')===id
  t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;$(t.getAttribute('aria-controls')).hidden=!on
 }
 document.querySelector('.name').hidden=id==='solo'
 problem()
}
tabs.forEach((t,i)=>{
 t.onclick=()=>openTab(t.getAttribute('aria-controls'))
 t.onkeydown=e=>{
  const step={ArrowRight:1,ArrowLeft:-1}[e.key]
  if(step){const to=tabs[(i+step+tabs.length)%tabs.length];to.focus();to.click()}
 }
})
const mode=()=>{$('mode').textContent=+document.querySelector('[name=seats]:checked').value>6?'Đầy đủ · 13 tuổi trở lên · khoảng 60 phút':'Ngắn gọn · 10–13 tuổi · 20–30 phút'}
for(const s of all('[name=seats]'))s.onchange=mode
mode()

$('name').value=me.name
$('name').onchange=()=>{me.name=$('name').value.trim()}
const go=code=>{me.name=$('name').value.trim();table.last=chosen();location.href=roomUrl(code,chosen())}

async function ask(path,options){
 const r=await fetch(path,options)
 if(r.ok)return r.json()
 throw Error({404:'Không thấy phòng này. Xem lại mã nhé.',429:'Bạn bấm hơi nhanh. Chờ một chút rồi thử lại nhé.',503:'Đang có quá nhiều phòng. Thử lại sau ít phút nhé.'}[r.status]||'Có lỗi ở máy chủ. Thử lại nhé.')
}
// Buttons rest while the server answers, so a double tap opens one room.
const busy=(form,work)=>form.onsubmit=async e=>{
 e.preventDefault();problem()
 const button=form.querySelector('.go');button.disabled=true
 try{await work()}
 catch(e){problem(e instanceof TypeError?'Chưa nối được với máy chủ. Kiểm tra mạng nhé.':e.message)}
 button.disabled=false
}
busy($('new'),async()=>go((await ask('/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({seats:+document.querySelector('[name=seats]:checked').value})})).code))
busy($('join'),async()=>go((await ask('/api/rooms/'+cleanCode($('code').value))).code))
$('solo').onsubmit=e=>{e.preventDefault();table.last=chosen();location.href='/'+chosen()+'.html'}

let look
$('code').oninput=()=>{
 clearTimeout(look);$('found').textContent='';problem()
 const code=cleanCode($('code').value)
 if(code.length<5)return
 look=setTimeout(async()=>{
  try{
   const room=await ask('/api/rooms/'+code)
   if(cleanCode($('code').value)===code)$('found').textContent=room.names.length?'Đang có '+room.names.join(', ')+' · '+room.online+' / '+room.count+' bạn':'Phòng đang trống · '+room.count+' ghế'
  }catch{}
 },300)
}

const invited=cleanCode(params.get('room'))
if(invited){openTab('join');$('code').value=invited;$('code').oninput();if(!me.name)$('name').focus()}
else{
 const last=recent.get()
 if(last)ask('/api/rooms/'+last.code).then(room=>{
  const b=$('resume'),strong=document.createElement('b')
  strong.textContent='Vào lại phòng '+room.code
  b.replaceChildren(strong,TABLES[last.table]+' · '+room.online+' / '+room.count+' bạn đang chơi')
  b.onclick=()=>{location.href=roomUrl(last.code,last.table)};b.hidden=false
 }).catch(()=>{})
}
// The browser's Back button may show this page exactly as it was left.
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
