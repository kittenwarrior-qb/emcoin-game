(function(root){
'use strict';
const TILES=['start','storm','normal','lucky','hug','normal','lucky','storm','hug','rest','normal','storm','normal','lucky','hug','finish','normal','normal','lucky','storm','storm','normal','hug','lucky','random','normal','hug','lucky','normal','storm'];
const TILE={start:{name:'Khởi Hành',color:'#f6cc76',note:'Nhận 1 EmCoin. Làm đủ bốn bước.'},normal:{name:'Ô Thường',color:'#b7e3f3',note:'Nhận 1 EmCoin. Làm đủ bốn bước. Cả nhóm rút lại vai công khai.'},storm:{name:'Bão Cảm Xúc',color:'#c6b4dc',note:'Làm đủ bốn bước; Người Im Lặng chọn một bạn không nói trong lượt. EmHealth mất 1 EmCoin.'},lucky:{name:'May Mắn',color:'#f8df78',note:'Qua lượt kể, nhận 2 EmCoin. Người Chữa Lành có thể chữa giọng một bạn.'},hug:{name:'Ôm Ấp',color:'#f4bfd6',note:'Nhận 1 EmCoin. Qua lượt kể. Người Dẫn Lối rút Bí kíp tự ôm cho một bạn hoặc cả nhóm; Quản Trò thay nếu thiếu vai.'},rest:{name:'Nghỉ Chân',color:'#b0d77c',note:'Bỏ 1 EmCoin vào EmHealth và qua lượt.'},random:{name:'Ngủ Quên',color:'#9ba8d2',note:'Nhận 1 EmCoin. Quản Trò thay vai của bạn trong 3 lượt chơi; vẫn theo luồng kể.'},finish:{name:'Về Đích',color:'#f0b1cf',note:'Nhận 1 EmCoin. Kiểm tra điều kiện thắng chung. Nếu chưa đủ, tiếp tục hành trình.'}};
// What the player who rolled earns by stopping on a tile. A storm takes a coin from the fund and a rest gives one away, so they pay nothing.
const COINS={start:1,normal:1,lucky:2,hug:1,random:1,finish:1,storm:0,rest:0};
const ROLES={host:'Quản Trò',connector:'Người Kết Nối',opener:'Người Gợi Mở',guide:'Người Dẫn Lối',silencer:'Người Im Lặng',healer:'Người Chữa Lành'};
const MODES={short:{name:'Ngắn Gọn',age:'10–13 tuổi',counts:[5,6],duration:'20–30 phút',emotions:[1,2,3,4,5,6,7,8,9,12,15,18,21,24,27,30]},full:{name:'Đầy Đủ',age:'13 tuổi trở lên',counts:[7,8,9,10],duration:'60 phút',emotions:Array.from({length:32},(_,i)=>i+1)}};
const NAMES=['Minh','An','Linh','Hà','Nam','Vy','Khang','Ngọc','Phúc','Mai'];
function roleDeck(n){return ['host','connector','opener','guide','silencer',...(n>=6?['healer']:[]),...(n>=7?['connector']:[]),...(n>=8?['silencer']:[]),...(n>=9?['opener']:[]),...(n>=10?['guide']:[])].slice(0,n);}
function mix(items){
 for(let i=items.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[items[i],items[j]]=[items[j],items[i]]
 }
 return items
}
function draw(s,deck){
 const size={situation:15,reflection:14,care:15}[deck]
 if(!size)throw Error('Bộ thẻ không hợp lệ')
 if(!s.decks[deck]?.length)s.decks[deck]=mix(Array.from({length:size},(_,i)=>i+1))
 return s.decks[deck].shift()
}
function create(mode='short',count=5){if(!MODES[mode]||!MODES[mode].counts.includes(count))throw Error('Số người không hợp chế độ');const roles=mix(roleDeck(count));return {version:'print/v3-2d6',decks:{},dice:null,mode,count,phase:'setup',players:NAMES.slice(0,count).map((name,i)=>({id:i,name,role:roles[i],wallet:1,donated:0})),sender:1,turn:1,position:0,die:null,tile:null,health:0,target:3*count,minted:count,stormLoss:0,commonInHealth:false,muted:null,healed:null,hostOverride:null,roleOverrides:[],chosenTarget:null,situation:null,emotions:[],reflection:null,care:null,carePicked:false,careTarget:'group',story:'pending',responded:[],deposited:[],restPaid:false,effectDone:false,roleRevealed:false,roleShuffleDone:false,careDone:false,healingDone:false,reflected:false,journals:{before:{},after:{}},journalDone:false,endRequested:false,history:[],events:[],finished:false,sourceNotes:[],lastResolution:null};}
function clone(s){return JSON.parse(JSON.stringify(s));}function host(s){return s.players.find(p=>p.role==='host')?.id??0;}function actor(s,role){
 const eligible=p=>!['connector','opener'].includes(role)||(p.id!==s.sender&&p.id!==s.muted)
 const available=p=>eligible(p)&&!s.roleOverrides.some(o=>o.player===p.id&&o.remaining>0)
 return (s.players.find(p=>p.role===role&&available(p))||s.players.find(p=>p.role==='host'&&eligible(p))||s.players.find(eligible)).id
}
function log(s,text,kind='info'){s.events.push({turn:s.turn,phase:s.phase,text,kind});}
function award(s,i,n,reason){s.players[i].wallet+=n;s.minted+=n;log(s,`${s.players[i].name} nhận ${n} EmCoin · ${reason}`,'coin');}
function donate(s,i,mandatory=false){const p=s.players[i];if(s.finished||!p||p.wallet<1||s.deposited.includes(i))return false;if(mandatory?(s.tile!=='rest'||s.phase!=='effect'||i!==s.sender):s.phase!=='deposit')return false;p.wallet--;p.donated++;s.health++;if(!s.deposited.includes(i))s.deposited.push(i);log(s,`${p.name} bỏ 1 EmCoin vào EmHealth${mandatory?' · ô Nghỉ Chân':''}`,'coin');return true;}
function roll(s,pair){
 if(s.phase!=='roll'||s.die!==null||!Array.isArray(pair)||pair.length!==2)return false
 const [a,b]=pair
 if(![a,b].every(n=>Number.isInteger(n)&&n>=1&&n<=6))return false
 s.dice=[a,b];s.die=a+b;s.position=(s.position+s.die)%TILES.length;s.tile=TILES[s.position]
 log(s,s.players[s.sender].name+' tung '+a+' + '+b+' = '+s.die+' · Ô '+s.position,'move')
 s.phase='effect';resolve(s);return true
}
function resolve(s){if(s.effectDone||s.phase!=='effect')return;s.effectDone=true;const t=s.tile;if(COINS[t])award(s,s.sender,COINS[t],'ô '+TILE[t].name);if(t==='storm'){const loss=Math.min(1,s.health);s.lastLoss=loss;s.health-=loss;s.stormLoss+=loss;log(s,loss?'Bão Cảm Xúc: EmHealth mất 1 EmCoin.':'Bão Cảm Xúc: EmHealth đang 0, giữ ở 0; không âm.','storm');if(!s.players.some(p=>p.role==='silencer'))log(s,'Không có Người Im Lặng trong nhóm; không chọn mục tiêu cấm nói.');}if(t==='rest'){s.restPaid=donate(s,s.sender,true);if(!s.restPaid)log(s,'Không còn EmCoin cá nhân: không trừ âm; vẫn qua lượt ở Nghỉ Chân.');}if(t==='random'){s.roleOverrides=(s.roleOverrides||[]).filter(o=>o.player!==s.sender);s.roleOverrides.push({player:s.sender,remaining:3});s.hostOverride={host:host(s),player:s.sender,role:s.players[s.sender].role,remaining:3};log(s,`${s.players[host(s)].name} thay vai ${ROLES[s.players[s.sender].role]} của ${s.players[s.sender].name} trong 3 lượt, tính từ lượt này.`);}s.lastResolution=TILE[t].note;}
function silence(s,id){if(s.phase!=='silence'||s.muted!==null||id===actor(s,'silencer')||s.tile!=='storm'||!s.players[id]||!s.players.some(p=>p.role==='silencer'))return false;s.muted=id;log(s,`${s.players[id].name} được Người Im Lặng chọn; không nói trong lượt ${s.turn}.`);return true;}
function heal(s,id){if(s.phase!=='healing'||s.healingDone||s.tile!=='lucky'||!s.players.some(p=>p.role==='healer')||id!==null&&!s.players[id])return false;s.healed=id;s.healingDone=true;if(id===s.muted)s.muted=null;log(s,id===null?'Người Chữa Lành chọn không chữa.':`${s.players[id].name} được chữa giọng.`);return true;}
function route(s){if(['lucky','hug','rest'].includes(s.tile))return ['effect',...(s.tile==='lucky'&&s.players.some(p=>p.role==='healer')?['healing']:[]),...(s.tile==='hug'?['care']:[]),'deposit'];return ['effect',...(s.tile==='storm'&&s.players.some(p=>p.role==='silencer')?['silence']:[]),...(s.tile==='finish'?['gate']:[]),'situation','emotion','story','connector','reflection','responses','deposit',...(s.tile==='normal'?['shuffle']:[])];}
function shuffle(s){if(s.phase!=='shuffle'||s.roleShuffleDone)return;s.roleShuffleDone=true;const roles=mix(s.players.map(p=>p.role));s.players.forEach((p,i)=>p.role=roles[i]);log(s,'Ô Thường: cả nhóm úp vai rồi rút lại công khai.','roles');}
function readyToWin(s){return s.players.every(p=>p.wallet===0)&&s.health>=s.target;}
function conclude(s){if(!s.endRequested||s.phase!=='journal-after'||!readyToWin(s)||s.commonInHealth)return false;closeRound(s);s.commonInHealth=true;s.finished=true;s.phase='finish';log(s,'Cả nhóm chỉ còn Coin Trao Gửi và cùng thả vào EmHealth. Đủ mục tiêu chung.','finish');return true;}
function closeRound(s){const existing=s.history.find(h=>h.turn===s.turn);if(existing){existing.journals=clone(s.journals);return;}s.history.push({turn:s.turn,sender:s.sender,position:s.position,dice:s.dice,die:s.die,tile:s.tile,health:s.health,wallets:s.players.map(p=>p.wallet),situation:s.situation,emotions:[...s.emotions],muted:s.muted,care:s.care,careTarget:s.careTarget,reflection:s.reflection,responded:[...s.responded],story:s.story,journals:clone(s.journals)});log(s,'Khép lượt. EmCoin và vị trí Coin Trao Gửi được giữ nguyên; không cấp lại.');}
function newTurn(s){closeRound(s);s.roleOverrides=(s.roleOverrides||[]).map(o=>({...o,remaining:o.remaining-1})).filter(o=>o.remaining>0);const latest=s.roleOverrides.at(-1);s.hostOverride=latest?{host:host(s),player:latest.player,role:s.players[latest.player].role,remaining:latest.remaining}:null;s.journals={before:{},after:{}};s.sender=(s.sender+1)%s.count;s.turn++;Object.assign(s,{phase:'roll',dice:null,die:null,tile:null,muted:null,healed:null,chosenTarget:null,situation:null,emotions:[],reflection:null,care:null,carePicked:false,careTarget:'group',story:'pending',responded:[],deposited:[],restPaid:false,effectDone:false,roleShuffleDone:false,careDone:false,healingDone:false,reflected:false,journalDone:false});}
function setScenario(s,tile){const positions={storm:1,normal:2,lucky:3,hug:4,rest:9,random:24,start:0,finish:15};const position=positions[tile];if(position===undefined)throw Error('Ô mẫu không hợp lệ');s.phase='roll';s.position=(position-2+30)%30;s.die=null;s.tile=null;s.effectDone=false;log(s,'Điểm bắt đầu kịch bản mẫu: ô '+s.position+'. Chỉ có một quân chung.','scenario');return s;}
function next(s){if(s.finished)return s.phase;if(s.phase==='setup'){s.phase='journal-before';return s.phase;}if(s.phase==='journal-before'){s.journalDone=true;s.phase=s.turn===1?'roles':'roll';return s.phase;}if(s.phase==='roles'){s.roleRevealed=true;s.phase='roll';return s.phase;}if(s.phase==='roll')return s.phase;if(s.phase==='journal-after'){if(s.endRequested&&readyToWin(s))conclude(s);else newTurn(s);return s.phase;}if(s.phase==='gate'&&readyToWin(s)){s.endRequested=true;s.phase='journal-after';return s.phase;}if(s.phase==='deposit'&&readyToWin(s)){s.phase='gate';return s.phase;}
if(s.phase==='silence'&&s.muted===null)return s.phase;if(s.phase==='healing'&&!s.healingDone)heal(s,null);if(s.phase==='connector'){const i=actor(s,'connector');if(i!==s.sender&&!s.responded.includes(i))s.responded.push(i);}if(s.phase==='situation'&&s.situation===null)s.situation=draw(s,'situation');if(s.phase==='emotion'&&(!s.emotions.length||new Set(s.emotions).size!==s.emotions.length||s.emotions.some(n=>!MODES[s.mode].emotions.includes(n))))return s.phase;if(s.phase==='story'&&s.story==='pending')s.story=s.muted===s.sender?'muted':'shared';if(s.phase==='reflection'){if(s.reflection===null)s.reflection=draw(s,'reflection');s.reflected=true;}if(s.phase==='care'){if(s.care===null)s.care=draw(s,'care');s.careDone=true;}
const r=route(s);const index=r.indexOf(s.phase);s.phase=r[index+1]||'journal-after';if(s.phase==='journal-after')s.endRequested=false
 if(['situation','reflection','care'].includes(s.phase)&&s[s.phase]===null)s[s.phase]=draw(s,s.phase)
 if(s.phase==='story'&&s.sender===s.muted)s.story='muted'
 if(s.phase==='shuffle')shuffle(s)
 return s.phase;}
function invariant(s){if(s.players.some(p=>p.wallet<0)||s.health<0)throw Error('Số Coin âm');const total=s.players.reduce((sum,p)=>sum+p.wallet,0)+s.health+s.stormLoss;if(total!==s.minted)throw Error('Coin không bảo toàn');if(s.commonInHealth&&!s.finished)throw Error('Coin chung kết thúc sai');return true;}
function prepareFinale(mode='short',n=5){
 const s=create(mode,n);s.phase='roll'
 for(let turn=0;turn<100;turn++){
  // Two coins cannot leave a wallet in one turn, so the last coins come from a tile that pays one.
  const wanted=s.health+s.players.reduce((sum,p)=>sum+p.wallet,0)+2<s.target?'lucky':'hug'
  const total=Array.from({length:11},(_,i)=>i+2).find(d=>TILES[(s.position+d)%30]===wanted)
  if(!total)throw Error('Không tới ô '+TILE[wanted].name)
  const a=Math.min(total-1,6)
  roll(s,[a,total-a])
  while(s.phase!=='deposit')next(s)
  s.players.forEach(p=>donate(s,p.id))
  next(s);invariant(s)
  if(s.phase==='gate')return s
  while(s.phase!=='roll')next(s)
 }
 throw Error('Chưa đạt mục tiêu')
}
function owner(s,hostId=0){
 const role={silence:'silencer',care:'guide',healing:'healer',connector:'connector',reflection:'opener'}[s.phase]
 if(role)return actor(s,role)
 return ['effect','roll','situation','emotion','story'].includes(s.phase)?s.sender:hostId
}
function timed(s){
 return ['situation','emotion','story','connector','reflection','responses','deposit','healing'].includes(s.phase)||s.phase==='care'&&s.carePicked
}
const timing=Object.freeze({land:1.24,walk:3.64,step:.24})
const rollSeconds=n=>timing.walk+timing.step*n+.35
const api={NAMES,COINS,timing,rollSeconds,owner,timed,TILES,TILE,ROLES,MODES,draw,create,clone,host,actor,roll,resolve,donate,silence,heal,route,next,newTurn,shuffle,readyToWin,conclude,invariant,setScenario,prepareFinale,log};root.EmCoinRules=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
