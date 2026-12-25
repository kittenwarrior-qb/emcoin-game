// Speech bubble. Vietnamese words are single syllables, so the mouth opens once per word
// while that word appears, and the bubble and the lips can never drift apart.
const css=`#speech{position:absolute;left:0;top:0;z-index:6;box-sizing:border-box;width:max-content;max-width:min(17rem,27vw);padding:.62rem 1rem .68rem;border-radius:1.5rem;
 background:#fffef6;color:#174861;font-size:1.18rem;font-weight:700;line-height:1.32;text-align:center;text-wrap:balance;overflow-wrap:anywhere;pointer-events:none;
 box-shadow:0 .24rem #bfe3dc,0 .6rem 1.2rem #123f5540}
#speech:after{content:'';position:absolute;width:1.15rem;height:1.15rem;background:#fffef6;border-radius:0 0 .32rem 0;transform:translate(-50%,-50%) rotate(45deg);left:var(--tail);top:calc(100% - .1rem);box-shadow:.17rem .17rem #bfe3dc}
#speech[data-side=right]:after{left:.1rem;top:var(--tail);border-radius:0 0 0 .32rem;box-shadow:none}
#speech[data-side=left]:after{left:calc(100% - .1rem);top:var(--tail);border-radius:0 .32rem 0 0;box-shadow:none}
#speech span{opacity:0}#speech span.on{opacity:1}
.reading #speech{font-size:1.02rem;max-width:min(14rem,17.5vw)}
@media(prefers-reduced-motion:no-preference){#speech{animation:speechIn .34s cubic-bezier(.3,1.7,.5,1)}#speech span{transition:opacity .12s}@keyframes speechIn{from{scale:.3;opacity:0}}}`
const RATE=.066,LIMIT=58
// Break at sentence ends where possible, and split long sentences evenly so no word is left alone.
function pages(text){
 const out=[]
 for(const sentence of text.trim().split(/(?<=[.!?…])\s+/)){
  const words=sentence.trim().split(/\s+/).filter(Boolean),length=words.join(' ').length
  if(!words.length)continue
  const last=out.at(-1)
  if(last&&last.join(' ').length+length<LIMIT*.8){last.push(...words);continue}
  const target=length/Math.ceil(length/LIMIT)
  let page=[],size=0
  for(const word of words){
   if(page.length&&size+word.length/2>target){out.push(page);page=[];size=0}
   page.push(word);size+=word.length+1
  }
  out.push(page)
 }
 return out
}
function shape(word){
 const plain=word.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),vowels=plain.match(/[aeiouy]/g)||[]
 if(vowels.includes('a'))return {size:1,round:0}
 if(vowels.includes('o'))return {size:.8,round:1}
 if(vowels.includes('e'))return {size:.62,round:0}
 if(vowels.includes('u'))return {size:.5,round:1}
 return {size:.42,round:0}
}
export function createTalk(parent=document.body){
 const style=document.createElement('style');style.textContent=css;document.head.append(style)
 let box=null,queue=[],words=[],end=0,close=0
 function next(now){
  box?.remove();box=null
  const page=queue.shift()
  if(!page)return
  box=document.createElement('div');box.id='speech';box.style.visibility='hidden'
  let at=now+160
  words=page.map((word,i)=>{
   const span=document.createElement('span');span.textContent=word
   box.append(span,i<page.length-1?' ':'')
   const length=Math.min(620,Math.max(170,word.length*RATE*1000)),start=at
   at+=length+(/[.!?…]$/.test(word)?330:/[,;:]$/.test(word)?190:0)
   return {span,start,length,...shape(word)}
  })
  end=at;close=at+(queue.length?700:1700)
  parent.append(box)
 }
 return {
  say(text){queue=pages(text);next(performance.now())},
  stop(){queue=[];next(0)},
  // Mouth for this moment, or null when nothing is being said.
  lips(){
   const now=performance.now()
   if(box&&now>close)next(now)
   if(!box)return null
   let lips={open:0,round:0,index:-1,done:now>end}
   words.forEach((word,i)=>{
    if(now<word.start)return
    if(!word.span.className)word.span.className='on'
    const u=(now-word.start)/word.length
    lips.index=i;if(u<1)lips={...lips,open:word.size*Math.sin(Math.PI*u)**.7,round:word.round}
   })
   return lips.done?null:lips
  },
  // All in CSS pixels: top of the head, middle of the head and its half width.
  place({x,top,middle,radius,above=false}){
   if(!box)return
   const w=box.offsetWidth,h=box.offsetHeight,W=innerWidth,H=innerHeight,gap=8,clamp=(v,a,b)=>Math.max(a,Math.min(Math.max(a,b),v))
   // Stay on the chosen side while the head bobs around the limit.
   const kept=box.dataset.side,ceiling=H*.105+(!kept?0:kept==='top'?-16:14)
   let side='top',left=clamp(x-w/2,10,(above?W*.193:W-10)-w),y=top-h-gap
   if(y<ceiling){
    if(above)y=Math.max(ceiling,H*.12)
    else{
     side=x+radius+gap*3+w<W-10&&x<W*.62?'right':'left'
     left=clamp(side==='right'?x+radius+gap*3:x-radius-gap*3-w,10,W-w-10)
     y=clamp(middle-h*.6,ceiling,H-h-10)
    }
   }
   box.dataset.side=side
   box.style.setProperty('--tail',(side==='top'?clamp(x-left,26,w-26):clamp(middle-y,22,h-22))+'px')
   box.style.transformOrigin=side==='top'?`${x-left}px 100%`:side==='right'?'0 60%':'100% 60%'
   box.style.translate=`${left.toFixed(1)}px ${y.toFixed(1)}px`;box.style.visibility=''
  }
 }
}
