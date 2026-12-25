import * as T from 'three'
// The little bean guide. Poses only name targets; springs carry every joint there, so moves
// overshoot, settle and blend into each other from any moment.
const {sin,cos,abs,PI,min,max}=Math
const ease=T.MathUtils.smoothstep,ink='#17455e'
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
const flameX=[.84,.62,0,.12,-.87,-.85,0,.68],flameY=[0,.87,0,1.03,.36,-.46,-.77,-.53]
const palette={angry:'#e93c59',anticipation:'#f5a449',joy:'#ffe552',trust:'#b4d774',fear:'#59ba79',surprise:'#74d9e5',sadness:'#666bc9',disgust:'#d88fcb',wink:'#ffae9a',shy:'#ffa6c2'}
const neutral=new T.Color('#59debd')
// One dynamic mesh, shared by flames and sparkles. No particles, lights or timers.
function makeAura(parent){
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(12*24*3),3)
 pos.setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos)
 const colors=new T.BufferAttribute(new Float32Array(pos.array.length),3)
 geo.setAttribute('color',colors)
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false})
 const fx=new T.Mesh(geo,mat)
 parent.add(fx);fx.frustumCulled=false;fx.raycast=()=>{}
 let previous
 return (kind,t,intensity,view,y)=>{
  fx.visible=intensity>.01
  if(!fx.visible)return
  const fire=kind==='angry'
  mat.opacity=intensity
  fx.rotation.y=view;fx.position.y=y
  if(previous!==kind){
   previous=kind
   const center=new T.Color(fire?'#ffeb46':'#ffffef'),rim=new T.Color(fire?'#ff521c':'#ffbe27')
   for(let i=0;i<colors.count;i++)(i%3===0?center:rim).toArray(colors.array,i*3)
   colors.needsUpdate=true
  }
  for(let j=0;j<12;j++){
   const side=j%2?1:-1,i=j>>1,phase=(t*(fire?1.38:.87)+i*.377+(side+1)*.13)%1
   const pulse=sin(PI*phase)
   const x=side*(fire?.29+.29*sin(i*.59)+.045*sin(t*8+j):.72+.15*sin(i*.9)+phase*.12)
   const h=fire?.23+i*.109+.09*phase:.35+i*.17+.22*phase
   const size=(fire?.23+.072*pulse:.108*pulse)*intensity
   const z=fire?-.27:.04
   const sway=sin(t*7+j*2)*.59,tip=2.1+sin(t*8+i*5+side)*.66+i*.16
   for(let k=0;k<8;k++){
    const v=j*24+k*3
    pos.setXYZ(v,x,h,z)
    for(let n=0;n<2;n++){
     const m=(k+n)%8
     if(fire){
      const dx=flameX[m]+(m===2||m===3?sway:0)
      const dy=m===2?tip:flameY[m]
      pos.setXYZ(v+1+n,x+side*size*dx,h+size*dy,z)
     }else{
      const angle=m*PI/4,r=size*(m%2?.36:1)
      pos.setXYZ(v+1+n,x+cos(angle)*r,h+sin(angle)*r*1.29,z)
     }
    }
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
 joy:[3.55,t=>{
  const cycle=t<.98?0:t<2.14?1:2
  const u=(t-[0,.98,2.14][cycle])/[.98,1.16,.91][cycle]
  const flight=min(1,max(0,(u-.2)/.58)),h=4*flight*(1-flight)
  const press=sin(PI*min(1,u/.2))+.82*sin(PI*ease(u,.77,.99))
  const hands=ease(u,.12,.37)*(1-ease(u,.65,.97))
  return {y:h*[.49,.83,.34][cycle],squash:.16*h-.245*press,turn:2*PI*ease(t,1.2,1.89),
   lean:.16*sin(t*6)*h,tilt:.13*sin(t*5),lx:-.62,rx:.62,ly:.37+.85*hands,ry:.37+.85*hands,
   lr:.55*hands,rr:-.55*hands,fly:.13+.1*h,fry:.13+.06*h,flx:-.21-.16*h,frx:.21+.16*h,
   arc:1,open:.48+.57*h,smile:1.45,droop:-.3*h,blush:1.52}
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
  return {squash:-.14*bow+.025*sigh+.02*sob,pitch:.17*bow,nod:.355*bow+.035*sob,tilt:.14*sin(1.45*t),lean:-.09*bow,
   lx:-.48,ly:.22+.04*sigh,lz:.19,rx:.51-.29*wipe+.06*sob,ry:.22+.49*wipe,rz:.16+.45*wipe,frz:.09+.08*sigh,
   eyeL:.76-.37*bow,eyeR:.72-.65*wipe,gy:.85,brow:-1,browA:1,smile:-1.17,mouth:.78,blush:.48,tear:bow,droop:1.05*bow}
 }],
 angry:[3.9,t=>{
  const heat=ease(t,.1,.48)*(1-ease(t,2.8,3.86)),beat=sin(t*10.6)*heat
  const stamp=max(0,1-abs(beat)*3)*heat
  return {pitch:.17*heat,squash:-.18*stamp+.07*abs(beat),shake:.025*sin(t*33)*heat,
   lx:-.65,rx:.65,ly:.56-.29*beat,ry:.56+.29*beat,lz:.31,rz:.31,fly:.13+.32*max(0,beat),fry:.13+.32*max(0,-beat),
   lean:.155*beat,tilt:-.08*beat,nod:.12*stamp,eyeL:.79,eyeR:.79,brow:1,browA:1,browY:-.35,smile:-1.12,mouth:1.08,open:.36*stamp,blush:2,droop:-.62}
 }],
 disgust:[3.4,t=>({turn:-.62,lean:.13,pitch:-.1,look:-.2+.13*sin(t*8)*ease(t,.5,.8),rx:.66+.1*sin(t*7),ry:.5,rz:.42,rr:.5,lx:-.6,ly:.5,lz:.02,eyeL:.4,eyeR:.3,gx:.8,brow:.45,browA:1,smile:-.75,mouth:.85,wave:.8,blush:.35,droop:.35})],
}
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
export function createBean(parent,{group,mesh,rock,bake,gold,white}){
 // yaw turns the whole guide; tilt leans it from the feet
 const turner=group(parent),tilt=group(turner),trunk=group(tilt),head=group(trunk,0,.67,0)
 const skin=new T.MeshLambertMaterial({color:neutral})
 const tone=neutral.clone()
 let aura,restTime=0,gesture=0
 mesh(head,new T.SphereGeometry(.57,32,22),skin,0,0,0).scale.z=.81
 const sprout=group(head,0,.53,0),leaves=[]
 for(const sign of [-1,1]){
  const leaf=group(sprout)
  rock(leaf,sign>0?'#a6db47':'#58c668',sign*.17,.07,0,.25,.107,.115).rotation.z=sign*.55
  bake(leaf);leaves.push(leaf)
 }
 // Build each accessory only on first wear, then reuse the rigid mesh.
 const looks=new Map()
 let worn=null
 function dress(style){
  if(worn)worn.visible=false
  sprout.visible=style==='sprout'
  if(sprout.visible)return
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
 const face=mesh(head,new T.SphereGeometry(.579,28,20,PI/2-.86,1.72,PI/2-.7,1.42),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),0,0,0)
 face.scale.z=.81;face.renderOrder=2
 const hands=[],feet=[]
 for(const sign of [-1,1]){
  const foot=group(tilt),hand=group(trunk)
  rock(foot,gold,0,0,.05,.16,.115,.21)
  rock(hand,white,0,0,0,.126,.15,.145)
  rock(hand,white,-sign*.085,.075,.05,.055,.075,.055).rotation.z=sign*.6
  bake(foot);bake(hand);feet.push(foot);hands.push(hand)
 }
 const finger=rock(trunk,white,0,0,0,.148,.069,.079)
 finger.visible=false
 const at={...REST},speed=Object.fromEntries(Object.keys(REST).map(k=>[k,0]))
 let clip=null,since=0,last=0,mood=null,moodUntil=0,heading=null,turning=0,sway=0,swaySpeed=0,flap=0,flapSpeed=0,drawn='',before={x:0,z:0,y:0}
 const wrap=a=>a-2*PI*Math.round(a/(2*PI))
 function draw(){
  const v=k=>Math.round(at[k]*24)/24,key=faceKeys.map(v).join()
  if(key===drawn)return
  drawn=key;c.clearRect(0,0,256,256)
  const dot=(x,y,w,h,color)=>{c.beginPath();c.ellipse(x,y,max(.1,w),max(.1,h),0,0,PI*2);c.fillStyle=color;c.fill()}
  dot(128,128,121,113,'#fffae6')
  c.lineCap=c.lineJoin='round'
  for(const s of [-1,1]){
   const x=128+s*47+at.gx*9,y=112+at.gy*9,lid=T.MathUtils.clamp(s<0?at.eyeL:at.eyeR,0,1.2)
   c.globalAlpha=T.MathUtils.clamp(.62*at.blush,0,1);dot(128+s*72,152,18,10,at.blush>1.7?'#ff7a6b':'#ffa69b');c.globalAlpha=1
   c.strokeStyle=ink
   if(at.arc>.5){
    const r=at.arc;c.lineWidth=9;c.beginPath();c.moveTo(x-15,y+8);c.quadraticCurveTo(x,y-20*r,x+15,y+8);c.stroke()
   }else if(lid<.22){
    c.lineWidth=8;c.beginPath();c.moveTo(x-14,y+2);c.quadraticCurveTo(x,y+10,x+14,y+2);c.stroke()
   }else{
    const w=15.5*at.wide,h=25*at.wide
    dot(x,y+(1-lid)*8,w,h*lid,ink)
    dot(x+4+at.gx*3,y-8*lid*at.wide+at.gy*4,4.6*at.wide,5.8*at.wide*lid,'#fff')
    if(at.wide>1.1)dot(x-4,y+9*lid,2.6,3,'#fff')
   }
   if(at.browA>.05){
    c.globalAlpha=min(1,at.browA);c.lineWidth=8
    const by=70-at.browY*13,slope=at.brow*10
    c.beginPath();c.moveTo(x+s*15,by-slope);c.lineTo(x-s*13,by+slope);c.stroke();c.globalAlpha=1
   }
   if(at.tear>.3){
    c.globalAlpha=min(1,at.tear);dot(x+s*3,y+27,7,10,'#6fd0f5');dot(x+s*1,y+24,2,3,'#fff');c.globalAlpha=1
   }
  }
  if(at.sweat>.3){c.globalAlpha=min(1,at.sweat);dot(214,78,7,11,'#6fd0f5');dot(212,75,2,3.5,'#fff');c.globalAlpha=1}
  const x=128+at.gx*6,y=166,w=24*at.mouth,open=max(0,at.open),curve=at.smile*13
  c.strokeStyle=ink;c.lineWidth=8
  if(open>.14){
   const top=y-curve*.35,drop=10+30*open
   c.beginPath();c.moveTo(x-w,top)
   if(abs(at.smile)<.4)c.ellipse(x,y+3,w*.75,drop*.62,0,PI,3*PI)
   else{c.quadraticCurveTo(x,top+curve*.5,x+w,top);c.bezierCurveTo(x+w,top+drop,x-w,top+drop,x-w,top)}
   c.fillStyle=ink;c.fill();c.save();c.clip();dot(x,top+drop*.95,w*.72,drop*.42,'#ff8b86');c.restore();c.lineWidth=5;c.stroke()
  }else{
   c.beginPath();c.moveTo(x-w,y-curve*.4)
   if(at.wave>.3)for(let i=1;i<=16;i++)c.lineTo(x-w+w*i/8,y-curve*.4+sin(PI*i/16)*curve+4.5*at.wave*sin(i*1.35))
   else c.quadraticCurveTo(x,y+curve*1.4,x+w,y-curve*.4)
   c.stroke()
  }
  map.needsUpdate=true
 }
 return {
  play(name,hue){if(CLIPS[name]){
   restTime=0
   if(palette[name]){
    if(hue==null)tone.set(palette[name])
    else tone.setHSL(hue/360,.79,.64,T.SRGBColorSpace)
   }
   if(at.turn>PI)at.turn-=2*PI;clip=name;since=0;mood=!['wave','jump','dance','clap'].includes(name)?name:mood;moodUntil=0}},
  dress,
  // state: walking direction (0 when standing), floating, lips while speaking, dragged; view is the camera's yaw
  update(t,{travel,point=0,down=false,walk=0,floating=false,lips=null,dragged=false,view=0,x=0,y=0,z=0}){
   const dt=min(.1,max(0,t-last));last=t
   if(!dt)return
   since+=dt
   if(clip&&since>CLIPS[clip][0]){if(clip===mood)moodUntil=t+3;if(CLIPS[clip][0]&&at.turn>PI)at.turn-=2*PI;clip=null}
   skin.color.lerp(mood&&(clip===mood||t<moodUntil)?tone:neutral,1-Math.exp(-dt*6))
   if((clip==='joy'||clip==='angry')&&!aura)aura=makeAura(parent)
   const effect=clip==='joy'||clip==='angry'
   if(aura)aura(clip,since,effect&&!dragged?ease(since,0,.34)*(1-ease(since,CLIPS[clip][0]-.65,CLIPS[clip][0])):0,view,at.y)
   const aim={...REST},breath=sin(t*2.3)
   // Standing: breathing, small weight shifts, glances around and the odd stretch.
   const beat=Math.floor(t/2.7),roll=n=>{const r=sin(beat*127.1+n*311.7)*43758.5453;return r-Math.floor(r)}
   Object.assign(aim,{squash:.022*breath,lean:.045*sin(t*.9),ly:.47+.025*breath,ry:.47+.025*breath,tilt:.09*(roll(1)-.5)*2,look:roll(2)>.45?(roll(3)-.5)*1.5:0})
   aim.gx=aim.look*.9;aim.gy=(roll(4)-.5)*.5
   // Short, silent idle gestures leave room for deliberate actions.
   if(clip||dragged||point||travel!=null||walk||lips||t<moodUntil)restTime=0
   else restTime+=dt
   if(restTime>3.3){
    const u=(restTime-3.3)/2.25,w=sin(PI*min(1,u))**2,s=sin(PI*2*u)
    if(gesture%3===0)Object.assign(aim,{tilt:.32*w,lean:.21*w,rx:.65+.09*s*w,ry:.47+.66*w,rr:.65*w*sin(18*u),smile:1+.46*w})
    else if(gesture%3===1)Object.assign(aim,{ly:.47+.72*w,ry:.47+.72*w,nod:-.22*w,squash:.13*w,arc:w,open:.56*w})
    else Object.assign(aim,{lean:.25*s*w,tilt:-.26*s*w,fly:.13+.21*max(0,s)*w,fry:.13+.21*max(0,-s)*w,rx:.64-.33*w,lx:-.64+.33*w,lz:.1+.4*w,rz:.1+.4*w})
    if(u>=1){restTime=-((gesture++*1.7)%3)}
   }
   if(roll(5)>.84&&restTime<3.3)Object.assign(aim,{lx:-.15,rx:.15,ly:.4,ry:.4,lz:.53,rz:.53})
   if(walk){
    const p=t*8.4,s=sin(p),k=cos(p)
    Object.assign(aim,{y:.085*abs(k),squash:.05*abs(k)-.035,lean:.09*s,pitch:.09,tilt:-.07*s,look:0,gx:.25,gy:0,
     flz:.05+.24*s,fly:.13+.15*max(0,k),flr:-.5*max(0,k)*s,frz:.05-.24*s,fry:.13+.15*max(0,-k),frr:.5*max(0,-k)*s,
     lz:.1-.3*s,rz:.1+.3*s,ly:.47+.06*abs(s),ry:.47+.06*abs(s)})
   }
   if(floating)Object.assign(aim,{y:.45+.14*sin(t*2.6),lean:.1*sin(t*1.3),lx:-.7,rx:.7,ly:.6+.1*sin(t*2.6+1),ry:.6+.1*sin(t*2.6+1),flr:.35+.2*sin(t*2.6),frr:.35+.2*sin(t*2.6+.9),fly:.1,fry:.1})
   if(mood&&!clip&&t<moodUntil){const m=CLIPS[mood][1](CLIPS[mood][0]*.9);for(const k in m)if(FACE.has(k)&&k!=='arc')aim[k]=m[k]}
   const feeling=!!mood&&(clip===mood||(!clip&&t<moodUntil))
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
   if(walk){const way=travel??walk*PI/2;goal=way+wrap(view-way)*(travel==null?.42:.18)}
   else if(point){goal=view;turning=0}
   else if(clip||lips||dragged||abs(wrap(view-heading))>.75)turning=1
   if(turning&&!walk){goal=view;if(abs(wrap(view-heading))<.04)turning=0}
   const swing=wrap(goal-heading);heading+=swing*(1-Math.exp(-dt*7))
   if(!walk&&!clip&&!dragged&&!floating&&abs(swing)>.12){const s=sin(t*20);aim.fly=.13+.08*max(0,s);aim.fry=.13+.08*max(0,-s)}
   const vx=(x-before.x)/dt,vz=(z-before.z)/dt,vy=(y+at.y-before.y)/dt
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
    // The sprout trails behind the head.
    swaySpeed+=((-speed.lean*.22-speed.tilt*.15-sway)*150-swaySpeed*7)*h;sway+=swaySpeed*h
    flapSpeed+=((T.MathUtils.clamp(-vy*.13,-.6,.6)-flap)*170-flapSpeed*8)*h;flap+=flapSpeed*h
   }
   turner.rotation.y=heading+at.turn
   turner.position.set(at.shake*cos(heading),at.y,-at.shake*sin(heading))
   tilt.rotation.set(at.pitch,0,-at.lean)
   const s=T.MathUtils.clamp(at.squash,-.4,.35)
   trunk.scale.set(1/Math.sqrt(1+s),1+s,1/Math.sqrt(1+s))
   // Look up towards the seated players, less so when turned away from them.
   const facing=max(0,cos(heading+at.turn-view))
   head.rotation.set(-.34*facing+at.nod,at.look,-at.tilt,'YXZ')
   sprout.rotation.z=sway
   leaves.forEach((leaf,i)=>{leaf.rotation.z=(i?-1:1)*(at.droop*.55+flap*-1);leaf.rotation.x=.06*sin(t*2.1+i)})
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
