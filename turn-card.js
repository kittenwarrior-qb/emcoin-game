const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const clamp=(v,m)=>Math.max(-m,Math.min(m,v))

// Transform only the card being handled. The board renderer can stay asleep.
export function turnCard(slot,type,{rail=false,enter=false}={}){
 const img=slot.querySelector('img')
 const sheet=document.createElement('span'),back=document.createElement('span')
 const path='./print-assets/'+type+'01_back.webp'
 back.style.backgroundImage='url("'+(window.printCards?.[path]||path)+'")'
 slot.classList.add('turnCard')
 sheet.className='sheet3d'
 back.className='sheetBack'
 img.draggable=false
 img.replaceWith(sheet);sheet.append(img,back)
 slot.tabIndex=0
 slot.setAttribute('role','button')
 slot.setAttribute('aria-label','Lật thẻ')
 slot.title=rail?'Chạm để lật':'Chạm để lật · Kéo để xoay'
 let yaw=0,drag=null,moved=false,rect
 function pose(x,y,mode=''){
  sheet.className='sheet3d '+mode
  sheet.style.transform='rotateX('+x+'deg) rotateY('+y+'deg)'
 }
 function settle(angle){
  yaw=angle
  pose(0,yaw)
  slot.setAttribute('aria-pressed',String(Math.abs(yaw%360)===180))
 }
 const entrance=enter&&!reduced.matches&&sheet.animate([
  {transform:'rotateY(-58deg) rotateX(9deg) scale(.78)'},
  {transform:'rotateY(6deg) rotateX(-2deg) scale(1.015)',offset:.72},
  {transform:'none'}
 ],{duration:475,easing:'cubic-bezier(.22,.65,.3,1)'})
 slot.onpointerenter=e=>{if(e.pointerType==='mouse')rect=slot.getBoundingClientRect()}
 slot.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  moved=false
  if(entrance)entrance.cancel()
  if(rail||reduced.matches)return
  rect=slot.getBoundingClientRect()
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:yaw}
  slot.setPointerCapture(e.pointerId)
 }
 slot.onpointermove=e=>{
  if(!e.isPrimary||reduced.matches)return
  if(drag){
   if(drag.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(!moved&&Math.abs(dx)+Math.abs(dy)<6)return
   moved=true
   drag.angle=yaw+dx*210/rect.width
   pose(-clamp(dy*65/rect.height,32),drag.angle,'turning')
  }else if(rect&&e.pointerType==='mouse'&&!e.buttons){
   pose(clamp((.5-(e.clientY-rect.top)/rect.height)*20,10),yaw+clamp(((e.clientX-rect.left)/rect.width-.5)*26,13),'tilting')
  }
 }
 slot.onpointerleave=()=>{if(!drag)pose(0,yaw)}
 slot.onlostpointercapture=slot.onpointercancel=slot.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  settle(moved&&e.type==='pointerup'?Math.round(drag.angle/180)*180:yaw)
  drag=null
 }
 slot.onclick=e=>{
  if(!moved||!e.detail)settle(yaw+(yaw%360?-180:180))
 }
 slot.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)slot.click()}
 }
}
