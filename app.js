import {turnCard} from './turn-card.js'
import {sound,soundOn,soundReady,toggleSound,hush,rollSounds,stopRoll} from './sound.js'
import {giftBurst,cardBurst,celebrate} from './party.js'
const feelings=[["Giận dữ","Giận dữ là cảm xúc khi bạn cảm thấy bị tổn thương, bất mãn hoặc thất vọng."],["Mong đợi","Mong đợi là hi vọng điều gì đó tích cực sẽ đến với bạn."],["Vui vẻ","Vui vẻ là khi bạn cảm thấy thoải mái, hào hứng."],["Tin tưởng","Tin tưởng là cảm xúc an tâm khi đặt niềm tin vào ai đó."],["Sợ hãi","Sợ hãi là khi bạn thấy có điều gì đó nguy hiểm hoặc có thể làm bạn tổn thương."],["Bất ngờ","Bất ngờ là khi có chuyện xảy ra mà bạn không hề nghĩ đến trước đó."],["Buồn bã","Buồn bã là khi bạn thấy không vui, vì điều gì đó không như mong muốn."],["Chán ghét","Chán ghét là khi bạn cảm thấy không thích, muốn tránh ai hoặc điều gì đó."],["Bực bội","Bực bội là khi bạn cảm thấy khó chịu vì chuyện gì đó mà không làm gì được."],["Thịnh nộ","Thịnh nộ là sự giận dữ tột độ, bạn cảm thấy khó kiểm soát được."],["Hung hăng","Hung hăng là cơn tức giận có sự chuẩn bị trước để sẵn sàng tấn công."],["Hứng thú","Hứng thú là khi bạn cảm thấy hào hứng, thích thú và muốn khám phá."],["Cảnh giác","Cảnh giác là khi bạn tập trung, đề phòng vì có thể có gì đó bất ngờ xảy ra."],["Lạc quan","Lạc quan là thái độ sống tích cực, tin vào tương lai tốt đẹp và xem khó khăn là cơ hội để học hỏi."],["Thư thái","Thư thái là khi bạn cảm thấy bình yên, không bị gò bó."],["Ngất ngây","Ngất ngây là khi bạn cảm thấy vui sướng khó tả trong lòng."],["Yêu mến","Yêu mến là một cảm xúc phức hợp giữa Vui Vẻ + Tin Tưởng"],["Chấp nhận","Chấp nhận là cảm xúc mở lòng đón nhận sự khác biệt, chưa vội phán xét điều gì hoặc ai đó."],["Ngưỡng mộ","Ngưỡng mộ là cảm xúc tôn trọng, mến phục ai đó vì phẩm chất, tài năng hoặc thành tích của họ."],["Khuất phục","Khuất phục là một cảm xúc phức hợp giữa Tin Tưởng và Sợ Hãi."],["E sợ","E sợ là cảm giác khi bạn lo sợ, đắn đo làm điều gì đó hoặc gặp ai đó."],["Khiếp sợ","Khiếp sợ là khi bạn rất sợ hãi, hoảng sợ đến mức run rẩy hoặc mất bình tĩnh."],["Kính sợ","Kính sợ là khi bạn cảm thấy choáng ngợp, rùng mình với ai đó hoặc điều gì đó."],["Xao nhãng","Xao nhãng là khi một điều gì đó lạ lẫm đột ngột làm bạn phân tâm."],["Kinh ngạc","Kinh ngạc là khi bạn đối mặt với điều bất ngờ, lạ lùng hoặc không thể tin vào mắt mình."],["Chối bỏ","Chối bỏ là khi chưa muốn tin hay chưa muốn đối diện với điều đột ngột xảy ra gây hụt hẫng, buồn bã."],["Trầm ngâm","Trầm ngâm là khi bạn im lặng, suy nghĩ nhiều về một chuyện đã hoặc đang xảy ra."],["Đau buồn","Đau buồn là khi cảm thấy khó chịu, buồn bực, sợ hãi nhưng chưa thể giải quyết được nó."],["Hối hận","Hối hận là khi bạn cảm thấy buồn và tiếc nuối về một lỗi lầm đã gây ra."],["Chán nản","Chán nản là khi bạn cảm thấy mệt mỏi, mất hứng thú với việc đang làm."],["Ghê tởm","Ghê tởm là khi bạn cảm thấy rất khó chịu khi nhìn, nghe hay tiếp xúc với điều gì đó."],["Khinh thường","Khinh thường là khi bạn xem nhẹ, đánh giá thấp giá trị, khả năng của người khác hoặc một sự việc."]]
import {layCards,cardAt,announcing,lift,pointGuide,stopPoint,setDrawCue,revealCard,cancelDraw,frame,enableGuide,guideAction,touchedGuide,boardHit,deckOrigin,toggleNumbers,rotateBoard,busy,lite,idleMotion,setDetail,warm} from './world.js'
import {createClock,installChat,notify} from './play.js'
import {createBubbles} from './crew.js'
import {drawnCards} from './table-cards.js'
import {createPace} from './pace.js'
import {createGuidebook} from './guidebook.js'
const prompts=['ở trường học','với thầy cô','với bạn bè','ở nhà','với cha mẹ','với anh, chị, em','với ông bà','khi giúp đỡ ai đó','khi bạn làm điều sai','với nhóm bạn học','với người bạn thương yêu','trên mạng xã hội','trong chuyến đi chơi xa','khi làm việc nhóm','khi làm một việc tốt']
// One of the guide's eight feelings for each of the 32 cards, in card order.
const hues=[350,27,48,106,149,185,237,292,356,352,9,28,35,41,52,49,61,77,98,128,145,151,166,195,204,208,224,220,237,271,279,315]
const feelingMoods='angry hope happy trust fear wow sad disgust angry angry angry hope hope happy happy happy happy trust trust fear fear fear fear wow wow sad sad sad sad sad disgust disgust'.split(' ')
const $=id=>document.getElementById(id)
const board=document.querySelector('canvas')
let guideOn=false
let redrawUntil=0
function invalidate(){redrawUntil=performance.now()+950}
addEventListener('resize',invalidate)
addEventListener('deckready',invalidate)
document.addEventListener('visibilitychange',invalidate)
document.querySelector('canvas').addEventListener('webglcontextrestored',invalidate)
const clock=createClock(()=>{
 clean=false;ui.style.display=''

 if(s.phase==='emotion'||s.phase==='story'){
  if(s.phase==='emotion')s.emotions=[]
  s.story=s.muted===s.sender?'muted':'pass';s.phase='story'
 }
 sound('time');advance()
})
const chat=installChat(message=>speak(message),text=>link?.say(text),(id,text)=>hear(id,text))
const bubbles=createBubbles(id=>reading||clean?null:ui.querySelector('[data-seat="'+id+'"]'))
function hear(id,text){
 if(id!==me)sound('chat')
 chat.add(id,text)
 if(!bubbles.say(id,text)&&$('chat').hidden)notify(s.players[id].name+': '+text)
}
function speak(message){
 if(!guideOn)return
 postpone()
 guideAction('talk',message)
}
const R=window.EmCoinRules,ui=document.querySelector('#ui'),shade=document.querySelector('#shade')
const icons={sound:'M4 9v6h4l5 4V5L8 9H4M16 9q2.500 3 0 6M19 6.500q4.500 5.500 0 11',muted:'M4 9v6h4l5 4V5L8 9H4M17 9.500l5 5M22 9.500l-5 5',rules:'M8.5 9a3.5 3.5 0 1 1 5 3.2Q12 13 12 15M12 19h.01',menu:'M4 6h16M4 12h16M4 18h16',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',dice:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M8 8h.3M16 8h.3M12 12h.3M8 16h.3M16 16h.3',view:'M2 12Q12-3 22 12 12 27 2 12M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'}
const svg=i=>`<svg viewBox="0 0 24 24"><path d="${icons[i]}"/></svg>`
const btn=(a,b,c='')=>`<button class="${c}" data-a="${a}">${b}</button>`
const soundButton=()=>soundReady()?`<button class="round" title="${soundOn()?'Tắt tiếng':'Bật tiếng'}" aria-label="Tắt tiếng" aria-pressed="${!soundOn()}" data-a="sound">${svg(soundOn()?'sound':'muted')}</button>`:''
// Rolls are heard from the tile they start on; the last note belongs to the tile they reach.
const hearRoll=age=>rollSounds(roll.n,R.TILES[(s.position+roll.n)%R.TILES.length],age,R.timing)
const round=(a,b)=>`<button class="round" title="${b}" aria-label="${b}" data-a="${a}">${svg(a)}</button>`
const face=i=>{
 if(i>=7)return `<span class="face initial">${s.players[i].name[0]}</span>`
 return `<span class="face" style="background-position:${i*100/6}% 0"></span>`
}
// Whose faces can be tapped in this step: {key,ids}, or null when a tap opens the team sheet.
let picking=null
const guidebook=createGuidebook({state:()=>s,onOpen(){clock.pause(true);postpone();notify('')},onClose(){clock.pause(false);postpone();invalidate()}})
function roster(){
 return `<button class="roster" data-a="team" aria-label="Lượt ${s.turn}, ô ${s.position}, ${s.count} người chơi"><span>Lượt ${s.turn} · Ô ${s.position}</span><b>${room?room.online.length+"/":""}${s.count} bạn</b></button>`
}
function crew(){
 const giving=picking?.key==='give',showRoles=s.phase==='roles'||s.phase==='shuffle'
 // Whoever acts by role in this step wears that role's name.
 const doer=['connector','reflection','silence','healing','care'].includes(s.phase)?owner():null
 return '<div class="crew'+(s.count>6?' many':'')+(picking?' picking':'')+'">'+s.players.map(q=>{
  const active=q.id===s.sender,self=q.id===me,pick=!!picking?.ids.includes(q.id),paid=giving&&s.deposited.includes(q.id)
  const note=giving?(paid?(s.count>6?'✓ Xong':'✓ Đã góp'):pick?'♥ Góp':q.wallet?'':'Hết xu'):pick?(picking.key==='respond'?'♥ Gửi':'Chọn'):picking?'':showRoles||q.id===doer?R.ROLES[q.role].replace('Người ',''):active&&s.phase!=='journal-after'?'Đến lượt':self?'Mình':''
  const kind=['seat',active&&'active',self&&'self',room&&!room.online.includes(q.id)&&'away',pick&&'pick',s.muted===q.id&&'muted',giving&&'purse',giving&&q.id===(me??s.sender)&&'wallet',paid&&'paid'].filter(Boolean).join(' ')
  const label=q.name+', '+R.ROLES[q.role]+', '+q.wallet+' xu'+(active?', đang đến lượt':'')+(giving&&note?', '+(pick?'góp 1 xu':paid?'đã góp':note):'')
  return `<button class="${kind}" data-seat="${q.id}" data-a="${pick?picking.key+':'+q.id:'team'}" ${picking&&!pick?'disabled':''} aria-label="${label}"><span class="portrait">${face(q.id)}<i>${q.wallet}</i></span><b>${q.name}</b><small>${note}</small></button>`
 }).join('')+'</div>'
}
const cardSrc=(k,n,side='front')=>{
 const path=`./print-assets/${k}${String(n).padStart(2,'0')}_${side}.webp`
 return window.printCards?.[path]||path
}
const card=(k,n,side='front')=>{
 return `<img alt="${k==='emo'?feelings[n-1][0]:''}" src="${cardSrc(k,n,side)}">`
}
let s,roll,view=0,start=0,clean=false,notes=[],last=-100,reading=false,firstCard=0,page=0,draft=''
let library=null,queued={},lastFace=[2,5]
const deckNames={sit:'Tình huống',emo:'Cảm xúc',ref:'Phản tư',care:'Bí kíp tự ôm'}
let numbers=true,orbit=null,dragged=false,introStart
const intro=!location.search.includes('render')&&!location.hash&&!matchMedia('(prefers-reduced-motion: reduce)').matches
document.body.classList.toggle('intro',intro)
import {network,code,connectRoom,client} from './room.js'
let me=null,room=null,link=null,offline=''
const cards=['situation','emotion','reflection','care']
const canAct=id=>!network||(!offline&&room&&(id===me||me===room.host&&!room.online.includes(id)))
const owner=()=>R.owner(s,room?.host)
const activeDeck=()=>s.phase==='effect'?({situation:'sit',care:'care'})[R.route(s)[1]]:({connector:'ref',situation:'sit',reflection:'ref',emotion:'emo',care:'care'})[s.phase]
function join(){
 link=connectRoom((msg,id)=>{
  const changed=!!offline||room?.rev!==msg.rev||s.session!==msg.game.session||room?.host!==msg.host||room?.online.join()!==msg.online.join()
  const fresh=s.session!==msg.game.session
  if(!fresh&&msg.game.phase==='emotion'&&s.phase==='emotion'){
   const added=msg.game.emotions.find(n=>!s.emotions.includes(n))
   if(added)reactToCard(added)
   if(added||msg.game.emotions.length<s.emotions.length)sound(added?'pick':'unpick',added)
  }
  const gain=msg.game.health-s.health
  const donors=!fresh&&msg.game.phase==='deposit'&&s.phase==='deposit'&&msg.game.turn===s.turn?msg.game.deposited.filter(id=>!s.deposited.includes(id)):[]
  const reply=msg.game.phase==='responses'&&msg.game.responded.find(i=>!s.responded.includes(i))
  if(fresh){notes=[];queued={};lastFace=[2,5]}
  me=id;offline='';s=msg.game
  room={...msg,end:msg.end?Date.now()+msg.end-msg.now:0,duration:msg.duration}
  clock.set(msg.limit);chat.update(s,me,fresh)
  if(msg.rolling){
   if(!roll||changed){
    const dice=msg.rolling.dice
    roll={dice,n:dice[0]+dice[1],from:lastFace,age:0}
    lastFace=dice;start=performance.now()/1000-(msg.now-msg.rolling.at)/1000
    hearRoll((msg.now-msg.rolling.at)/1000)
   }
   show();return
  }
  roll=null
  if(s.dice)lastFace=s.dice
  if(changed){firstCard=page=0;show('phase')}
  else if(!reading){
   if(donors.length||Number.isInteger(reply))postpone()
   show()
  }
  else if(s.phase==='emotion'&&shade.querySelector('.feelings'))syncPicks()
  donors.forEach(flyContribution)
  if(!fresh&&Number.isInteger(reply))sound('cheer')
  if(!donors.length&&!fresh&&gain>0)notify('♥ +1 xu cho nhóm')
  if(!fresh&&Number.isInteger(reply))notify(s.players[reply].name+' gửi một cái ôm ♥')
 },hear,msg=>{
  offline=msg;roll=null;stopRoll();show();notify(msg)
 },notify)
}
const signs={hand:'M9 12V5a1.6 1.6 0 0 1 3.2 0v5l5.2 1.2q2 .5 1.6 2.6L18 20h-7l-5-5.6q1-2 3-.4',heart:'M12 20C2 13 3 5 8 5q3 0 4 3 1-3 4-3c5 0 6 8-4 15Z',coin:'M12 3a9 9 0 1 0 .1 0M12 16.4c-5-3.6-4-7 -1.7-7q1.2 0 1.7 1.4.5-1.4 1.7-1.4c2.3 0 3.3 3.4-1.7 7Z'}
// What the banner says in this step: who acts, what to do, and how to do it.
function guidance(){
 const k=s.phase,p=s.players[s.sender],act=owner(),mine=canAct(act)
 if(roll||offline||network&&!room)return offline||network&&!room?{sign:'hand',title:offline||'Đang vào phòng…'}:null
 const name=network&&act===me?'Bạn':s.players[act].name
 const teller=network&&s.sender===me?'bạn':p.name
 const remaining=Math.max(0,s.target-s.health)
 const goal=R.readyToWin(s)?'Đủ xu rồi, các ví đều trống!':remaining?'Quỹ còn thiếu '+remaining+' xu.':'Đủ xu rồi. Góp hết xu trong ví để chiến thắng nhé.'
 const say=(title,how='',more)=>({who:act,mine,title,how,...more})
 const all=(sign,title,how,on=mine)=>({sign,title,how,mine:on})
 switch(k){
  case 'journal-before':return all('heart','Cùng góp đủ '+s.target+' xu nhé!','')
  case 'journal-after':return all('heart',s.endRequested?'Đủ xu rồi! Xem kết quả nhé.':'Bạn thấy thế nào?','Muốn thì ghi vào Nhật ký.'+(s.endRequested?'':' Tiếp theo là lượt '+s.players[(s.sender+1)%s.count].name+'.'))
  case 'roles':case 'shuffle':return all('hand',network?'Bạn là '+R.ROLES[s.players[me].role]:k==='shuffle'?'Đã đổi vai trò!':'Mỗi bạn có một vai trò','Vai trò ghi ở dưới mặt mỗi bạn.')
  case 'roll':return say(mine?name+' ơi, chạm xúc xắc nhé!':name+' tung xúc xắc','Xu đi bằng tổng hai viên.')
  case 'effect':return say(R.TILE[s.tile].name+' · '+({normal:mine?'Chạm bộ bài đang sáng':'Chờ '+name+' rút thẻ',storm:s.lastLoss?'Quỹ chung mất 1 xu':'Quỹ trống, không mất xu',start:p.name+' nhận 1 xu',random:'Quản Trò làm thay 3 lượt',lucky:p.name+' nhận 1 xu',hug:'Chọn bạn rồi rút thẻ',rest:s.restPaid?p.name+' đã góp 1 xu':'Ví trống, nghỉ nhé'}[s.tile]||'Xem quỹ chung'))
  case 'silence':return say(name+' chọn ai tạm im lặng','Bạn được chọn sẽ lắng nghe trong lượt này.')
  case 'healing':return say(name+' giúp ai được nói lại?','Chọn một bạn, hoặc không chọn ai.')
  case 'care':
   if(!s.carePicked)return say(name+' gửi cái ôm cho ai?','Chọn một bạn hoặc Cả nhóm.')
   return say((s.careTarget==='group'?'Cả nhóm':s.players[s.careTarget].name)+' làm theo Bí kíp tự ôm','Chạm thẻ trên bàn để xem lại.')
  case 'situation':return say(name+' đọc to thẻ tình huống','Nhớ một chuyện giống vậy, rồi chọn cảm xúc.')
  case 'emotion':return say(name+' chọn cảm xúc của mình','Chọn một hoặc nhiều lá hợp với chuyện đó.')
  case 'story':return s.muted===p.id?say(name+' đang im lặng','Cùng xem các thẻ đã chọn, không cần kể.'):say(name+' kể chuyện của mình',mine?'Chưa muốn kể cũng không sao. Chạm thẻ để xem lại.':'Hãy lắng nghe. Chạm thẻ trên bàn để xem lại.')
  case 'connector':return say(name+' nhắc lại điều vừa nghe','“Mình nghe bạn kể rằng…”, rồi rút thẻ phản tư.')
  case 'reflection':return say(name+' đọc to thẻ phản tư','Cả nhóm tự nghĩ câu trả lời, không cần nói ra.')
  case 'responses':{
   const left=s.players.some(q=>canAct(q.id)&&q.id!==s.sender&&q.id!==s.muted&&!s.responded.includes(q.id))
   return left?all('heart','Động viên '+teller+' nhé!',network&&me!==room.host?'Chạm “Động viên bạn” để gửi một cái ôm.':'Chạm mặt mình để gửi một cái ôm.',true):all('heart','Cảm ơn cả nhóm!','Chờ sang bước góp xu nhé.')
  }
  case 'deposit':{
   const open=s.players.some(q=>q.wallet>0&&!s.deposited.includes(q.id)),give=s.players.some(q=>canAct(q.id)&&q.wallet>0&&!s.deposited.includes(q.id))
   if(R.readyToWin(s))return all('coin','Đủ xu rồi! Cả nhóm cùng về đích nhé!','')
   if(!open)return all('coin','Cảm ơn cả nhóm!','Lượt này đã góp '+s.deposited.length+' xu. '+goal)
   if(give)return all('coin','Góp 1 xu cho nhóm nhé!',(network&&me!==room.host?'Chạm mặt mình để góp.':'Chạm nút Góp dưới mặt mình.')+' '+goal,true)
   return all('coin',s.deposited.includes(me)?'Bạn đã góp 1 xu!':'Ví bạn hết xu rồi','Cùng chờ các bạn nhé. '+goal,false)
  }
  case 'gate':return all('coin',R.readyToWin(s)?'Cả nhóm đủ xu rồi!':remaining?'Còn thiếu '+remaining+' xu, cùng đi tiếp!':'Còn xu trong ví, cùng đi tiếp!','')
  case 'finish':return all('heart','Cả nhóm chiến thắng!','')
 }
}
let said='',folded=false
// The banner lives in the top bar, in the gap between the fund and the round buttons, so it never lies on the board.
function placeCoach(){
 const [left,right]=ui.querySelectorAll('header>.row')
 if(!left||!right)return
 const bar=right.getBoundingClientRect(),from=left.getBoundingClientRect().right+12,to=bar.left-12
 $('coach').style.left=(from+to)/2+'px';$('coach').style.maxWidth=to-from+'px'
 $('coach').style.top=Math.max(bar.top+bar.height/2,$('coach').offsetHeight/2+6)+'px'
}
addEventListener('resize',placeCoach)
document.fonts?.ready.then(placeCoach)
function coach(){
 const g=clean?null:guidance(),box=$('say')
 $('coach').classList.toggle('mine',!!g?.mine)
 $('coach').classList.toggle('folded',folded)
 const html=g?'<button class="fold" data-a="fold" aria-expanded="'+!folded+'" title="'+(folded?'Mở hướng dẫn':'Thu nhỏ')+'"><span class="who">'+(g.sign?'<svg viewBox="0 0 24 24"><path d="'+signs[g.sign]+'"/></svg>':face(g.who))+'</span><span class="words"><b>'+g.title+'</b>'+(g.how?'<small>'+g.how+'</small>':'')+'</span><svg class="chevron" viewBox="0 0 24 24"><path d="m5 15 7-7 7 7"/></svg></button>'+(s.phase==='effect'?'<button class="why" data-a="rules:'+s.tile+'" aria-label="Ô này làm gì?">?</button>':''):''
 if(html===said)return
 said=html;box.innerHTML=html;box.hidden=!g;placeCoach()
 if(g&&idleMotion())$('coach').animate([{transform:'translate(-50%,-50%) scale(.9)'},{transform:'translate(-50%,-50%) scale(1.04)',offset:.6},{transform:'translate(-50%,-50%)'}],{duration:340,easing:'ease-out'})
}
function contributions(row,main,mini){
 const active=q=>q.wallet>0&&!s.deposited.includes(q.id)
 const available=s.players.filter(active)
 const lead=canAct(owner())
 picking={key:'give',ids:available.filter(q=>canAct(q.id)).map(q=>q.id)}
 return row(!lead?'':available.length&&!s.deposited.length?mini('Không góp','next'):main('Xong'))
}
function flyContribution(id){
 if(!idleMotion()||reading)return
 if(guideOn)guideAction('mood','clap')
 const from=ui.querySelector('[data-seat="'+id+'"] .face'),to=ui.querySelector('.health .heart')
 if(!from||!to)return
 const a=from.getBoundingClientRect(),b=to.getBoundingClientRect()
 const coin=document.createElement('span')
 coin.className='coin giftCoin'
 coin.textContent='♥'
 const x=a.left+a.width/2,y=a.top,dx=b.left+b.width/2-x,dy=b.top+b.height/2-y
 Object.assign(coin.style,{left:x+'px',top:y+'px'})
 document.body.append(coin)
 const anim=coin.animate([
  {transform:'scale(.65)'},
  {transform:`translate(${dx*.38}px,${dy*.65}px) rotateY(180deg) scale(1.16)`,offset:.48},
  {transform:`translate(${dx}px,${dy}px) rotateY(360deg) scale(.75)`}
 ],{duration:620,easing:'cubic-bezier(.22,.55,.42,1)'})
 anim.onfinish=anim.oncancel=()=>coin.remove()
 to.animate([{transform:'scale(1)'},{transform:'scale(1.38,.86)'},{transform:'scale(.94,1.12)'},{transform:'scale(1)'}],{delay:560,duration:420})
 sound('coin',Math.min(1,s.health/s.target),.56)
 setTimeout(()=>giftBurst(b.left+b.width/2,b.top+b.height/2,Math.min(1,s.health/s.target)),570)
}
// A band of light crosses the card once it settles.
shade.addEventListener('dealt',e=>{
 sound('card')
 const slot=e.target.closest('.heroCard')
 if(!slot)return
 const sheen=document.createElement('span');sheen.className='sheen'
 slot.append(sheen);sheen.onanimationend=()=>sheen.remove()
 cardBurst(e.target.getBoundingClientRect(),getComputedStyle(slot).getPropertyValue('--glint').trim()||undefined)
})
let cheered=false
function cheer(){
 const won=s.phase==='finish'
 if(won&&!cheered){celebrate(lite);sound('win');if(guideOn)guideAction('mood','happy')}
 cheered=won
}
function dock(p){
 const k=s.phase,act=owner(),myTurn=canAct(act)
 const row=buttons=>'<div class="dock"><div class="choices">'+buttons+'</div></div>'
 const main=(t,key='next')=>btn(key,t,'cta')
 const mini=(t,key)=>btn(key,t,'miniAction')
 const chips=(key,filter)=>{picking={key,ids:s.players.filter(filter).map(q=>q.id)};return ''}
 picking=null
 if(offline||network&&!room)return row(offline?client?mini('Về trang chủ','leaveNow'):mini('Đổi phòng','changeRoom'):'')
 if(roll)return row(main(roll.revealed?roll.dice.join(' + ')+' = '+roll.n:'Đang gieo…','go'))
 if(k==='deposit')return contributions(row,main,mini)
 if(k==='responses'){
  const eligible=q=>q.id!==s.sender&&q.id!==s.muted&&!s.responded.includes(q.id)
  const choices=network&&me!==room.host?(eligible(s.players[me])?main('♥ Động viên bạn','respond:'+me):''):chips('respond',q=>canAct(q.id)&&eligible(q))
  return row(choices+(!myTurn?'':s.players.some(eligible)?mini('Đi tiếp','next'):main('Góp xu')))
 }
 if(!myTurn){
  if(k.startsWith('journal'))return row(mini('✎ Nhật ký','book'))
  return row(cards.includes(k)&&!(k==='care'&&!s.carePicked)?mini('Xem thẻ','go'):'')
 }
 if(k==='roll')return row(main(svg('dice')+' Tung 2 xúc xắc','go'))
 if(k==='journal-before'||k==='journal-after')return row(mini('✎ Nhật ký','book')+main(k==='journal-before'?'Bắt đầu':s.endRequested?'Xem kết quả':'Lượt tiếp theo'))
 if(k==='roles'||k==='shuffle')return row(main('Sẵn sàng'))
 if(k==='effect'){
  const next=R.route(s)[1]
  const label={storm:next==='silence'&&'Chọn bạn',hug:'Chọn bạn',rest:'Góp xu',finish:'Kiểm tra quỹ',lucky:next==='healing'?'Chọn bạn':'Góp xu'}
  return row(main(label[s.tile]||'Rút thẻ'))
 }
 if(k==='silence'||k==='healing'||k==='care'&&!s.carePicked){
  const key=k==='care'?'recipient':k
  return row(chips(key,q=>k!=='silence'||q.id!==act)+(k==='care'?mini('Cả nhóm','recipient:group'):k==='healing'?mini('Không chọn ai','next'):''))
 }
 if(k==='story')return row((s.muted===p.id?'':mini('Không kể','pass'))+main(s.muted===p.id?'Đã xem':'Kể xong'))
 if(k==='connector')return row(main('Rút thẻ'))
 if(k==='gate')return row(main(R.readyToWin(s)?'Về đích':'Rút thẻ'))
 if(k==='finish')return row(main('Chơi lại',network?'restart':'room'))
 if(k==='emotion')return row(main('Chọn cảm xúc','go'))
 // The card is already on the table, so the main button moves on instead of opening it again.
 return row(mini('Xem thẻ','go')+main({situation:'Chọn cảm xúc',reflection:'Nghĩ xong rồi',care:'Làm xong rồi'}[k]))
}

