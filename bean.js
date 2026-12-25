import * as T from 'three'
// The little bean guide. Poses only name targets; springs carry every joint there, so moves
// overshoot, settle and blend into each other from any moment.
const {sin,cos,abs,PI,min,max}=Math
const ease=T.MathUtils.smoothstep,ink='#403481'
const REST={
 y:0,squash:0,lean:0,pitch:0,turn:0,shake:0,tilt:0,nod:0,look:0,droop:0,
 lx:-.64,ly:.47,lz:.1,lr:0,rx:.64,ry:.47,rz:.1,rr:0,
 flx:-.21,fly:.13,flz:.05,flr:0,frx:.21,fry:.13,frz:.05,frr:0,
 // face
 eyeL:1,eyeR:1,wide:1,arc:0,gx:0,gy:0,brow:0,browY:0,browA:0,smile:1,open:0,mouth:1,wave:0,blush:1,tear:0,sweat:0
}
const FACE=new Set(['eyeL','eyeR','wide','arc','gx','gy','brow','browY','browA','smile','open','mouth','wave','blush','tear','sweat'])
const faceKeys=Object.keys(REST).filter(k=>FACE.has(k))
const FEET=new Set(['flx','fly','flz','flr','frx','fry','frz','frr'])
const hop=(t,rate)=>abs(sin(t*PI*rate))
// Each clip: seconds, then the pose at time t. Angles in radians, distances in body units.
const palette={angry:'#e93c59',anticipation:'#f5a449',joy:'#f6ec80',trust:'#c7df9c',fear:'#73c06f',surprise:'#a5d8d4',sadness:'#c7cae2',disgust:'#e4aacb'}
const neutral=new T.Color('#59debd')
// A single atlas is painted once. Each flame bends more at the tip than the base.
function makeAura(parent){
 const atlas=document.createElement('canvas')
 atlas.width=512;atlas.height=256
 const c=atlas.getContext('2d')
 const halo=c.createRadialGradient(126,154,6,126,154,124)
 halo.addColorStop(0,'#ffdf49cc');halo.addColorStop(.55,'#ff803a88');halo.addColorStop(1,'#ff5a2600')
 c.fillStyle=halo;c.fillRect(0,0,256,256)
 const flame=new Path2D('M123 230 C45 228 27 157 63 114 Q69 105 71 121 Q74 139 87 140 C76 93 148 74 127 23 Q124 14 138 20 C185 45 159 93 182 112 Q191 120 193 93 C235 183 194 229 123 230Z')
 const g=c.createLinearGradient(0,25,0,217)
 g.addColorStop(0,'#ff515a');g.addColorStop(.54,'#ff7832');g.addColorStop(1,'#ffc434')
 c.fillStyle=g;c.fill(flame)
 c.fillStyle='#ffe357'
 c.fill(new Path2D('M126 222 C64 216 70 163 91 147 Q99 176 113 145 C119 129 145 120 142 90 C176 115 152 142 173 158 Q181 164 181 144 C203 184 175 224 126 222Z'))
 c.fillStyle='#fff6aa'
 c.fill(new Path2D('M132 215 C98 213 102 183 132 156 Q154 181 154 193 Q153 214 132 215Z'))
 c.translate(384,128)
 const glow=c.createRadialGradient(0,0,8,0,0,121)
 glow.addColorStop(0,'#ffdf76ff');glow.addColorStop(1,'#ffe55000')
 c.fillStyle=glow;c.fillRect(-125,-125,250,250)
 c.beginPath();c.moveTo(0,-102)
 for(const [x,y] of [[91,0],[0,102],[-91,0],[0,-102]])c.quadraticCurveTo(0,0,x,y)
 c.fillStyle='#fffce3';c.strokeStyle='#ffd14a';c.lineWidth=11;c.stroke();c.fill()
 const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace
 const geo=new T.BufferGeometry(),count=14,rows=6,stride=(rows+1)*2
 const pos=new T.BufferAttribute(new Float32Array(count*stride*3),3)
 const uv=new T.BufferAttribute(new Float32Array(count*stride*2),2),indices=[]
 for(let j=0;j<count;j++)for(let i=0;i<rows;i++){
  const k=j*stride+i*2
  indices.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 geo.setIndex(indices);geo.setAttribute('position',pos);geo.setAttribute('uv',uv)
 pos.setUsage(T.DynamicDrawUsage)
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
 const fx=new T.Mesh(geo,mat)
 parent.add(fx);fx.frustumCulled=false;fx.raycast=()=>{}
 let lastKind
 return (kind,t,intensity,view,y)=>{
  fx.visible=intensity>.01
  if(!fx.visible)return
  const fire=kind==='angry'
  if(lastKind!==kind){
   lastKind=kind
   for(let j=0;j<count;j++)for(let i=0;i<stride;i++)
    uv.setXY(j*stride+i,((i%2)+(fire&&j<8?0:1))*.5,Math.floor(i/2)/rows)
   uv.needsUpdate=true
  }
  mat.opacity=intensity
  fx.rotation.y=view;fx.position.y=y
  for(let j=0;j<count;j++){
   const side=j%2?1:-1,i=j>>1,seed=j*2.399,life=(t*(.77+.06*(j%4))+j*.38197)%1
   const flick=sin(t*6.4+seed),flame=fire&&j<8
   const r=flame?.51+.085*i:.7+life*.31
   const a=flame?0:seed+side*t*.36
   const x=flame?side*(.38+.21*sin(i*1.06)+.04*flick):fire?side*(.55+life*.26+.08*flick):cos(a)*r
   const base=flame?.06+.146*i:fire?.59+life*1.04:.67+sin(a)*r+.12*life
   const w=intensity*(flame?.58+.05*flick:(fire?.135:.285)*sin(PI*life))
   const h=flame?intensity*(.83+.18*flick+.095*cos(t*10+seed)+i*.048):w
   for(let k=0;k<=rows;k++){
    const u=k/rows,v=j*stride+k*2
    const drift=flame?u*u*(.13*sin(t*7-3*u+seed)-side*.11):0
    const cy=base+(flame?u:u-.5)*h
    pos.setXYZ(v,x+drift-w*.5,cy,-.32)
    pos.setXYZ(v+1,x+drift+w*.5,cy,-.32)
   }
  }
  pos.needsUpdate=true
 }
}
const CLIPS={
 wink:[1.65,t=>({eyeL:t>.22&&t<1.25?0:1,tilt:-.19,smile:1.5,blush:1.85,rx:.61,ry:1.01,rz:.38,rr:.6,lean:.1})],
 shy:[2.5,t=>({lx:-.135,rx:.135,ly:.49,ry:.49,lz:.55,rz:.55,look:.23*sin(t*3),gy:.8,nod:.17,blush:2.2,smile:.75,tilt:.14})],
 clap:[1.85,t=>{const d=.29+.23*cos(16*t);return {lx:-d,rx:d,ly:.51,ry:.51,lz:.61,rz:.61,arc:1,open:.5,smile:1.35,squash:.058*sin(16*t),y:.06*hop(t,2.5)}}],
 dance:[2.7,t=>{const s=sin(t*8);return {lean:.23*s,tilt:-.27*s,turn:.36*s,y:.16*hop(t,2.55),ly:.82+.38*s,ry:.82-.38*s,fly:.13+.18*max(0,s),fry:.13-.18*min(0,s),arc:1,open:.7,smile:1.4}}],

 wave:[2.6,t=>({rx:.78+.13*sin(t*13),ry:1.12,rz:.22,rr:-.5*sin(t*13),lx:-.6,ly:.4,lean:-.1,tilt:-.12,y:.07*hop(t,1.5),arc:t>.9&&t<1.9?1:0,open:.55,smile:1.3})],
 jump:[1.25,t=>t<.17?{squash:-.3,ly:.3,ry:.3,lz:-.15,rz:-.15,open:.1,eyeL:.6,eyeR:.6}
  :t<.72?{y:.95*sin(PI*(t-.17)/.55),squash:.16,turn:2*PI*ease(t,.2,.68),lx:-.72,rx:.72,ly:1.1,ry:1.1,fly:.04,fry:.04,flr:.5,frr:.5,arc:1,open:1,smile:1.4}
  :t<.9?{turn:2*PI,squash:-.26,lx:-.8,rx:.8,ly:.35,ry:.35,arc:1,open:.8,smile:1.4}:{turn:2*PI,open:.4,smile:1.3}],
 joy:[3.75,t=>{
  const leap=(start,len)=>{const u=min(1,max(0,(t-start)/len));return 4*u*(1-u)}
  const small=leap(.27,.52),big=leap(1.13,.81),skip=leap(2.14,.39)
  const h=small*.43+big*.81+skip*.2
  const press=leap(.035,.235)*.19+leap(.77,.35)*.26+leap(1.93,.21)*.23+leap(2.52,.24)*.095
  const raise=u=>ease(u,.16,.48)-ease(u,.65,.94)+ease(u,1.01,1.37)-ease(u,1.79,2.23)+.57*leap(2.18,.66)
  const l=raise(t-.083),r=raise(t+.04),s=sin(t*5.5)
  const giggle=sin(t*15)*ease(t,2.55,2.8)*(1-ease(t,3.28,3.72))
  return {y:h,squash:.18*h-press+.045*giggle,turn:.41*s,lean:.18*sin(t*5.2),tilt:-.24*sin(t*5.2-.54),
   nod:-.16*h+.58*press+.07*giggle,lx:-.57-.17*l,rx:.59+.14*r,ly:.39+.81*l,ry:.43+.87*r,
   lz:.19+.14*big,rz:.2+.09*small,lr:.73*l,rr:-.71*r,fly:.13+.2*big,fry:.13+.13*small,flr:.45*big,frr:-.56*small,
   flx:-.21-.22*big,frx:.21+.16*big,arc:min(1,small*2+big*2+skip+ease(t,2.62,2.97)),wide:1.08,
   open:.28+.76*h+.13*s+.18*giggle,smile:1.26+.38*h,mouth:1+.22*h,blush:1.7,droop:-.32*h+.8*press}
 }],
 trust:[3.4,t=>({lx:-.13,ly:.44,lz:.53,lr:.3,rx:.74+.09*sin(t*9),ry:.98,rz:.25,rr:-.35*sin(t*9),lean:.08*sin(t*2.2),tilt:.16,nod:.09*sin(t*4.4),eyeL:t>1&&t<1.75?.06:1,smile:1.35,blush:1.5,look:.12})],
 anticipation:[3.4,t=>{const b=hop(t,3.1)
  return {lx:-.13-.03*sin(t*9),rx:.13+.03*sin(t*9),ly:.42,ry:.42,lz:.55,rz:.55,y:.09*b,squash:.07*b-.03,lean:.13*sin(t*3.2),nod:-.12,wide:1.18,gy:-.5,gx:.35*sin(t*3.2),open:.5,smile:1.35,mouth:.9,blush:1.4,droop:-.2}}],
 fear:[3.6,t=>{const peek=sin(t*2.6)
  return {squash:-.12,shake:.022*sin(t*62),lx:-.16,rx:.16,ly:.35,ry:.35,lz:.56,rz:.56,flx:-.14,frx:.14,flr:.15,frr:.15,look:.5*peek,gx:.9*peek,pitch:-.09,nod:.05,wide:1.12,brow:-1,browA:1,browY:.25,smile:-.5,mouth:.72,wave:1,blush:.3,sweat:1,droop:.75}}],
 surprise:[3,t=>{const up=t<.45?sin(PI*t/.45):0
  return {y:.5*up,squash:t<.5?.18:t<.65?-.16:.05,pitch:-.17,lx:-.47,rx:.47,ly:.62,ry:.62,lz:.43,rz:.43,fly:.13,flz:.05,frz:t>.45?-.12:.05,wide:1.35,open:1,smile:0,mouth:.62,browA:1,browY:1,blush:.8,droop:-.5}}],
 sadness:[4.6,t=>{
  const bow=ease(t,0,.82)*(1-.52*ease(t,3.1,4.5)),wipe=ease(t,1.1,1.58)*(1-ease(t,2.38,2.92))
  const sob=sin(t*15)*wipe,sigh=sin(3*t)
  return {squash:-.14*bow+.025*sigh+.02*sob,pitch:.115*bow,nod:.215*bow+.035*sob,tilt:.14*sin(1.45*t),lean:-.09*bow,
   lx:-.48,ly:.22+.04*sigh,lz:.19,rx:.51-.29*wipe+.06*sob,ry:.22+.49*wipe,rz:.16+.45*wipe,frz:.09+.08*sigh,
   eyeL:.76-.37*bow,eyeR:.72-.65*wipe,gy:.85,brow:-1,browA:1,smile:-1.17,mouth:.78,blush:.48,tear:bow,droop:1.05*bow}
 }],
 angry:[3.9,t=>{
  const heat=ease(t,.1,.48)*(1-ease(t,2.8,3.86)),beat=sin(t*8.5+.67*sin(4*t))*heat
  const stamp=max(0,1-abs(beat)*3)*heat
  return {pitch:.17*heat,squash:-.18*stamp+.07*abs(beat),shake:.025*sin(t*33)*heat,
   lx:-.65,rx:.65,ly:.56-.29*beat,ry:.56+.29*beat,lz:.31,rz:.31,fly:.13+.32*max(0,beat),fry:.13+.32*max(0,-beat),
   lean:.155*beat,tilt:-.08*beat,nod:.12*stamp,eyeL:.79,eyeR:.79,brow:1,browA:1,browY:-.35,smile:-1.12,open:.09+.27*stamp+.16*heat*(1+sin(5*t)),mouth:.87+.12*beat,blush:2,droop:-.62}
 }],
 disgust:[3.4,t=>({turn:-.39,lean:.13,pitch:-.1,look:-.2+.13*sin(t*8)*ease(t,.5,.8),rx:.66+.1*sin(t*7),ry:.5,rz:.42,rr:.5,lx:-.6,ly:.5,lz:.02,eyeL:.4,eyeR:.3,gx:.8,brow:.45,browA:1,smile:-.75,mouth:.85,wave:.8,blush:.35,droop:.35})],
}
// One-shot board reactions. The third field tints the body only for this clip.
// Keep the player's chosen mood, wardrobe and motion intact.
const pulse=(t,start,len)=>sin(PI*min(1,max(0,(t-start)/len)))**2
const landings={
 lucky:[1.95,t=>{
  const jump=CLIPS.joy[1](t*1.49)
  jump.arc=1;jump.open=.44+.49*jump.y;jump.blush=1.8
  return jump
 },palette.joy],
 storm:[1.86,t=>{
  const up=sin(PI*min(1,t/.45)),flinch=pulse(t,.36,.32),shiver=pulse(t,.36,1.35)
  const arms=ease(t,.21,.54)
  return {y:.57*up,squash:.18*up-.23*flinch-.08*arms,pitch:-.18*up+.085*arms,tilt:.13*sin(6*t),
   wide:1.36-.22*arms,eyeL:1-.93*flinch,eyeR:1-.93*flinch,brow:-1,browA:1,browY:.62,sweat:arms,
   gx:.75*sin(6*t)*shiver,look:.31*sin(6*t)*shiver,shake:.03*sin(36*t)*shiver,
   smile:-.45*arms,open:.86-.68*arms,mouth:.76,wave:arms,
   lx:-.72+.55*arms,rx:.72-.55*arms,ly:.64+.44*up,ry:.64+.44*up,lz:.2+.36*arms,rz:.2+.36*arms}
 },palette.fear],
 hug:[1.95,t=>{
  const arms=ease(t,.21,.68)*(1-ease(t,1.49,1.94)),sway=sin(5*t)*arms
  return {arc:1,blush:2,tilt:.22*sway,nod:.15*arms,lean:-.13*sway,smile:1.45,open:.26,
   squash:-.1*arms,lx:-.79+.67*arms,rx:.79-.67*arms,ly:.68-.13*arms,ry:.7-.19*arms,lz:.13+.47*arms,rz:.13+.47*arms}
 },'#ff94b5'],
 rest:[1.88,t=>{
  const breath=pulse(t,.04,1.67)
  return {eyeL:.06,eyeR:.06,tilt:.1,nod:.14-.34*breath,squash:.13*breath-.055,smile:1.12,
   open:.32*pulse(t,.85,.76),ly:.31+.36*breath,ry:.31+.36*breath,lx:-.6-.18*breath,rx:.6+.18*breath}
 },palette.trust],
 random:[2,t=>{
  const yawn=pulse(t,.12,1.18),wake=pulse(t,1.39,.48)
  return {eyeL:.06+wake,eyeR:.06+wake,smile:.1,open:.83*yawn+.28*wake,mouth:.7,
   tilt:.29*sin(2.8*t),nod:.24-.42*yawn-.3*wake,squash:-.1+.14*wake,rx:.58-.4*yawn,ry:.35+.28*yawn,rz:.12+.51*yawn,ly:.29}
 },'#a6a6ef'],
 start:[1.48,t=>({...CLIPS.wave[1](t),arc:1,open:.44,tilt:-.15,fly:.13+.18*pulse(t,0,.62)}),'#ffb178'],
 normal:[1.32,t=>{
  const nod=pulse(t,.04,.55)+.65*pulse(t,.58,.54)
  return {nod:.255*nod,tilt:-.1,eyeL:1-.98*pulse(t,.38,.64),smile:1.4,open:.24,rx:.42,ry:.52,rz:.45,squash:-.08*nod}
 },'#76dbe8'],
 finish:[1.96,t=>{
  const cheer=ease(t,.91,1.25),up=pulse(t,1, .69)
  return {...CLIPS.clap[1](t),lx:-.29-.45*cheer+.22*cos(16*t)*(1-cheer),rx:.29+.45*cheer-.22*cos(16*t)*(1-cheer),
   ly:.55+.67*cheer,ry:.55+.67*cheer,lz:.61-.4*cheer,rz:.61-.4*cheer,y:.49*up,open:.48+.38*up,tilt:.12*sin(5*t)}
 },'#ff987b']
}
for(const [kind,clip] of Object.entries(landings))CLIPS['land:'+kind]=clip

// Talking: raise a hand to make a point, change gesture every few words, bob with each syllable.
const GESTURES=[
 {rx:.76,ry:1.08,rz:.3,rr:-.25,lx:-.6,ly:.44,lz:.24,tilt:-.07},
 {lx:-.72,rx:.72,ly:.98,ry:.98,lz:.36,rz:.36,lr:.3,rr:-.3},
 {lx:-.76,ly:1.08,lz:.3,lr:.25,rx:.6,ry:.44,rz:.24,tilt:.07},
 {lx:-.5,rx:.74,ly:.62,ry:1.02,lz:.5,rz:.34,rr:-.3,lean:.05}
]
function talkPose(t,lips){
 const g=GESTURES[Math.floor(max(0,lips.index)/4)%GESTURES.length],beat=lips.open
 return {...g,ly:g.ly+.09*beat*(g.ly>.8?1:.4),ry:g.ry+.09*beat*(g.ry>.8?1:.4),squash:.035*beat,nod:-.05*beat,look:.12*sin(t*1.6),gx:.15*sin(t*1.6),gy:0}
}
// Speed in board units per second, step length, toe clearance and body lift.
const gaits={
 neutral:[1.22,.49,.18,.053], joy:[1.74,.56,.29,.205], angry:[.76,.45,.255,.043],
 sadness:[.60,.365,.09,.028],fear:[1.05,.285,.12,.037],anticipation:[1.42,.41,.205,.102],
 trust:[1.13,.485,.16,.067],surprise:[1.25,.48,.25,.12],disgust:[.85,.39,.14,.045],
}
function gaitPose(a,phase,gait,mood){
 const [,length,high,lift]=gait
 const u=phase%1,v=(phase+.5)%1
 // Each foot travels backwards at ground speed for the planted half of a stride.
 const z=q=>length*(q<.5?.5-2*q:ease(q,.5,1)-.5)
 const foot=q=>q<.5?0:max(0,sin((q-.5)*PI*2))**1.4
 const l=foot(u),r=foot(v),s=cos(2*PI*u),up=l+r
 const height=lift*up*(mood==='joy'?.86+.27*s:1)
 Object.assign(a,{y:height,squash:.065*up-.04,lean:.11*sin(2*PI*u),pitch:.06,tilt:-.079*sin(2*PI*u-.37),look:0,gx:0,gy:0,
  flz:.05+z(u),frz:.05+z(v),fly:.13+high*l-min(.07,height),fry:.13+high*r-min(.07,height),
  flr:l*.49*s,frr:-r*.49*s,lz:.14-.28*s,rz:.14+.28*s,ly:.47+.06*s,ry:.47-.06*s})
}
function attitude(a,m,t,p,walking){
 const step=sin(p*2*PI),rock=sin(2.65*t),b=walking?step:rock
 switch(m){
  case 'joy':{
   const syllable=(t*2.74)%4,la=syllable<3?sin(PI*(syllable%1))**2:0
   Object.assign(a,{arc:walking?1:.56+.44*rock,smile:1.36,blush:1.56,open:walking?.13+.8*la:.25+.17*rock,mouth:1.21-.13*la,
    tilt:.16*b,nod:-.12+.08*la,droop:-.24})
   if(walking)Object.assign(a,{lx:-.75,rx:.75,ly:.65+.245*b,ry:.65-.245*b,lr:.55*b,rr:-.55*b,lean:-.17*b})
   break
  }
  case 'angry':
   Object.assign(a,{eyeL:.76,eyeR:.76,brow:1,browA:1,browY:-.3,smile:-1.18,mouth:.9,blush:2,pitch:.18,nod:.075+.045*b,
    droop:-.42,ly:.39+.13*b,ry:.39-.13*b,lx:-.65,rx:.65,lean:.14*b,squash:a.squash-.055*abs(b)})
   break
  case 'sadness':
   Object.assign(a,{nod:.21+.055*rock,pitch:.11,tilt:.11*b,eyeL:.65,eyeR:.65,gy:.66,smile:-1.1,brow:-.94,browA:1,tear:.82,droop:1.12,
    lx:-.53,rx:.53,ly:.26+.028*b,ry:.26-.028*b,lz:.12-.08*b,rz:.12+.08*b,squash:a.squash-.082})
   break
  case 'fear':
   Object.assign(a,{look:.51*rock,gx:rock,wide:1.11,sweat:1,shake:.018*sin(35*t),brow:-1,browA:1,smile:-.56,wave:.82,droop:.87,
    lx:-.15,rx:.15,lz:.55,rz:.55,ly:.51,ry:.51,squash:a.squash-.12})
   break
  case 'anticipation':
   Object.assign(a,{lx:-.15,rx:.15,lz:.56,rz:.56,ly:.48+.06*b,ry:.48+.06*b,wide:1.19,gy:-.42,smile:1.23,open:.38,nod:-.13,droop:-.19})
   break
  case 'trust':Object.assign(a,{lx:-.14,lz:.54,ly:.46,tilt:.16,nod:.095*b,smile:1.35,blush:1.55});break
  case 'surprise':Object.assign(a,{pitch:-.12,lx:-.5,rx:.5,ly:.77+.09*b,ry:.77-.09*b,lz:.44,rz:.44,wide:1.31,smile:0,open:.62+.18*rock,mouth:.79,browA:1,browY:.85});break
  case 'disgust':Object.assign(a,{tilt:-.17,look:-.46,rx:.66,rz:.49,ry:.6+.11*b,eyeL:.46,eyeR:.35,gx:.72,smile:-.67,wave:.73,pitch:-.11});break
 }
}

export function createBean(parent,{group,mesh,rock,bake,gold,white}){
 // yaw turns the whole guide; tilt leans it from the feet
 const turner=group(parent),tilt=group(turner),trunk=group(tilt),head=group(trunk,0,.766,0)
 const skin=new T.MeshLambertMaterial({color:neutral})
 const tone=neutral.clone(),reactionTone=new T.Color()
 let aura,restTime=0,gesture=0
 // A single shared sphere and an inverted hull give the card its colored edge.
 const sphere=new T.SphereGeometry(.57,28,18)
 const edge=new T.MeshBasicMaterial({side:T.BackSide})
 mesh(head,sphere,skin,0,0,0).scale.z=.89
 mesh(head,sphere,edge,0,0,0).scale.set(1.056,1.056,.94)
 // Build each accessory only on first wear, then reuse the rigid mesh.
 const looks=new Map()
 let worn=null
 function dress(style){
  if(worn)worn.visible=false
  if(style==='none')return
  if(!looks.has(style)){
   const hat=group(head)
   if(style==='bunny'){
    for(const sign of [-1,1]){
     const ear=group(hat,sign*.21,.61,0)
     ear.rotation.z=-sign*.23
     rock(ear,'#fff7f2',0,0,0,.151,.344,.117)
     rock(ear,'#ff91ad',0,.02,.068,.084,.238,.053)
    }
   }else if(style==='bear'){
    for(const sign of [-1,1]){
     rock(hat,'#985939',sign*.395,.393,0,.208,.214,.15)
     rock(hat,'#ffcb86',sign*.395,.393,.095,.128,.136,.07)
    }
   }else if(style==='bloom'){
    for(let i=0;i<9;i++){
     const a=i*2*PI/9
     rock(hat,i%2?'#ffd657':'#fff1a4',.51*sin(a),.51*cos(a),-.035,.224,.24,.105)
    }
    rock(hat,'#fff5cd',-.35,.34,.205,.114,.115,.09)
   }else if(style==='crown'){
    for(let i=-1;i<=1;i++){
     rock(hat,gold,i*.185,.56,0,.143,i?.158:.231,.127)
     rock(hat,'#fff5af',i*.185,i?.701:.78,0,.057)
    }
    rock(hat,'#fd709c',0,.55,.124,.067,.095,.045)
   }
   bake(hat);looks.set(style,hat)
  }
  worn=looks.get(style);worn.visible=true
 }
 // The face is a curved patch hugging the bean, so it turns with the head like a real surface.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const face=mesh(head,new T.SphereGeometry(.579,28,20,PI/2-1.08,2.16,PI/2-.86,1.74),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),0,0,0)
 face.scale.z=.89;face.renderOrder=2
 const mitten=new T.SphereGeometry(1,10,8)
 const hands=[],feet=[]
 for(const sign of [-1,1]){
  const foot=group(tilt),hand=group(trunk)
  rock(foot,gold,0,0,.05,.16,.115,.21)
  mesh(hand,mitten,white,0,0,0).scale.set(.132,.151,.145)
  const thumb=mesh(hand,mitten,white,-sign*.098,.061,.05);thumb.scale.set(.06,.076,.059);thumb.rotation.z=sign*.6
  bake(foot);bake(hand);feet.push(foot);hands.push(hand)
 }
 const finger=rock(trunk,white,0,0,0,.148,.069,.079)
 finger.visible=false
 const at={...REST},speed=Object.fromEntries(Object.keys(REST).map(k=>[k,0]))
 let clip=null,since=0,last=0,mood='neutral',phase=0,pace=gaits.neutral[0],flash=2,heading=null,turning=0,drawn='',before={x:0,z:0,y:0}
 const wrap=a=>a-2*PI*Math.round(a/(2*PI))
 function draw(){
  const v=k=>Math.round(at[k]*24)/24,key=faceKeys.map(v).join()
  if(key===drawn)return
  drawn=key;c.clearRect(0,0,256,256)
  const dot=(x,y,w,h,color)=>{c.beginPath();c.ellipse(x,y,max(.1,w),max(.1,h),0,0,PI*2);c.fillStyle=color;c.fill()}

  dot(128,128,120,113,'#fffdf8')
  c.lineCap=c.lineJoin='round'
  for(const s of [-1,1]){
   const x=128+s*47+at.gx*9,y=112+at.gy*9,lid=T.MathUtils.clamp(s<0?at.eyeL:at.eyeR,0,1.2)
   c.globalAlpha=T.MathUtils.clamp(.62*at.blush,0,1);dot(128+s*72,152,18,10,at.blush>1.7?'#ffa4b0':'#ffb7be');c.globalAlpha=1
   c.strokeStyle=ink
   if(at.arc>.5){
    const r=ease(at.arc,.48,.94);c.lineWidth=9;c.beginPath();c.moveTo(x-16,y+6);c.bezierCurveTo(x-10,y-13*r,x+10,y-13*r,x+16,y+6);c.stroke()
   }else if(lid<.22){
    c.lineWidth=8;c.beginPath();c.moveTo(x-14,y+2);c.quadraticCurveTo(x,y+10,x+14,y+2);c.stroke()
   }else{
    const w=15.5*at.wide,h=25*at.wide*(1-.78*ease(at.arc,0,.51))
    dot(x,y+(1-lid)*8,w+4,(h+3)*lid,'#fffdf9')
    dot(x+at.gx*3,y+(1-lid)*8+1,w*.88,h*lid*.88,ink)
    dot(x+4+at.gx*3,y-8*lid*at.wide+at.gy*4,4.6*at.wide,5.8*at.wide*lid,'#fff')
    if(lid>.6&&at.arc<.25)dot(x-5,y+9*lid,2.6,3,'#fff')
   }
   if(at.browA>.05){
    c.globalAlpha=min(1,at.browA);c.lineWidth=8
    const by=70-at.browY*13,slope=at.brow*10
    c.beginPath();c.moveTo(x+s*15,by-slope);c.quadraticCurveTo(x,by-5,x-s*13,by+slope);c.stroke();c.globalAlpha=1
   }
   if(at.tear>.3){
    c.globalAlpha=min(1,at.tear);dot(x+s*3,y+27,7,10,'#6fd0f5');dot(x+s*1,y+24,2,3,'#fff');c.globalAlpha=1
   }
  }
  if(at.sweat>.3){c.globalAlpha=min(1,at.sweat);dot(214,78,7,11,'#6fd0f5');dot(212,75,2,3.5,'#fff');c.globalAlpha=1}
  // Both lips share the same corners, even as a closed smile opens into a laugh.
  const x=128+at.gx*5,y=166+at.gy*4
  const open=T.MathUtils.clamp(at.open,0,1.18),round=1-ease(abs(at.smile),.05,.74)
  const pout=ease(-at.smile,.42,1.08),w=(22+open*9-5*pout)*at.mouth
  const curve=at.smile*13,cy=y-curve*.39
  const lift=(4+12*round)*open,drop=(33+9*round)*open
  const bend=7*at.wave+4*pout
  c.save();c.translate(x,cy)
  c.lineJoin='round';c.lineCap='round'
  c.beginPath();c.moveTo(-w,0)
  const grin=ease(at.smile,0,1),top=curve*(1-.87*open*grin)-lift
  const bottom=curve+drop*(1-.18*grin)
  c.bezierCurveTo(-w*.69,top-bend,w*.69,top+bend,w,0)
  c.lineWidth=7-open*2;c.strokeStyle='#403481'
  if(open>.025){
   c.bezierCurveTo(w*.69+open*7,bottom+bend,-w*.69-open*7,bottom-bend,-w,0)
   c.fillStyle='#403481';c.fill();c.stroke()
   c.save();c.clip()
   dot(0,.75*bottom+2,w*.76,drop*.36,'#ff8295')
   c.restore()
  }else c.stroke()
  c.restore()
  map.needsUpdate=true
 }
 return {
  get reacting(){return !!CLIPS[clip]?.[2]},
  get speed(){return pace},
  play(name){
   if(name==='neutral'){mood=name;tone.copy(neutral);flash=2;clip=null;return}
   if(!CLIPS[name])return
   if(CLIPS[name][2])reactionTone.set(CLIPS[name][2])
   restTime=0
   if(palette[name]){
    if(mood===name)return
    tone.set(palette[name])
    mood=name;flash=0
   }
   if(at.turn>PI)at.turn-=2*PI;clip=name;since=0
  },
  dress,
  // state: walking direction (0 when standing), floating, lips while speaking, dragged; view is the camera's yaw
  update(t,{travel,point=0,down=false,walk=0,floating=false,lips=null,dragged=false,view=0,x=0,y=0,z=0}){
   const dt=min(.1,max(0,t-last));last=t
   if(!dt)return
   since+=dt;flash+=dt
   if(clip&&((walk&&clip===mood)||since>CLIPS[clip][0])){if(at.turn>PI)at.turn-=2*PI;clip=null}
   const reacting=!!CLIPS[clip]?.[2]
   skin.color.lerp(reacting?reactionTone:tone,1-Math.exp(-dt*(reacting?10:6)))
   edge.color.copy(skin.color).multiplyScalar(.49)
   const effect=flash<1.1&&(mood==='joy'||mood==='angry')
   if(effect&&!aura)aura=makeAura(parent)
   if(aura)aura(mood,flash,effect&&!dragged?ease(flash,0,.18)*(1-ease(flash,.6,1.1)):0,view,at.y)
   const aim={...REST},breath=sin(t*2.3)
   // Standing: breathing, small weight shifts, glances around and the odd stretch.
   const beat=Math.floor(t/2.7),roll=n=>{const r=sin(beat*127.1+n*311.7)*43758.5453;return r-Math.floor(r)}
   Object.assign(aim,{squash:.022*breath,lean:.045*sin(t*.9),ly:.47+.025*breath,ry:.47+.025*breath,tilt:.09*(roll(1)-.5)*2,look:roll(2)>.45?(roll(3)-.5)*1.5:0})
   aim.gx=aim.look*.9;aim.gy=(roll(4)-.5)*.5
   // Short, silent idle gestures leave room for deliberate actions.
   if(clip||dragged||point||travel!=null||walk||lips||mood!=='neutral')restTime=0
   else restTime+=dt
   if(restTime>3.3){
    const u=(restTime-3.3)/2.25,w=sin(PI*min(1,u))**2,s=sin(PI*2*u)
    if(gesture%3===0)Object.assign(aim,{tilt:.32*w,lean:.21*w,rx:.65+.09*s*w,ry:.47+.66*w,rr:.65*w*sin(18*u),smile:1+.46*w})
    else if(gesture%3===1)Object.assign(aim,{ly:.47+.72*w,ry:.47+.72*w,nod:-.22*w,squash:.13*w,arc:w,open:.56*w})
    else Object.assign(aim,{lean:.25*s*w,tilt:-.26*s*w,fly:.13+.21*max(0,s)*w,fry:.13+.21*max(0,-s)*w,rx:.64-.33*w,lx:-.64+.33*w,lz:.1+.4*w,rz:.1+.4*w})
    if(u>=1){restTime=-((gesture++*1.7)%3)}
   }
   if(!walk&&mood==='neutral'&&roll(5)>.84&&restTime<3.3)Object.assign(aim,{lx:-.15,rx:.15,ly:.4,ry:.4,lz:.53,rz:.53})
   const gait=gaits[mood]
   pace+=(gait[0]-pace)*(1-Math.exp(-dt*6))
   if(walk){
    phase=(phase+dt*pace/(2*gait[1]))%1
    gaitPose(aim,phase,gait,mood)
   }
   if(floating)Object.assign(aim,{y:.45+.14*sin(t*2.6),lean:.1*sin(t*1.3),lx:-.7,rx:.7,ly:.6+.1*sin(t*2.6+1),ry:.6+.1*sin(t*2.6+1),flr:.35+.2*sin(t*2.6),frr:.35+.2*sin(t*2.6+.9),fly:.1,fry:.1})
   if(!clip&&!dragged&&!point)attitude(aim,mood,t,phase,!!walk)
   const feeling=mood!=='neutral'
   if(lips&&!clip)Object.assign(aim,talkPose(t,lips),feeling?{}:{smile:1.15})
   if(clip){
    const floor=floating?aim.y:0
    Object.assign(aim,CLIPS[clip][1](since))
    if(floating&&aim.y!==floor)aim.y+=floor
   }
   if(point){
    const pulse=.5+.5*sin(t*5.8),arm=point>0?'r':'l'
    Object.assign(aim,{lean:point*.105,look:point*.22,tilt:point*.09,gx:point*.86,gy:down?.85:.16,smile:1.25,nod:down?.18:.025})
    aim[arm+'x']=point*((down?.61:.78)+.095*pulse)
    aim[arm+'y']=(down?.3:.65)+.046*pulse
    aim[arm+'z']=.26
    aim[arm+'r']=-point*(down?2.72:2.27)
   }
   // Words shape the mouth even in the middle of an emotion.
   if(lips)Object.assign(aim,{open:lips.open,mouth:lips.round?.6:.98,wave:0},lips.round&&lips.open>.2?{smile:.2}:{})
   if(dragged)Object.assign(aim,{y:.35,squash:.12,lx:-.6,rx:.6,ly:1.08,ry:1.08,flr:.6,frr:.6,fly:.02,fry:.02,wide:1.2,open:.7,smile:.2,mouth:.7,arc:0,turn:0,look:0})
   // blink, sometimes twice
   const b=t%3.7;if(!aim.arc&&(b<.13||(beat%3===0&&b>.25&&b<.37)))aim.eyeL=aim.eyeR=min(aim.eyeL,.05)
   // Heading: walk where it is going, face the player to act, otherwise only turn when it must.
   if(heading===null)heading=view
   let goal=heading
   if(walk){const way=travel??walk*PI/2;goal=way+wrap(view-way)*(travel==null?.32:.18)}
   else if(point){goal=view;turning=0}
   else if(clip||lips||dragged||abs(wrap(view-heading))>.75)turning=1
   if(turning&&!walk){goal=view;if(abs(wrap(view-heading))<.04)turning=0}
   const swing=wrap(goal-heading);heading+=swing*(1-Math.exp(-dt*7))
   if(!walk&&!clip&&!dragged&&!floating&&abs(swing)>.12){const s=sin(t*20);aim.fly=.13+.08*max(0,s);aim.fry=.13+.08*max(0,-s)}
   const vx=(x-before.x)/dt,vz=(z-before.z)/dt
   before={x,z,y:y+at.y}
   if(dragged){
    const side=vx*cos(heading)-vz*sin(heading),ahead=vx*sin(heading)+vz*cos(heading)
    aim.lean=T.MathUtils.clamp(side*.07,-.6,.6);aim.pitch=T.MathUtils.clamp(-ahead*.05,-.4,.4)
   }
   for(let left=dt;left>1e-6;left-=1/90){
    const h=min(left,1/90)
    for(const k in at){
     // a spin or shiver follows its curve exactly; faces are quick, feet firm, bodies loose
     if(k==='turn'||k==='shake'||(walk&&FEET.has(k))){at[k]+=(aim[k]-at[k])*(1-Math.exp(-h*(k==='turn'?16:40)));continue}
     const [stiff,damp]=k==='open'||k==='mouth'?[1100,64]:FACE.has(k)?[420,38]:FEET.has(k)?[420,30]:k==='y'?[520,38]:[190,17]
     speed[k]+=((aim[k]-at[k])*stiff-speed[k]*damp)*h;at[k]+=speed[k]*h
    }
   }
   turner.rotation.y=heading+at.turn
   turner.position.set(at.shake*cos(heading),at.y,-at.shake*sin(heading))
   tilt.rotation.set(at.pitch,0,-at.lean)
   const s=T.MathUtils.clamp(at.squash,-.4,.35)
   trunk.scale.set(1/Math.sqrt(1+s),1+s,1/Math.sqrt(1+s))
   // Look up towards the seated players, less so when turned away from them.
   const facing=max(0,cos(heading+at.turn-view))
   head.rotation.set(-.34*facing+at.nod,at.look+(walk&&travel==null?.42*wrap(view-heading):0),-at.tilt,'YXZ')
   hands[0].position.set(at.lx,at.ly,at.lz);hands[0].rotation.z=at.lr
   hands[1].position.set(at.rx,at.ry,at.rz);hands[1].rotation.z=at.rr
   feet[0].position.set(at.flx,at.fly,at.flz);feet[0].rotation.x=at.flr
   feet[1].position.set(at.frx,at.fry,at.frz);feet[1].rotation.x=at.frr
   finger.visible=!!point
   if(point){
    const hand=hands[point>0?1:0]
    finger.position.copy(hand.position)
    finger.position.x+=point*(down?.103:.16)
    finger.position.y+=down?-.135:.015
    finger.rotation.z=point*(down?-.96:.06)
   }
   draw()
   return at.y
  }
 }
}
