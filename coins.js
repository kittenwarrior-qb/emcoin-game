// Coins you can follow with your eyes: from the tile into a wallet, and from a wallet into the shared purse.
import {pawnSpot,idleMotion} from './world.js'
import {sound} from './sound.js'
import {giftBurst} from './party.js'
const R=window.EmCoinRules
export function createCoins({state,ui,busy,giver}){
 const purse=document.getElementById('fund'),slots=purse.querySelector('.slots'),label=purse.querySelector('b')
 // Coins still in the air are already counted in the rules. The screen counts them when they arrive.
 let owed={id:-1,n:0},flying=0,batch=0,teach=0,lessons=0
 const seat=id=>ui.querySelector('[data-seat="'+id+'"]')
 const middle=el=>{const r=el?.getBoundingClientRect();return r?.width?{x:r.left+r.width/2,y:r.top+r.height/2}:null}
 const fill=()=>Math.min(1,state().health/state().target)
 const wallet=id=>state().players[id].wallet-(owed.id===id?owed.n:0)
 function badge(id){const el=seat(id)?.querySelector('.portrait i');if(el)el.outerHTML=badgeHtml(id);return seat(id)?.querySelector('.portrait i')}
 const badgeHtml=id=>{const n=wallet(id);return '<i class="'+(n?n>1?'rich':'':'empty')+'">'+n+'</i>'}
 const pop=(el,k=1.45)=>el?.animate([{transform:'scale(1)'},{transform:'scale('+k+','+(2-k*.85)+')'},{transform:'scale(.92,1.1)'},{transform:'scale(1)'}],{duration:420})
 function say(text,at,kind=''){
  if(!at)return
  const el=document.createElement('span');el.className='coinSay '+kind;el.textContent=text
  el.style.left=at.x+'px';el.style.top=at.y+'px';document.body.append(el)
  const move=el.animate([{transform:'translateY(30%) scale(.5)',opacity:0},{transform:'translateY(-40%) scale(1.15)',opacity:1,offset:.25},{transform:'translateY(-60%)',opacity:1,offset:.75},{transform:'translateY(-110%)',opacity:0}],{duration:1250,easing:'ease-out'})
  move.onfinish=move.oncancel=()=>el.remove()
 }
 function toss(a,b,land,{ghost=0,duration=680}={}){
  if(!a||!b)return land()
  const coin=document.createElement('span');coin.className='coin giftCoin'+(ghost?' ghost':'');coin.textContent='♥'
  coin.style.left=a.x+'px';coin.style.top=a.y+'px';document.body.append(coin)
  const dx=b.x-a.x,dy=b.y-a.y,rise=Math.max(36,Math.hypot(dx,dy)*.22),seen=ghost||1
  const frames=Array.from({length:13},(_,i)=>{const u=i/12;return {transform:`translate(${dx*u}px,${dy*u-4*rise*u*(1-u)}px) rotateY(${360*u}deg) scale(${.7+1.6*u*(1-u)})`,opacity:ghost?seen*Math.min(1,u*6,(1-u)*5):1}})
  const fly=coin.animate(frames,{duration,easing:'cubic-bezier(.35,.1,.45,1)'})
  fly.onfinish=fly.oncancel=()=>{coin.remove();land()}
 }
 function draw(arrived=false){
  const s=state(),open=['deposit','gate'].includes(s.phase)&&!busy(),was=!purse.hidden
  purse.hidden=!open
  document.body.classList.toggle('giving',open)
  if(!open){clearTimeout(teach);teach=0;lessons=0;return}
  if(slots.childElementCount!==s.target){slots.replaceChildren(...Array.from({length:s.target},()=>{const i=document.createElement('i');i.textContent='♥';return i}));purse.style.setProperty('--cols',s.count)}
  const n=s.health-flying,ready=R.readyToWin(s)&&!flying
  ;[...slots.children].forEach((el,i)=>el.className=i<n?'in':i===n?'next':'')
  label.textContent=n+' / '+s.target
  purse.classList.toggle('full',n>=s.target);purse.classList.toggle('ready',ready)
  const mine=giver(true)
  purse.dataset.a=mine===null?'purse':'give:'+mine
  purse.setAttribute('aria-label','Quỹ chung có '+s.health+' trên '+s.target+' xu'+(mine===null?'':'. Chạm để góp 1 xu'))
  if(!was&&idleMotion())purse.animate([{transform:'translate(-50%,-30%) scale(.6)',opacity:0},{transform:'translate(-50%,-52%) scale(1.05)',opacity:1,offset:.65},{transform:'translate(-50%,-50%)'}],{duration:380,easing:'ease-out'})
  if(arrived)pop(slots.children[Math.min(n,s.target)-1],1.7)
  if(!teach)teach=setTimeout(lesson,900)
 }
 // A pale coin shows the way from a wallet to the purse, a few times, then leaves it to the players.
 function lesson(){
  teach=0
  const id=giver()
  if(id===null||purse.hidden||!idleMotion()||document.hidden||flying||lessons>=6)return
  lessons++
  const from=middle(seat(id)?.querySelector('.portrait i')),to=middle(slots.querySelector('.next')||purse)
  ;[.85,.45,.22].forEach((ghost,i)=>setTimeout(()=>{if(!purse.hidden&&!flying)toss(from,to,()=>{},{ghost,duration:1150})},i*85))
  pop(seat(id)?.querySelector('small'),1.12)
  teach=setTimeout(lesson,2600)
 }
 return {
  badge:badgeHtml,draw,
  clear(){batch++;owed={id:-1,n:0};flying=0;lessons=0},
  // The pawn has just stopped: bring over what the tile gives, or show what it takes.
  landed(){
   const s=state(),id=s.sender,n=R.COINS[s.tile]||0,mine=batch
   if(!idleMotion()||busy())return
   if(s.tile==='rest'&&s.restPaid)return void setTimeout(()=>{if(mine===batch)this.gift(id)},450)
   if(s.tile==='storm'&&s.lastLoss){const heart=ui.querySelector('.health .heart');say('−1',middle(heart),'loss');pop(heart,1.3);return}
   if(!n)return
   owed={id,n};badge(id)
   for(let i=0;i<n;i++)setTimeout(()=>{
    if(mine!==batch)return
    toss(pawnSpot(),middle(seat(id)?.querySelector('.portrait')),()=>{
     if(mine!==batch)return
     owed.n--;pop(badge(id),1.7)
     const at=middle(seat(id)?.querySelector('.portrait'))
     sound('coin',i*.4);if(!at)return
     say('+'+(i+1),{x:at.x,y:at.y-34},'gain');giftBurst(at.x,at.y,.1)
    },{duration:760})
   },500+i*260)
  },
  // One coin leaves a wallet for the shared purse.
  gift(id){
   if(!idleMotion()||busy())return
   const mine=batch,open=!purse.hidden
   flying++;if(open)draw()
   const to=middle(open?slots.children[Math.min(state().target,state().health)-1]||purse:ui.querySelector('.health .heart'))
   toss(middle(seat(id)?.querySelector('.portrait')),to,()=>{
    if(mine!==batch)return
    flying--;sound('coin',fill())
    if(open)draw(true);else pop(ui.querySelector('.health .heart'),1.38)
    if(to)giftBurst(to.x,to.y,fill())
   })
  }
 }
}