function reset(n){
 helped='';lastReply='';cooldown=0;postpone()
 lastFace=[2,5]
 queued={}
 s=R.create(n>=7?'full':'short',n);s.phase='journal-before';notes=[];roll=null;view=0
 clock.reset();chat.update(s,me,true)
 firstCard=page=0;show()
}
let lastDraw
const kinds={situation:'sit',emotion:'emo',story:'emo',reflection:'ref',care:'care'}
window.cardAt=cardAt
let peek=''
let currentStep=''
function show(m=''){
 const step=[s.session,s.turn,s.phase,s.carePicked,!!roll,m].join(':')
 if(step!==currentStep){
  if(s.phase==='roll'&&!roll&&!m&&!currentStep.startsWith([s.session,s.turn,'roll'].join(':')))sound(network&&owner()===me?'mine':'turn',0,.12)
  postpone();currentStep=step
 }
 hush(['story','connector','reflection'].includes(s.phase))
 cancelDraw()
 const closing=!m&&reading&&!library&&shade.querySelector('.turnCard img')?.getBoundingClientRect()
 library=null
 invalidate()
 $('guideTools').hidden=true
 const p=s.players[s.sender],k=s.phase
 document.body.dataset.phase=k;cheer()
 document.body.classList.toggle('joining',network&&!room&&!offline)
 const direct=cards.includes(k)&&!(k==='care'&&!s.carePicked)
 if(m==='phase'&&!direct&&k!=='finish')m=''
 // Once a card is out, the floating card glows instead of its deck.
 const cue=!m&&!roll&&canAct(owner())&&!['situation','reflection'].includes(k)&&!(k==='care'&&s.carePicked)&&!(k==='emotion'&&s.emotions.length)&&activeDeck()
 setDrawCue(cue)
 if(!['situation','reflection','care'].includes(k))lastDraw=null
 reading=Boolean(m)
 ui.inert=reading
 shade.setAttribute('role',reading?'dialog':'presentation')
 shade.setAttribute('aria-modal',String(reading))
 document.body.classList.toggle('reading',reading)
 shade.className=reading?'stage':''
 shade.dataset.step=m==='phase'?k:m
 clock.sync(s,reading,clean,room)
 $('tools').hidden=clean
 const actions=dock(p)
 ui.innerHTML=`<header><div class="row"><span class="coin logo">♥</span><div class="brand">EmCoin<small>ĐẢO TRAO GỬI</small></div>${roster()}
 <button class="health" data-a="team"><span class="heart">♥</span><div><div class="row" style="justify-content:space-between"><b>Quỹ chung</b>${s.health} / ${s.target}</div><div class="bar"><div style="width:${Math.min(100,s.health/s.target*100)}%"></div></div></div></button></div>
 <div class="row">${round('rules','Hướng dẫn')}${round('book','Nhật ký')}${soundButton()}${document.fullscreenEnabled?round('full','Toàn màn hình'):''}${round('menu','Menu')}</div></header>
 <footer>${crew()}${actions}</footer>`
 bubbles.place()
 shade.innerHTML=''
 coach()
 const drawn=roll?[]:drawnCards(s,hues)
 layCards(drawn.map(c=>({...c,src:cardSrc(c.type,c.n)})),kinds[k],closing)
 board.dataset.cards=drawn.map(c=>c.id).join()
 if(!m)return
 const panel=(title,body='',actions=btn('next','Tiếp tục','primary'),tag='Lượt '+s.turn+' · '+p.name)=>{
 const badge=m==='phase'&&['effect','connector','responses','finish','deposit'].includes(k)
  ?`<div class="badge">${k==='effect'?({normal:'✦',hug:'♥',storm:'ϟ',lucky:'★',random:'☾',start:'➜',finish:'⚑',rest:'☕︎'})[s.tile]:['deposit','finish'].includes(k)?'♥':face(k==='connector'?R.actor(s,'connector'):s.sender)}</div>`:''
 shade.innerHTML=`<article>${btn('close','×','close')}${badge}<small>${tag}</small><h1>${title}</h1>${body}<div>${actions}</div></article>`
 }
 const team=(action='team')=>'<div class="grid">'+s.players.filter(q=>action!=='silence'||q.id!==R.actor(s,'silencer')).map(q=>btn(action+':'+q.id,face(q.id)+`<span>${q.name} · ${q.wallet} ◈<br>${R.ROLES[q.role]}</span>`,p===q?'selected':'')).join('')+'</div>'
 const text=t=>'<p>'+t+'</p>'
 const journal=m==='book'||(m==='phase'&&k.includes('journal'))
 if(m==='changeRoom'&&network){
  panel('Đổi phòng','<form id="changeRoom"><input required maxlength="32" pattern="[a-zA-Z0-9_\\-]{4,32}" aria-label="Mã phòng" placeholder="Mã phòng"><button class="primary">Vào</button></form>',btn('menu','Quay lại'),'EmCoin')
  const form=$('changeRoom')
  form.onsubmit=e=>{
   e.preventDefault()
   const url=new URL(location.href)
   url.searchParams.set('room',form.querySelector('input').value)
   location.href=url.href
  }
  return
 }
 if(m==='leave'&&client)return panel(network?'Rời phòng?':'Về trang chủ?',text(network?'Cả nhóm vẫn chơi tiếp. Bạn vào lại được bằng mã '+code+'.':'Ván đang chơi trên máy này sẽ mất.'),btn('close','Ở lại')+btn('leaveNow',network?'Rời phòng':'Về trang chủ','primary'),'EmCoin')
 const autoButton=()=>btn('autoHelp',assist.checked&&!quiet?'Gợi ý tự động · Bật':'Gợi ý tự động · Tắt')
 if(m==='menu'&&network)return panel('Phòng '+code,text(room?room.online.length+' bạn đang chơi':'Đang kết nối…')+(me===room?.host?[15,30,45,60,90].map(v=>btn('limit:'+v,v+'s',v===clock.limit?'selected':'')).join(''):''),btn('invite','Mời bạn')+(client?btn('leave','Rời phòng'):btn('changeRoom','Đổi phòng'))+autoButton()+btn('view',numbers?'Ẩn số trên ô':'Hiện số trên ô')+btn('guide',guideOn?'Ẩn bạn nhỏ':'Bật bạn nhỏ')+btn('close','Về bàn chơi','primary'),'EmCoin')
 if(m==='menu')return panel('Đảo Trao Gửi',text('Thời gian mỗi bước sau khi tung xúc xắc')+'<div>'+[15,30,45,60,90].map(v=>btn('limit:'+v,v+'s',v===clock.limit?'selected':'')).join('')+'</div>'+text('Hết giờ, game tự sang bước tiếp theo. Thời gian mới tính từ bước sau.'),btn('room','Ván mới')+btn('scenes','Chơi thử từng ô')+autoButton()+btn('view',numbers?'Ẩn số trên ô':'Hiện số trên ô')+btn('guide',guideOn?'Ẩn bạn nhỏ':'Bật bạn nhỏ 3D')+btn('clean','Ẩn giao diện')+(client?btn('leave','Về trang chủ'):'')+btn('close','Chơi tiếp','primary'),'EmCoin')
 if(m==='room')return panel('Chơi ván mới',text('Nhóm mình có mấy bạn?'),[5,6,7,8,9,10].map(n=>btn('new:'+n,n+' bạn · '+(n>=7?'Đầy đủ':'Ngắn gọn'))).join(''),'EmCoin')
 if(m==='scenes')return panel('Chơi thử từng ô',text('Mở ván mới, bắt đầu ngay ở ô bạn chọn.'),Object.entries(R.TILE).map(([i,t])=>btn('scene:'+i,t.name)).join('')+btn('final','Chiến thắng','primary'),'EmCoin')
 if(m==='team')return panel('Vai trò của từng bạn',team(),btn('close','Về bàn chơi','primary'),'Quỹ chung '+s.health+' / '+s.target+' xu')
 if(journal){
  panel('Nhật ký của mình','<div class="diary"><div class="diaryLog" role="log"></div><div class="diaryQuick">'+['Mình vui','Hơi lo','Nhẹ lòng hơn','Chưa biết nữa'].map(t=>'<button type="button">'+t+'</button>').join('')+'</div><form><input maxlength="600" autocomplete="off" enterkeyhint="send" placeholder="Viết cho mình…" aria-label="Viết nhật ký"><button>Ghi</button></form></div>',btn('close','Xong','primary'),'Chỉ mình bạn thấy · Mất khi tải lại trang')
  const log=shade.querySelector('.diaryLog'),form=shade.querySelector('.diary form'),el=form.querySelector('input')
  const line=(words,kind,when)=>{
   const p=document.createElement('p');p.className=kind;p.textContent=words
   if(when){const tag=document.createElement('small');tag.textContent=when;p.prepend(tag)}
   log.append(p)
  }
  line(k==='journal-after'?'Lượt vừa rồi bạn thấy thế nào?':'Bạn đang cảm thấy thế nào?','ask')
  notes.forEach((n,i)=>line(n.text,'mine',n.turn!==notes[i-1]?.turn&&'Lượt '+n.turn))
  const write=words=>{
   words=words.trim()
   if(!words)return
   line(words,'mine',notes.at(-1)?.turn!==s.turn&&'Lượt '+s.turn)
   notes.push({turn:s.turn,text:words});log.scrollTop=log.scrollHeight
  }
  const send=()=>{write(el.value);el.value=draft=''}
  el.value=draft;el.oninput=()=>draft=el.value
  form.onsubmit=e=>{e.preventDefault();send()}
  shade.querySelector('.diaryQuick').onclick=e=>{if(e.target.tagName==='BUTTON')write(e.target.textContent)}
  // "Xong" also keeps a line that was typed but not sent.
  shade.querySelector('.primary[data-a=close]').addEventListener('click',send)
  log.scrollTop=log.scrollHeight
  if(matchMedia('(pointer:fine)').matches)el.focus()
  return
 }
 if(m==='cards'){
  if(!drawn.length)return show()
  shade.innerHTML=`<section class="spread">${btn('close','×','close')}<div class="heading">Các thẻ của lượt này<small>Chạm thẻ để lật.</small></div><div tabindex="0" aria-label="Các thẻ đã rút" class="hand rail story">${drawn.map(c=>'<div>'+card(c.type,c.n)+'</div>').join('')}</div><div class="actions">${btn('close','Về bàn chơi','primary')}</div></section>`
  ;[...shade.querySelectorAll('.story>div')].forEach((slot,i)=>turnCard(slot,drawn[i].type,{rail:true}))
  firstCard=Math.max(0,drawn.findIndex(c=>c.id===peek))
  return setupRail(drawn.length)
 }
 const idx=n=>(s.turn-1)%n+1
 if(['situation','reflection','care'].includes(k)){
  const [title,type,count,label]={situation:['Thẻ tình huống','sit',15,'Chọn cảm xúc'],reflection:['Thẻ phản tư','ref',14,'Nghĩ xong rồi'],care:['Bí kíp tự ôm','care',15,'Làm xong rồi']}[k]
  shade.classList.add('draw-card')
  spread(k==='care'?title+' · '+(s.careTarget==='group'?'Cả nhóm':s.players[s.careTarget].name):title,`<div class="heroCard">${card(type,s[k]??idx(count))}</div>`,btn('next',label+'　›','primary'))
  turnCard(shade.querySelector('.heroCard'),type)
  const id=[s.turn,k,s[k]].join(':')
  if(lastDraw!==id)revealCard(type,shade.querySelector('.heroCard img'))
  lastDraw=id
  return
 }
 if(k==='emotion'||k==='story'){
  const picking=k==='emotion',list=picking?R.MODES[s.mode].emotions:s.emotions
  // Big cards, four at a time; one tap on an arrow brings the next four.
  const arrow=(step,name,d)=>`<button class="turn" data-a="page:${step}" aria-label="${name}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></button>`
  const body=picking
   ?`<div class="picker">${arrow(-1,'Các thẻ trước','M15 4 7 12l8 8')}<div class="feelings" aria-label="Thẻ cảm xúc">${list.map(n=>btn('pick:'+n,`<span class="expression">${card('emo',n)}</span><strong>${feelings[n-1][0]}</strong><span class="meaning">${feelings[n-1][1]}</span>`)).join('')}</div>${arrow(1,'Các thẻ tiếp theo','M9 4l8 8-8 8')}<div class="dots">${Array.from({length:Math.ceil(list.length/4)},(_,i)=>`<button data-a="group:${i}" aria-label="Nhóm thẻ ${i+1}"><i></i></button>`).join('')}</div></div>`
   :`<div tabindex="0" aria-label="Thẻ cảm xúc" class="hand rail story">${list.map(n=>'<div>'+card('emo',n)+'</div>').join('')}</div>`
  const actions=btn('pass','Không kể')+(picking?btn('next','Kể chuyện','primary'):s.muted===s.sender?btn('next','Tiếp tục'):btn('next','Kể xong','primary'))
  spread(picking?'Bạn cảm thấy thế nào?':s.muted===s.sender?p.name+' đang im lặng · Cùng xem thẻ':'Câu chuyện của '+p.name,body,actions)
  if(picking){syncPicks();turnPage(0);swipe()}
  else{
   for(const slot of shade.querySelectorAll('.story>div'))turnCard(slot,'emo',{rail:true})
   setupRail(list.length)
  }
  return
 }
 if(k==='finish')return panel('Cả nhóm chiến thắng!',text('♥　'+'Quỹ chung có '+s.health+' xu'),(client?btn('leaveNow','Về trang chủ'):'')+(network&&me!==room.host?btn('close','Về bàn chơi'):btn(network?'restart':'room','Chơi lại','primary')),'Đảo Trao Gửi')
}
// Which four feelings are on screen. The last group leads back to the first.
function turnPage(step,to=page+step){
 const all=[...shade.querySelectorAll('.feelings button')],dots=[...shade.querySelectorAll('.dots button')]
 if(!all.length)return
 page=(to+dots.length)%dots.length
 all.forEach((b,i)=>b.hidden=Math.floor(i/4)!==page)
 dots.forEach((d,i)=>d.setAttribute('aria-current',i===page))
 if(step&&idleMotion())shade.querySelector('.feelings').animate([{transform:'translateX('+step*9+'%)',opacity:.2},{transform:'none',opacity:1}],{duration:200,easing:'ease-out'})
}
function swipe(){
 const area=shade.querySelector('.picker');let from=null,moved=false
 area.onpointerdown=e=>{from=e.clientX;moved=false}
 area.onpointerup=e=>{
  const dx=e.clientX-from
  if(from!==null&&Math.abs(dx)>45){moved=true;turnPage(dx<0?1:-1)}
  from=null
 }
 area.onpointercancel=()=>from=null
 area.addEventListener('click',e=>{if(moved&&e.detail)e.stopPropagation();moved=false},true)
}
function spread(title,art,actions){
 if(network&&!canAct(owner())){actions=btn('close','Về bàn chơi');title=s.players[owner()].name+' · '+(s.phase==='emotion'?'Chọn cảm xúc':title)}
 const hint=s.phase==='situation'?s.players[s.sender].name+' đọc thẻ rồi chọn cảm xúc.':s.phase==='care'?'Cùng làm theo thẻ rồi chạm Làm xong rồi.':s.phase==='emotion'?'Nhớ lại một tình huống '+prompts[(s.situation??(s.turn-1)%15+1)-1]+'. Chọn một hoặc nhiều thẻ.':s.phase==='reflection'?s.players[R.actor(s,'opener')].name+' đọc thẻ. Bạn có thể giữ câu trả lời cho riêng mình.':''
 shade.innerHTML=`<section class="spread">${btn("close","×","close")}<div class="heading">${title}${hint?'<small>'+hint+'</small>':''}</div>${art}<div class="actions">${actions}</div></section>`
}
function setupRail(count){
 const rail=shade.querySelector('.rail')
 const step=()=>rail.children[1]?.offsetLeft-rail.children[0]?.offsetLeft||1
 if(count<2)return
 rail.scrollLeft=firstCard*step()
 function update(){
  if(!rail.isConnected)return
  const stride=step()
  firstCard=Math.max(0,Math.round(rail.scrollLeft/stride))
 }
 rail.onscroll=update
 update()
 rail.onwheel=e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return
  e.preventDefault()
  rail.scrollLeft+=e.deltaY*(e.deltaMode===1?24:e.deltaMode===2?rail.clientWidth:1)
 }
 let drag=null,moved=false
 rail.onpointerdown=e=>{
  moved=false
  if(e.pointerType==='mouse'&&e.button===0)drag={id:e.pointerId,x:e.clientX,left:rail.scrollLeft}
 }
 rail.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x
  if(!moved&&Math.abs(dx)<6)return
  if(!moved)rail.setPointerCapture(e.pointerId)
  moved=true
  rail.scrollLeft=drag.left-dx
 }
 rail.onpointerup=rail.onpointercancel=rail.onlostpointercapture=()=>{drag=null}
 rail.addEventListener('click',e=>{if(moved&&e.detail)e.stopPropagation()},true)
}
function syncPicks(){

 for(const b of shade.querySelectorAll('[data-a^="pick:"]')){
  const id=+b.dataset.a.split(':')[1],on=s.emotions.includes(id)
  b.style.setProperty('--hue',hues[id-1])
  if(on&&b.getAttribute('aria-pressed')==='false'&&idleMotion()){
   b.animate(['perspective(70vh) rotateY(0deg)','perspective(70vh) rotateY(-22deg) rotateX(6deg)','perspective(70vh) rotateY(7deg)','none'].map(transform=>({transform})),{duration:430,easing:'ease-out'})
  }
  b.classList.toggle('chosen',on);b.setAttribute('aria-pressed',on)
 }
 shade.querySelectorAll('.dots button').forEach((d,i)=>d.classList.toggle('has',R.MODES[s.mode].emotions.slice(i*4,i*4+4).some(n=>s.emotions.includes(n))))
 const next=shade.querySelector('[data-a="next"]')
 if(!next)return
 next.disabled=!s.emotions.length;next.textContent='Kể chuyện'+(s.emotions.length?' ('+s.emotions.length+')':'')
}
function advance(){
 firstCard=page=0
 if(s.phase==='roll')return
 R.next(s)
 if(s.phase==='emotion'&&queued.emo){
  s.emotions=[queued.emo]
  reactToCard(queued.emo,true)
  page=Math.floor(R.MODES[s.mode].emotions.indexOf(queued.emo)/4)
  delete queued.emo
 }
 if(s.phase==='roll')notify('Lượt '+s.turn+' · '+s.players[s.sender].name)
 R.invariant(s);show(s.phase==='roll'?'':'phase')
}
function rollPair(){
 if(roll)return
 if(s.phase!=='roll'||!canAct(owner())||clock.observing)return notify('Chưa đến lượt bạn')
 if(network)return link?.move('roll')
 play(Array.from({length:2},()=>1+Math.floor(Math.random()*6)))
}
function play(dice){
 if(roll)return
 if(clock.observing)return notify('Một người khác đang thực hiện lượt này')
 roll={dice,n:dice[0]+dice[1],age:0,from:lastFace};lastFace=dice;start=performance.now()/1000;view=0;hearRoll(0);show()
}
document.addEventListener('click',async e=>{
 if(clean){clean=false;ui.style.display='';return show()}
 const a=e.target.closest('button')?.dataset.a
 if(a==='sound'){toggleSound();e.target.closest('button').outerHTML=soundButton();return}
 if(!a||roll||clock.update())return
 const [key,val]=a.split(':'),n=+val
 // Steps with a sound of their own play it where the change happens.
 if(!['pick','give','respond','go'].includes(key))sound(['page','group','rules'].includes(key)?'page':'tap')
 if(key==='rules'){
  knowsGuide=true;dropPointer()
  return guidebook.open(val||(tapped&&performance.now()-tapped.at<12e3?tapped.kind:undefined))
 }
 if(key==='leaveNow')return client.leave()
 if(key==='invite'&&client)return client.invite(notify)
 if(key==='invite'){
  const url=new URL(location.href)
  url.searchParams.set('room',code)
  try{await navigator.clipboard.writeText(url.href);notify('Đã sao chép đường dẫn')}catch{window.prompt('Gửi đường dẫn này cho bạn',url.href)}
  return
 }
 if(key==='talk'){if(reading)show();if($('chat').hidden)$('openChat').click();return}
 if(key==='go')return s.phase==='roll'?rollPair():show('phase')
 // Tapping the banner tucks it away so the whole board shows; it stays that way until tapped again.
 if(key==='fold'){folded=!folded;return coach()}
 if(key==='page')return turnPage(n)
 if(key==='group')return turnPage(Math.sign(n-page),n)
 if(network&&['next','give','pass','pick','recipient','respond','silence','healing','restart','limit'].includes(key)){
  if(key==='limit')show()
  return link?.move(key,val==='group'?'group':n)
 }
 if(key==='browse')return openDeck(deckOrigin(val))
 if(key==='inspect')return inspectCard(n)
 if(key==='reserve'&&!network&&library.type==='emo'){
  const type=library.type
  if(queued[type]===n)delete queued[type]
  else queued[type]=n
  closeDeck()
  return notify(queued[type]?'Lần chọn '+deckNames[type].toLowerCase()+' tới · Lá '+n:'Đã bỏ chọn lá '+n)
 }

 if(key==='view'){
  numbers=toggleNumbers()
  invalidate()
  document.body.classList.toggle('noNumbers',!numbers)
  return show('menu')
 }
 if(key==='full'){if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();return}
 if(key==='clean'){clean=true;ui.style.display='none';return show()}
 if(key==='close')return library?closeDeck():show()
 if(key==='limit'){clock.set(n);return show('menu')}
 if(key==='autoHelp'){
  assist.checked=quiet||!assist.checked;quiet=false
  assist.onchange()
  return show('menu')
 }
 if(key==='guide'){
  const wanted=!guideOn
  stopPoint(performance.now()/1000,true)
  guideOn=enableGuide(wanted)
  quiet=!guideOn
  show();if(guideOn){wear(outfit.skin,false);speak('Chào bạn! Mình chơi cùng nhé!');notify('Chạm hai lần để mở tùy chọn · Kéo để di chuyển')}
  return
 }
 if(key==='hideTools'){$('guideTools').hidden=true;return}
 if(key==='new')return reset(n)
 if(key==='scene'){if(clock.observing)return notify('Một người khác đang thực hiện lượt này');reset(s.count);R.setScenario(s,val);return play([1,1])}
 if(key==='final'){s=R.prepareFinale(s.mode,s.count);notes=[];queued={};clock.reset();chat.update(s,me,true);return show('phase')}
 if(key==='pick'){
  s.emotions=s.emotions.includes(n)?s.emotions.filter(v=>v!==n):[...s.emotions,n]
  if(s.emotions.includes(n))reactToCard(n)
  sound(s.emotions.includes(n)?'pick':'unpick',n)
  return syncPicks()
 }
 if(key==='respond'&&s.phase==='responses'){
  if(n!==s.muted&&n!==s.sender&&!s.responded.includes(n)){s.responded.push(n);sound('cheer')}
  return show('phase')
 }
 if(key==='recipient'){s.carePicked=true;s.careTarget=val==='group'?'group':n;return show('phase')}
 if(key==='give'){if(!R.donate(s,n))return notify(s.deposited.includes(n)?'Bạn đã góp trong lượt này':'Ví đã hết xu');show('phase');return flyContribution(n)}
 if(key==='silence'||key==='healing'){if(R[key==='silence'?'silence':'heal'](s,n))advance();return}
 if(key==='pass'){s.story=s.muted===s.sender?'muted':'pass';if(s.phase==='emotion')s.phase='story';return advance()}
 if(key==='next')return advance()
 show(key)
})
const covers=new WeakMap()
function deckBack({cover,x,y,width}){
 sound('draw')
 const el=document.createElement('div')
 el.className='flying'
 Object.assign(el.style,{left:x+'px',top:y+'px',width:width+'px'})
 let back=covers.get(cover)
 if(!back){
  back=cover.cloneNode()
  back.getContext('2d').drawImage(cover,0,0)
  covers.set(cover,back)
 }
 el.append(back)
 shade.append(el)
 return el
}
function closeDeck(){
 if(!library||library.closing)return
 if(!idleMotion())return show()
 const album=library
 album.closing=true
 const origin=deckOrigin(album.type)
 const {x,y,width,angle,incline}=origin
 const grid=shade.querySelector('.sheets')
 grid.onscroll=null
 shade.classList.add('returning')
 const finish=()=>{if(library===album)show()}
 const lifting=shade.querySelector('.flying')?.getAnimations()[0]
 if(lifting&&lifting.currentTime<205){
  lifting.onfinish=finish
  lifting.reverse()
  return
 }
 shade.querySelector('.flying')?.remove()
 const source=grid.hidden?shade.querySelector('.inspectCard'):grid
 const r=source.getBoundingClientRect()
 const dx=r.left+r.width/2-x,dy=r.top+r.height/2-y
 const scale=Math.max(1,Math.min(r.width*.78,innerHeight*.27)/width)
 const el=deckBack(origin)
 // Fade the viewport as one layer. Only the cover travels to the pile.
 source.animate([{opacity:0,transform:'scale(.8)'}],
  {duration:145,fill:'forwards',easing:'ease-out'})
 const frames=[]
 for(let i=0;i<=12;i++){
  const u=i/12,v=1-u
  const tx=dx*v,ty=dy*v-innerHeight*.22*u*v
  frames.push({transform:`translate(-50%,-50%) translate(${tx}px,${ty}px) rotateX(${incline*u}deg) rotateZ(${-angle*u}rad) scale(${1+(scale-1)*v})`,opacity:Math.min(1,u*6)})
 }
 const flight=el.animate(frames,{duration:350,fill:'both',easing:'cubic-bezier(.32,.02,.28,1)'})
 flight.onfinish=finish
}
function openDeck(origin){
 const switching=!!library
 if(library?.closing||library?.type===origin.type&&!shade.querySelector('.sheets').hidden)return
 if(clock.update())return
 notify('')
 if(!switching){show();setDrawCue(null)}
 const {type,x,y,width,angle}=library=origin
 const total={sit:15,emo:feelings.length,ref:14,care:15}[type]
 reading=true;ui.inert=true
 document.body.classList.add('reading')
 clock.sync(s,true,clean,room)
 shade.className='stage'
 shade.dataset.step='library'
 shade.setAttribute('role','dialog')
 shade.setAttribute('aria-modal','true')
 shade.innerHTML=`<section class="album">
 <nav>${Object.keys(deckNames).map(k=>btn('browse:'+k,deckNames[k],k===type?'current':'')).join('')}</nav>
 <div class="sheets" tabindex="0">${Array.from({length:total},(_,i)=>btn('inspect:'+(i+1),card(type,i+1)+'<b>'+(i+1)+'</b>',queued[type]===i+1?'saved':'')).join('')}</div>
 <div class="preview" hidden></div>
 <div class="range"></div></section>${btn('close','×','close')}`
 const grid=shade.querySelector('.sheets'),range=shade.querySelector('.range')
 const buttons=[...grid.children]
 const update=()=>{
  const bounds=grid.getBoundingClientRect()
  const visible=buttons.filter(b=>{
   const r=b.getBoundingClientRect()
   return r.bottom>bounds.top+r.height*.15&&r.top<bounds.bottom-r.height*.15
  })
  if(visible.length)range.textContent=visible[0].textContent+' – '+visible.at(-1).textContent+' / '+total+' lá　'+(visible.at(-1)===buttons.at(-1)?'↑':'↓')
 }
 update()
 if(queued[type])buttons[queued[type]-1].scrollIntoView({block:'center'})
 if(switching||!idleMotion()){grid.onscroll=update;return}
 const el=deckBack(origin)
 const dx=innerWidth/2-x,dy=innerHeight*.51-y
 const lift=el.animate([
  {transform:`translate(-50%,-50%) rotateX(${origin.incline}deg) rotateZ(${-angle}rad)`,opacity:1},
  {transform:`translate(-50%,-50%) translate(${dx*.76}px,${dy*.76-14}px) rotateX(24deg)`,opacity:1,offset:.65},
  {transform:`translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.88)`,opacity:0}
 ],{duration:290,easing:'ease-in-out',fill:'both'})
 lift.onfinish=()=>el.remove()
 const spread=grid.animate([
  {opacity:0,transform:'translateY(1.3rem) scale(.68)'},
  {opacity:1,transform:'translateY(.15rem) scale(.97)',offset:.68},
  {opacity:1,transform:'none'}
 ],{delay:205,duration:355,fill:'backwards',easing:'cubic-bezier(.22,.7,.26,1)'})
 grid.onscroll=()=>{el.remove();spread.finish();update()}
 spread.onfinish=update
}
function inspectCard(n){
 if(!library||library.closing)return
 const grid=shade.querySelector('.sheets'),preview=shade.querySelector('.preview')
 grid.hidden=!!n;preview.hidden=!n
 shade.querySelector('.range').hidden=!!n
 preview.innerHTML=n?'<div class="inspectCard">'+card(library.type,n)+'</div><div>'+btn('inspect:0','‹ Bộ bài')+btn('reserve:'+n,queued[library.type]===n?'Bỏ chọn':'Chọn cho lần rút tới','primary')+'</div>':''
 if(n&&guideOn&&library.type==='emo')reactToCard(n,true)
 if(n)turnCard(preview.querySelector('.inspectCard'),library.type,{enter:true})
 shade.querySelectorAll('.flying').forEach(el=>el.remove())
 grid.getAnimations().forEach(a=>a.finish())
 if(n&&(network||library.type!=='emo'))preview.querySelector('.primary').replaceWith(library.type==='emo'?'Chọn khi đến lượt':'Rút ngẫu nhiên trong lượt chơi')
 if(!network&&n&&library.type==='emo'&&!R.MODES[s.mode].emotions.includes(n)){
  preview.querySelector('.primary').replaceWith('Lá này dùng trong chế độ Đầy đủ')
 }
}
shade.addEventListener('click',e=>{if(library&&e.target===shade)closeDeck()})
const fingers=new Map()
function span(){
 const [a,b]=fingers.values()
 return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
}
board.onwheel=e=>{
 if(reading||roll||e.ctrlKey)return
 e.preventDefault()
 rotateBoard(0,0,Math.exp(-e.deltaY*(e.deltaMode?.034:.00068)))
 invalidate()
}
function findItem(pointerType){
  // Resolve fine edges once at the original press, never under the moving finger.
  if(!dragged&&!orbit.item&&!orbit.tile){
   const r=pointerType==='touch'?11:6
   for(const [x,y] of [[0,r],[0,-r],[r,0],[-r,0]]){
    const near=boardHit({clientX:orbit.x+x,clientY:orbit.y+y},false,true)
    if(near?.node){orbit.item=near;break}
   }
  }
}
function pickup(){
 clearTimeout(orbit.hold)
 lift.start(orbit.item)
 dragged=true
 board.style.cursor='grabbing'
 invalidate()
}
board.oncontextmenu=e=>e.preventDefault()
board.onpointerdown=e=>{
 if(e.pointerType==='touch'&&orbit&&fingers.size===1&&!e.isPrimary){
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  board.setPointerCapture(e.pointerId)
  clearTimeout(orbit.hold);lift.release();orbit.item=null;dragged=true;return
 }
 if(!e.isPrimary||e.button!==0)return
 dragged=false
 if(roll||reading)return
 const target=boardHit(e,false,true)
 if(target==='guide')return
 const item=target?.node?target:null
 orbit={id:e.pointerId,x:e.clientX,y:e.clientY,item,tile:typeof target==='number'}
 if(!orbit.tile){
  const press=orbit
  press.hold=setTimeout(()=>{
   if(orbit!==press||dragged||reading||roll||fingers.size>1)return
   findItem(e.pointerType)
   if(press.item)pickup()
  },300)
 }
 if(e.pointerType==='touch')fingers.set(e.pointerId,orbit)
 board.setPointerCapture(e.pointerId)
}
board.onlostpointercapture=e=>{
 fingers.delete(e.pointerId)
 if(orbit?.id===e.pointerId){clearTimeout(orbit.hold);lift.release();orbit=null;fingers.clear()}
 board.style.cursor='grab'
}
board.onpointermove=e=>{
 if(fingers.size===2&&fingers.has(e.pointerId)){
  const distance=span(),finger=fingers.get(e.pointerId)
  finger.x=e.clientX;finger.y=e.clientY
  rotateBoard(0,0,span()/distance)
  invalidate();return
 }
 if(orbit?.id===e.pointerId){
  const dx=e.clientX-orbit.x,dy=e.clientY-orbit.y
  if(!dragged&&Math.hypot(dx,dy)<6)return
  clearTimeout(orbit.hold)
  findItem(e.pointerType)
  if(orbit.tile){dragged=true;return}
  if(orbit.item){
   if(!dragged)pickup()
   dragged=true;lift.move(dx,dy);invalidate()
   board.style.cursor='grabbing'
   return
  }
  dragged=true;orbit.x=e.clientX;orbit.y=e.clientY
  rotateBoard(-dx*Math.PI*2/innerWidth,dy*15/innerHeight)
  invalidate()
  board.style.cursor='grabbing'
 }else if(e.pointerType==='mouse'&&!e.buttons&&e.timeStamp-lastHover>48){
  lastHover=e.timeStamp
  board.style.cursor=!roll&&boardHit(e)!=null?'pointer':'grab'
 }
}
let lastHover=-Infinity
// Tapping a tile is for fun. An arrow shows where the guide is, until the player has opened it once.
let tapped=null,pointer=null,knowsGuide=false
function dropPointer(){clearTimeout(pointer?.timer);pointer?.remove();pointer=null}
function pointToGuide(kind){
 tapped={kind,at:performance.now()}
 const to=ui.querySelector('[data-a=rules]')?.getBoundingClientRect()
 dropPointer()
 if(knowsGuide||!to)return
 pointer=document.createElement('i')
 pointer.id='guidePointer';pointer.setAttribute('aria-hidden','true')
 pointer.innerHTML='<svg viewBox="0 0 24 30"><path d="M12 2 22 13H16V28H8V13H2Z"/></svg>'
 pointer.style.cssText='left:'+(to.left+to.width/2)+'px;top:'+to.bottom+'px;--ring:'+to.width+'px'
 document.body.append(pointer)
 pointer.timer=setTimeout(dropPointer,3200)
}
board.onclick=e=>{
 if(dragged||touchedGuide()||clean||roll||reading)return
 if(document.body.classList.contains('intro')){introStart=-Infinity;return}
 const hit=boardHit(e,true)
 if(hit==='die'&&!clock.update())return rollPair()
 if(hit==='coin'&&s.phase==='deposit')return ui.querySelector('.purse.wallet')?.focus()
 if(hit==='coin')return notify('Coin Trao Gửi · Ô '+s.position)
 if(String(hit).startsWith('seen:')){peek=hit.slice(5);return show(peek.startsWith(kinds[s.phase])?'phase':'cards')}
 if(hit==='table'||typeof hit==='string')return
 if(typeof hit==='object'){
  if(hit.type===activeDeck()&&s.phase==='care'&&!s.carePicked)return notify('Chọn bạn nhận cái ôm nhé')
  if(hit.type===activeDeck()){if(cards.includes(s.phase))return show('phase');return ui.querySelector('[data-a=next]')?.click()}
  return openDeck(hit)
 }
 if(typeof hit==='number'){
  pointToGuide(R.TILES[hit])
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const spark=document.createElement('i')
   spark.className='tileSpark'
   spark.textContent='✦  ♥  ✦'
   spark.style.left=e.clientX+'px';spark.style.top=e.clientY+'px'
   document.body.append(spark)
   spark.onanimationend=()=>spark.remove()
  }
 }
}
document.querySelector('canvas').addEventListener('guideoptions',e=>{
 $('guideTools').classList.toggle('onLeft',e.detail.x>innerWidth/2)
 if(guideOn&&!reading&&!roll&&!clean){notify('');$('guideTools').hidden=false}
})
$('motion').onchange=e=>guideAction('motion',e.target.value)
let activeMood='neutral'
$('mood').onchange=e=>{
 const value=e.target.value
 guideAction('mood',value)
 if(value==='wink'||value==='shy')e.target.value=activeMood
 else activeMood=value
}
const appearanceKey='emcoin:buddy:v1'
const skins={none:'Không đội',bunny:'Thỏ bông',bear:'Gấu nâu',bloom:'Hoa nắng',crown:'Vương miện'}
let outfit={skin:'none'}
try{
 const saved=JSON.parse(localStorage.getItem(appearanceKey))
 if(saved&&Object.hasOwn(skins,saved.skin))outfit.skin=saved.skin
}catch{}
$('styles').innerHTML=Object.entries(skins).map(([k,v])=>'<button data-skin="'+k+'">'+v+'</button>').join('')
function wear(skin,save=true){
 outfit={skin}
 guideAction('skin',skin)
 for(const b of $('styles').children)b.setAttribute('aria-pressed',String(b.dataset.skin===skin))
 if(save)try{localStorage.setItem(appearanceKey,JSON.stringify(outfit))}catch{}
}
$('buddyTabs').onclick=e=>{
 const tab=e.target.closest('button')
 if(!tab)return
 const dress=tab===$('buddyTabs').lastElementChild
 $('buddyPlay').hidden=dress
 $('wardrobe').hidden=!dress
 for(const b of $('buddyTabs').children)b.setAttribute('aria-pressed',String(b===tab))
}
$('guideTools').addEventListener('click',e=>{
 const {skin,trick}=e.target.dataset
 if(trick)guideAction('mood',trick)
 if(skin)wear(skin)
})
let lastReply=''
function reactToCard(n,silent=false){
 const mood=feelingMoods[n-1]
 if(!guideOn)return
 $('mood').value=activeMood=mood
 guideAction('mood',mood)
 if(silent)return
 const key=[s.session,s.turn].join(':')
 if(key===lastReply||$('speech'))return
 lastReply=key
 const replies={happy:'Điều gì khiến bạn mỉm cười?',trust:'Có ai bên bạn lúc ấy không?',hope:'Bạn đã mong điều gì?',wow:'Có gì khiến bạn bất ngờ thế?',sad:'Mình ở đây, cứ từ từ nhé.',angry:'Mình cùng thở chậm một chút nhé.',fear:'Bạn có thể chỉ nghe thôi nhé.',disgust:'Không thích cũng không sao.'}
 speak(replies[mood]||feelings[n-1][0])
}
const hintsShown=Object.create(null)
function buddyHint(){
 const p=s.players[s.sender],k=s.phase
 const waiting=!canAct(owner())&&!['responses','deposit'].includes(k)
 if(waiting)return s.players[owner()].name+' đang chơi. Cùng lắng nghe nhé!'
 const options={
  effect:R.route(s)[1]==='situation'?['Chạm chồng bài sáng để rút một lá.','Đọc thẻ rồi nhớ một câu chuyện nhé!']:null,
  roles:['Vai trò của bạn ở ngay dưới mặt mình đó!','Khi mọi người đã sẵn sàng, mình cùng tung xúc xắc.'],
  roll:['Chạm xúc xắc nhé, '+p.name+'!','Tung hai viên rồi cùng đếm nào!'],
  story:s.muted===p.id?['Cùng lắng nghe nhé!']:['Bạn có thể bắt đầu bằng “Mình thấy…”','Chưa muốn kể cũng không sao!'],
  connector:['Thử nói “Mình nghe bạn kể…”','Nhắc lại một điều bạn nhớ nhé!'],
  deposit:['Mỗi ví viền vàng góp được một xu.','Muốn góp thì chạm ví nhé!'],
  'journal-before':['Bạn đang thấy thế nào?','Thử ghi một điều vào nhật ký nhé!']
 }[k]
 if(options&&(k!=='deposit'||ui.querySelector('.purse:enabled'))){
  const index=hintsShown[k]||0
  hintsShown[k]=(index+1)%options.length
  return options[index]
 }
 return $('say').querySelector('b')?.textContent||'Mình cùng chơi nhé!'
}
$('speak').onclick=()=>{guideAction('mood','wave');speak(buddyHint())}
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return
 if(!$('chat').hidden)$('closeChat').click()
 else if(!$('guideTools').hidden)$('guideTools').hidden=true
 else if(library){if(!library.closing&&!shade.querySelector('.preview').hidden)inspectCard(0);else closeDeck()}
 else if(reading)show()
})
// Inactivity is only a cue to point. Never advance the turn or choose for a player.
const assist=$('autoGuide')
try{assist.checked=localStorage.getItem('emcoin:autoGuide')!=='off'}catch{}
let helpAfter=performance.now()+8000,cooldown=0,helped='',quiet=false,held=false
function postpone(){
 const now=performance.now()
 helpAfter=now+8000
 stopPoint(now/1000)
}
assist.onchange=()=>{
 postpone()
 try{localStorage.setItem('emcoin:autoGuide',assist.checked?'on':'off')}catch{}
}
board.addEventListener('guideadopt',()=>{guideOn=true;wear(outfit.skin,false)})
document.addEventListener('pointerdown',()=>{held=true;postpone()},true)
for(const type of ['pointerup','pointercancel','visibilitychange','keydown','wheel'])document.addEventListener(type,()=>{held=false;postpone()},{capture:true,passive:true})
window.addEventListener('resize',postpone)
function idleHelp(ms){
 if(ms<helpAfter||ms<cooldown)return
 helpAfter=ms+1000
 if(guidebook.isOpen||quiet||held||!assist.checked||!idleMotion()||document.hidden||reading||roll||orbit||clean||offline||!$('chat').hidden||!$('guideTools').hidden||touchedGuide()||document.querySelector('#speech'))return
 const k=s.phase,id=[s.session,s.turn,k,s.carePicked].join(':')
 if(id===helped||!canAct(owner())&&!['responses','deposit'].includes(k))return
 let target
 if(k==='roll')target='dice'
 else if(k==='deposit'){
  if(network&&s.deposited.includes(me))return
  target=network?ui.querySelector('.purse.wallet:enabled'):ui.querySelector('.purse:enabled')&&ui.querySelector('.crew')
 }else if(k==='responses'||k==='silence'||k==='healing'||k==='care'&&!s.carePicked){
  target=ui.querySelector('.crew:has(.pick)')||ui.querySelector('[data-a^="respond:"]')
 }else if(['situation','reflection','care'].includes(k))target=ui.querySelector('.choices .cta')
 else if(activeDeck())target=activeDeck()
 else if(['journal-before','roles','effect','shuffle','gate','journal-after'].includes(k))target=ui.querySelector('.choices .cta')
 if(!target||!pointGuide(target,ms/1000,outfit))return
 helped=id;cooldown=ms+22000
}
reset(5)
if(network)join()
else if(['#cards','#choose'].includes(location.hash)){
 s.phase='roll';R.roll(s,[1,1]);advance();advance()
}

