// The guide: one flat panel. Pick a tile and see at once what to do there.
// Pictures are photographs of the real board (guide-shots.cjs). It has its own layer, so redrawing the table never closes it.
const R=window.EmCoinRules,reduced=matchMedia('(prefers-reduced-motion:reduce)')
const photo=id=>window.guideShots?.[id]||''
const card=id=>window.printCards?.['./print-assets/'+id+'.webp']||'./print-assets/'+id+'.webp'
const FOUR='Làm đủ <button data-g="story">4 bước kể chuyện</button>.'
const GIVE='Mỗi bạn góp 1 xu vào quỹ chung, hoặc bỏ qua.'
// What to do on each tile. Keep in step with route() and resolve() in rules.js.
export const TILES={
 start:{icon:'➜',story:true,steps:['Bạn nhận 1 xu vào ví.',FOUR,GIVE],tip:'Phải dừng đúng ô này mới có xu, đi ngang qua thì không.'},
 normal:{icon:'✦',story:true,steps:['Bạn nhận 1 xu vào ví.',FOUR,GIVE,'Cả nhóm đổi <button data-g="roles">vai trò</button> cho nhau.'],tip:'Xem vai trò mới của mình trước khi sang lượt sau nhé.'},
 storm:{icon:'ϟ',story:true,steps:['Quỹ chung mất 1 xu. Quỹ trống thì không mất gì.','Người Im Lặng chọn một bạn không nói lượt này.',FOUR,GIVE],tip:'Bạn được chọn vẫn chơi cùng, chỉ là lắng nghe thay vì nói.'},
 lucky:{icon:'★',story:false,steps:['Bạn nhận <b>2 xu</b> vào ví.','Người Chữa Lành có thể giúp một bạn đang im lặng được nói lại.',GIVE],tip:'Nhóm 5 người không có Người Chữa Lành, nên bỏ qua bước 2.'},
 hug:{icon:'♥',story:false,steps:['Bạn nhận 1 xu vào ví.','Người Dẫn Lối chọn một bạn, hoặc cả nhóm.','Rút thẻ Bí kíp tự ôm và làm theo thẻ.',GIVE],tip:'Thẻ này chỉ cách tự ôm mình, không ai phải ôm nếu không thích.'},
 rest:{icon:'☕︎',story:false,steps:['1 xu trong ví bạn tự vào quỹ chung. Ví trống thì thôi.','Bạn được nghỉ, không phải kể chuyện.','Các bạn khác có thể góp thêm 1 xu.'],tip:'Ở ô này, xu của bạn được góp luôn nên không cần bấm.'},
 random:{icon:'☾',story:true,steps:['Bạn nhận 1 xu vào ví.','Quản Trò làm thay vai trò của bạn trong 3 lượt, tính cả lượt này.','Bạn vẫn kể chuyện như thường: '+FOUR.toLowerCase(),GIVE],tip:'Sau 3 lượt, bạn lại giữ vai trò của mình.'},
 finish:{icon:'⚑',story:true,steps:['Bạn nhận 1 xu vào ví.','Kiểm tra: quỹ đủ xu và mọi ví đều trống chưa?','Đủ rồi: cả nhóm <button data-g="win">chiến thắng</button>!','Chưa đủ: '+FOUR.toLowerCase()+' Sau đó góp xu và đi tiếp.'],tip:'Không cần dừng đúng ô này mới chiến thắng.'}
}
const list=steps=>'<ol>'+steps.map(t=>'<li><span>'+t+'</span></li>').join('')+'</ol>'
const tip=t=>'<p class="gTip"><b>Mẹo:</b> '+t+'</p>'
const pop=(id,alt)=>'<img src="'+photo(id)+'" alt="'+alt+'">'
const TABS=[['tiles','Các ô'],['turn','Lượt chơi'],['story','Kể chuyện'],['roles','Vai trò'],['win','Cách chiến thắng']]
const ROLES=[['Quản Trò','♛','#f6cc76','Dẫn cả nhóm, làm thay khi thiếu người.'],['Người Kết Nối','∞','#b7e3f3','Nhắc lại điều vừa nghe.'],['Người Gợi Mở','?','#f8df78','Đọc thẻ Phản tư.'],['Người Dẫn Lối','➤','#f4bfd6','Chọn ai nhận cái ôm ở ô Ôm Ấp.'],['Người Im Lặng','…','#c6b4dc','Chọn bạn không nói ở ô Bão.'],['Người Chữa Lành','✚','#b0d77c','Giúp một bạn được nói lại ở ô May Mắn. Có khi nhóm từ 6 bạn.']]
function topic(id,s){
 if(TILES[id]){
  const t=TILES[id],at=R.TILES.flatMap((x,i)=>x===id?[i]:[])
  return {color:R.TILE[id].color,title:R.TILE[id].name,note:t.story?'Có kể chuyện':'Không phải kể',art:pop(id,'Đồng xu dừng ở '+R.TILE[id].name),where:'Ô số '+at.join(', '),text:list(t.steps)+tip(t.tip)}
 }
 return {
  turn:()=>({color:'#f6cc76',title:'Một lượt chơi',art:pop('roll','Hai viên xúc xắc đang bay'),
   text:list(['Chạm xúc xắc để tung, rồi <b>cộng hai mặt</b> lại.','Đồng xu đi đúng số ô đó.','Làm theo <button data-g="tiles">ô vừa dừng</button>.','Góp xu, rồi sang lượt bạn kế tiếp.'])+tip('Ra 4 và 3 thì đi 7 ô.')}),
  story:()=>({color:'#f4bfd6',title:'Kể chuyện theo 4 bước',art:'<div class="gCards">'+['sit01_front','emo01_front','ref01_front'].map(c=>'<img src="'+card(c)+'" alt="">').join('')+'</div>',
   text:list(['<b>Tình huống:</b> rút một thẻ và đọc lên.','<b>Cảm xúc:</b> chọn những thẻ đúng với cảm xúc của bạn.','<b>Kể chuyện:</b> kể một chuyện của bạn, hoặc bỏ qua.','<b>Lắng nghe:</b> Người Kết Nối nhắc lại, Người Gợi Mở đọc thẻ Phản tư, cả nhóm động viên.'])}),
  roles:()=>({color:'#c6b4dc',title:'Vai trò trong nhóm',text:'<div class="gRoles">'+ROLES.map(([name,icon,color,does])=>'<div style="--c:'+color+'"><i>'+icon+'</i><span><b>'+name+'</b>'+does+'</span></div>').join('')+'</div>'+tip('Chạm vào mặt các bạn dưới bàn để xem vai trò của từng bạn.')}),
  win:()=>({color:'#a5ddd3',title:'Cả nhóm cùng chiến thắng khi',art:pop('board','Bàn chơi 30 ô'),
   text:list(['Quỹ chung có đủ <b>'+s.target+' xu</b> (3 xu cho mỗi bạn).','Ví của tất cả các bạn đều <b>trống</b>.'])+'<p>Cuối mỗi lượt, mỗi bạn góp tối đa 1 xu: chạm nút <b>Góp</b> dưới mặt mình để bỏ xu vào ví chung.</p>'+tip('Mỗi bạn bắt đầu với 1 xu. Dừng ở ô nào cũng được 1 xu, May Mắn được 2. Chỉ Bão và Nghỉ Chân là không.')})
 }[id]()
}
const css=`#guidebook{position:fixed;inset:0;z-index:20;display:grid;place-items:center;background:#12384ecc;color:#33394f;touch-action:manipulation;user-select:none;font:700 clamp(14px,min(2.9vh,1.95vw),22px)/1.35 Q,Arial;--g:clamp(8px,2vh,18px)}
#guidebook[hidden]{display:none}
.gPanel{display:flex;flex-direction:column;gap:var(--g);width:min(95vw,1040px);height:min(93vh,680px);padding:var(--g);border-radius:28px;background:#fffdf8;box-shadow:0 18px 50px #0006}
.gPanel button{font:inherit;color:inherit;border:0;cursor:pointer}
.gTop{display:flex;gap:6px;align-items:center}
.gTop button,.gKinds button{box-shadow:none;transform:none}
.gTop button{min-height:44px;padding:0 1em;border-radius:22px;background:none;color:#4c5a6b;white-space:nowrap}
.gTop button[aria-pressed=true]{background:#17687c;color:white}
.gTop #gClose{margin-left:auto;width:44px;padding:0;background:#eef2f3;color:#17546a}
.gKinds{display:grid;grid-template-columns:repeat(8,1fr);gap:clamp(4px,.7vw,8px)}
.gKinds button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.15em;min-width:0;min-height:48px;padding:.45em .1em;border-radius:16px;background:color-mix(in srgb,var(--c) 45%,white);font-size:max(.76em,11.5px);line-height:1.15;color:#3a3357;white-space:nowrap}
.gKinds i{font-style:normal;font-size:1.7em;line-height:1}
.gKinds button[aria-pressed=true]{background:var(--c);box-shadow:inset 0 0 0 3px #3a3357}
.gKinds button.here:after{content:"";position:absolute;top:6px;right:8px;width:11px;height:11px;border-radius:50%;background:#ff7a2f;border:2px solid white}
.gKinds[hidden]{display:none}
.gBody{flex:1;min-height:0;display:grid;grid-template-columns:46% 1fr;gap:calc(var(--g)*1.3)}
.gBody.plain{grid-template-columns:1fr}
.gArt{position:relative;align-self:center;width:100%;aspect-ratio:1.3;max-height:100%;min-height:0;overflow:hidden;border-radius:20px;background:color-mix(in srgb,var(--c) 45%,white)}
.gArt>img{position:absolute;inset:0;width:100%;height:100%;max-height:none;object-fit:cover;border-radius:0}
.gArt>span{position:absolute;left:10px;bottom:10px;padding:.25em .8em;border-radius:2em;background:#fffffff2;font-size:.88em}
.gCards img{position:absolute;height:62%;left:50%;top:18%;border-radius:12px;box-shadow:0 5px 14px #4b2d1050;transform-origin:50% 130%}
.gCards img:nth-child(1){transform:translateX(-50%) rotate(-19deg)}.gCards img:nth-child(2){transform:translateX(-50%)}.gCards img:nth-child(3){transform:translateX(-50%) rotate(19deg)}
.gText{min-width:0;min-height:0;overflow:auto;display:flex;flex-direction:column;justify-content:safe center;gap:var(--g)}
.gText h2{display:flex;flex-wrap:wrap;align-items:center;gap:.1em .5em;margin:0;font-size:1.65em;line-height:1.15;color:#2c2450}
.gText small{padding:.3em .9em;border-radius:2em;background:var(--c);font-size:.5em;line-height:1.3}
.gText p{max-width:none;margin:0;font-size:1em;line-height:inherit}
.gText b{color:#2c2450}
.gText ol{list-style:none;counter-reset:n;margin:0;padding:0;display:grid;gap:calc(var(--g)*.75)}
.gText li{counter-increment:n;display:grid;grid-template-columns:auto 1fr;gap:.7em;align-items:start}
.gText li:before{content:counter(n);display:grid;place-items:center;width:1.7em;height:1.7em;margin-top:-.17em;border-radius:50%;background:var(--c);color:#2c2450;line-height:1}
.gText li button{padding:0;background:none;box-shadow:none;color:#0f6f86;text-decoration:underline;text-underline-offset:.18em}
.gText .gTip{color:#666378;font-size:.92em}
.gRoles{display:grid;grid-template-columns:1fr 1fr;gap:var(--g)}
.gRoles div{display:flex;align-items:center;gap:.8em;padding:.6em .8em;border-radius:18px;background:color-mix(in srgb,var(--c) 35%,white)}
.gRoles i{flex:none;display:grid;place-items:center;width:2.1em;height:2.1em;border-radius:50%;background:var(--c);font-style:normal;font-size:1.2em}
.gRoles b{display:block;font-size:1.08em}
#guidebook button:focus-visible{outline:3px solid #ff9d2e;outline-offset:2px}
@media(max-height:480px){.gArt{height:100%;aspect-ratio:auto}.gPanel{border-radius:20px}.gKinds button{min-height:46px;padding:.2em .1em}.gKinds i{font-size:1.4em}.gBody{grid-template-columns:38% 1fr}.gText h2{font-size:1.35em}.gText small{font-size:.62em}.gText{line-height:1.25}.gText ol{gap:5px}.gText,.gRoles{gap:7px}.gRoles div{padding:.3em .7em}.gRoles i{font-size:1em}}
@media(max-aspect-ratio:1/1){.gArt{height:100%;aspect-ratio:auto}.gTop{flex-wrap:wrap}.gKinds{grid-template-columns:repeat(4,1fr)}.gBody:not(.plain){grid-template:36% 1fr/1fr}}`
export function createGuidebook({state,onOpen,onClose}){
 const style=document.createElement('style');style.textContent=css;document.head.append(style)
 const root=document.createElement('div')
 root.id='guidebook';root.hidden=true
 root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Hướng dẫn chơi')
 root.innerHTML='<div class="gPanel"><nav class="gTop">'+TABS.map(([id,name])=>'<button data-g="'+id+'">'+name+'</button>').join('')+'<button id="gClose" aria-label="Đóng hướng dẫn">✕</button></nav><nav class="gKinds" aria-label="8 loại ô">'+Object.keys(TILES).map(k=>'<button data-g="'+k+'" style="--c:'+R.TILE[k].color+'"><i aria-hidden="true">'+TILES[k].icon+'</i>'+R.TILE[k].name+'</button>').join('')+'</nav><div class="gBody"></div></div>'
 document.body.append(root)
 const q=x=>root.querySelector(x),body=q('.gBody')
 let came=null
 const here=()=>R.TILES[state().position]||'start'
 function show(id){
  if(id==='tiles')id=here()
  const t=topic(id,state()),tile=!!TILES[id]
  q('.gKinds').hidden=!tile
  root.querySelectorAll('nav [data-g]').forEach(b=>{
   b.setAttribute('aria-pressed',b.dataset.g===id||tile&&b.dataset.g==='tiles')
   b.classList.toggle('here',b.dataset.g===here())
  })
  body.className='gBody'+(t.art?'':' plain');body.style.setProperty('--c',t.color)
  body.innerHTML=(t.art?'<div class="gArt">'+t.art+(t.where?'<span>'+t.where+'</span>':'')+'</div>':'')+'<div class="gText"><h2>'+t.title+(t.note?'<small>'+t.note+'</small>':'')+'</h2>'+t.text+'</div>'
  if(!reduced.matches)body.animate([{opacity:.25},{opacity:1}],140)
 }
 function open(id='tiles'){
  if(root.hidden){came=document.activeElement;root.hidden=false;onOpen()}
  show(id);q('#gClose').focus({preventScroll:true})
 }
 function close(){
  if(root.hidden)return
  root.hidden=true;onClose();came?.isConnected&&came.focus?.({preventScroll:true})
 }
 root.addEventListener('click',e=>{
  e.stopPropagation()
  const to=e.target.closest('[data-g]')?.dataset.g
  if(to)show(to)
  else if(e.target===root||e.target.closest('#gClose'))close()
 })
 window.addEventListener('keydown',e=>{
  if(root.hidden)return
  if(e.key==='Escape')close()
  else if(e.key==='Tab'){
   const all=[...root.querySelectorAll('button')].filter(b=>b.offsetParent),i=all.indexOf(document.activeElement)
   e.preventDefault();all[(i+(e.shiftKey?-1:1)+all.length)%all.length].focus({preventScroll:true})
  }else{if(e.key==='Enter'||e.key===' ')e.stopPropagation();return}
  e.stopPropagation();e.stopImmediatePropagation()
 },true)
 return {open,close,get isOpen(){return !root.hidden}}
}
