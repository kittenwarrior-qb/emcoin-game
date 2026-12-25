// Chat bubbles that pop above the sender's face. They live outside #ui, so redrawing the row keeps them.
const live=new Map()
export function createBubbles(seatOf){
 function put(id,box){
  const seat=seatOf(id),face=seat?.querySelector('.face')
  box.hidden=!face
  if(!face)return false
  const r=face.getBoundingClientRect(),w=box.offsetWidth,middle=r.left+r.width/2
  let low=8,high=innerWidth-w-8
  // The player whose turn it is stands taller, so a neighbour's bubble leans away from that face.
  const tall=seat.parentElement.querySelector('.active .face')?.getBoundingClientRect()
  if(tall&&!seat.classList.contains('active')){
   if(middle<tall.left)high=Math.min(high,Math.max(tall.left-w-6,middle-w+20))
   else low=Math.max(low,Math.min(tall.right+6,middle-20))
  }
  const left=Math.max(8,Math.min(high,Math.max(low,middle-w/2)))
  box.style.left=left+'px'
  box.style.top=r.top-box.offsetHeight-r.height*.24+'px'
  box.style.setProperty('--tail',Math.max(18,Math.min(w-18,middle-left))+'px')
  return true
 }
 function drop(id){
  const old=live.get(id)
  if(!old)return
  clearTimeout(old.timer);old.box.remove();live.delete(id)
 }
 const place=()=>live.forEach(({box},id)=>put(id,box))
 window.addEventListener('resize',place)
 return {place,say(id,text){
  drop(id)
  const box=document.createElement('div'),words=document.createElement('span')
  box.className='bubble';words.textContent=text;box.append(words);document.body.append(box)
  if(!put(id,box)){box.remove();return false}
  // Long messages stay up longer, long enough for a child to read.
  const stay=Math.min(9500,3200+text.length*65)
  const timer=setTimeout(()=>{box.classList.add('out');live.get(id).timer=setTimeout(()=>drop(id),240)},stay)
  live.set(id,{box,timer})
  return true
 }}
}