const pace=createPace(level=>{
 setDetail([1,.75,.55][level])
 document.body.classList.toggle('plain',level>0)
})
if(!location.search.includes('render'))warm()
function tick(ms){
 requestAnimationFrame(tick)
 idleHelp(ms)

 const active=roll||orbit||busy()||introStart==null||ms-introStart<2350
 const idle=!active&&(!guideOn||library)&&ms>redrawUntil
 if(library?.closing||document.hidden||guidebook.isOpen&&!roll||(idle&&(reading||!idleMotion()))||ms-last<(idle?(lite?95:48):reading&&!active?48:active||!lite?pace.gap:31)){pace.skip();return}
 pace.drawn(ms)
 introStart??=intro?ms:-Infinity
 if(ms-introStart<3000&&last>=0)introStart+=Math.max(0,ms-last-96)
 const age=(ms-introStart)/1000
 if(age>=2.23&&document.body.classList.contains('intro'))document.body.classList.remove('intro')
 last=ms
 if(roll){
  roll.age=ms/1000-start
  if(roll.age>=R.timing.land&&!roll.revealed){roll.revealed=true;show()}
  if(!network&&roll.age>R.rollSeconds(roll.n)){R.roll(s,roll.dice);roll=null;R.invariant(s);show('phase')}
 }
 document.body.classList.toggle('landing',announcing())
 frame(ms/1000,s.position,roll,view,false,reading&&!library&&!shade.classList.contains('draw-card'),s.dice||lastFace,age)

}
if(!network&&location.search.includes('render')){
 window.probeBoard=(clientX,clientY)=>boardHit({clientX,clientY})
 window.renderIntro=(age,delta=0)=>{
  rotateBoard(delta)
  return frame(age,s.position,null,0,true,false,null,age)
 }
 window.renderRoll=(age,a,b,angle=0,from=0)=>{
  rotateBoard(angle)
  roll={age,dice:[a,b],n:a+b,revealed:age>=R.timing.land}
  show()
  const stats=frame(age,from,roll,0,true)
  roll=null
  return stats
 }
 window.renderShot=(t,v=0)=>reading?frame(t,s.position,null,0,true,true,s.dice):frame(t,0,t>1?{age:t-1,n:5,dice:[2,3]}:null,v,true)
}else requestAnimationFrame(tick)
