import * as T from 'three'
import {tileMark} from './textures.js'

const {sin,cos,sqrt,floor,min,max,PI}=Math
const LIMIT=130
// Seconds a touched tile keeps sparkling, and how much slower than real time a landing plays.
const STEP_LIFE=.95,SLOW=1.5
const marks=['normal','storm','hug','lucky','random','finish','start','rest','puff','ring','drop','paper']
const cell=Object.fromEntries(marks.map((k,i)=>[k,i]))
const party=['#ff7a86','#ffc83d','#5fd3a8','#5cb8f5','#b48cf2']
const rand=(i,salt)=>{const r=sin(i*127.1+salt*311.7+17.3)*43758.5453;return r-floor(r)}
const fade=(u,a=.18,b=.6)=>T.MathUtils.smoothstep(u,0,a)*(1-T.MathUtils.smoothstep(u,b,1))

// Black in the atlas takes the particle colour, white stays white.
function atlas(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 marks.forEach((k,i)=>{
  c.save();c.translate(64+128*(i%4),64+128*floor(i/4))
  if(k==='puff'){
   const g=c.createRadialGradient(0,0,4,0,0,56)
   g.addColorStop(0,'#000');g.addColorStop(.72,'#000e');g.addColorStop(1,'#0000')
   c.fillStyle=g;c.fillRect(-60,-60,120,120)
  }else if(k==='ring'){
   c.lineWidth=11;c.strokeStyle='#0008';c.beginPath();c.arc(0,0,49,0,2*PI);c.stroke()
   c.lineWidth=5;c.strokeStyle='#fff';c.stroke()
  }else if(k==='drop'){
   c.beginPath();c.moveTo(0,-50);c.bezierCurveTo(10,-14,25,2,25,22);c.arc(0,22,25,0,PI);c.bezierCurveTo(-25,2,-10,-14,0,-50)
   c.fillStyle='#000';c.fill();c.lineWidth=7;c.strokeStyle='#fff';c.stroke()
  }else if(k==='paper'){c.fillStyle='#000';c.beginPath();c.roundRect(-30,-44,60,88,10);c.fill()}
  else{c.scale(.58,.58);tileMark(c,k,'#000',15)}
  c.restore()
 })
 const map=new T.CanvasTexture(canvas);map.flipY=false
 return map
}
const vertexShader=`
attribute vec4 place;attribute vec4 look;attribute vec4 tint;
varying vec2 vUv;varying vec4 vTint;
void main(){
 float c=cos(look.x),s=sin(look.x);
 vec2 p=mat2(c,s,-s,c)*(position.xy*vec2(look.w,1.))*place.w;
 vec4 view=look.z>.5?modelViewMatrix*vec4(place.xyz+vec3(p.x,0.,p.y),1.):modelViewMatrix*vec4(place.xyz,1.)+vec4(p,0.,0.);
 gl_Position=projectionMatrix*view;
 vUv=(vec2(mod(look.y,4.),floor(look.y/4.))+vec2(uv.x,1.-uv.y))/4.;vTint=tint;
}`
const fragmentShader=`
uniform sampler2D map;varying vec2 vUv;varying vec4 vTint;
void main(){
 vec4 m=texture2D(map,vUv);
 if(m.a*vTint.a<.004)discard;
 gl_FragColor=vec4(mix(vTint.rgb,vec3(1.),m.r),m.a*vTint.a);
}`
// Every particle is a pure function of the shared roll clock, so nothing drifts
// after a dropped frame. All of them are one instanced draw.
export function makeVfx(parent,{timing,tiles,colors,positions,coinAt,lite}){
 const quad=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry()
 g.index=quad.index;g.setAttribute('position',quad.attributes.position);g.setAttribute('uv',quad.attributes.uv)
 const [place,look,tint]=['place','look','tint'].map(name=>{
  const a=new T.InstancedBufferAttribute(new Float32Array(4*LIMIT),4);a.setUsage(T.DynamicDrawUsage)
  g.setAttribute(name,a);return a
 })
 const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:{map:{value:null}},vertexShader,fragmentShader,transparent:true,depthWrite:false}))
 mesh.frustumCulled=false;mesh.renderOrder=20;mesh.visible=false
 parent.add(mesh)
 const rgb={}
 const channels=hex=>rgb[hex]??=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
 let n=0
 function add(kind,color,x,y,z,size,alpha=1,spin=0,{flat=0,wide=1}={}){
  if(n>=LIMIT||size<=.002||alpha<=.004)return
  const [r,gr,b]=channels(color)
  place.setXYZW(n,x,y,z,size);look.setXYZW(n,spin,cell[kind],flat,wide);tint.setXYZW(n,r,gr,b,alpha);n++
 }
 const ring=(x,y,z,u,from,to,color,alpha=1)=>{
  if(u>0&&u<1)add('ring',color,x,y,z,from+(to-from)*sqrt(u),alpha*(1-u)**1.4,0,{flat:1})
 }
 const some=count=>lite?Math.ceil(count*.55):count
 function dust(age){
  for(let d=0;d<2;d++)for(let hit=0;hit<2;hit++){
   // The two moments a die touches the felt, matching the bounce in world.js.
   const since=age-d*.075-1.16*(hit?.95:.72),power=hit?.55:1,sign=d*2-1
   if(since<0||since>.62)continue
   const cx=sign*.34,cz=.34+sign*.72
   ring(cx,.17,cz,since/.46,.9,1.5+1.9*power,'#ffe9a0',power)
   for(let i=0,count=some(hit?6:10);i<count;i++){
    const u=since/(.4+.2*rand(i,d+3*hit)),a=2*PI*(i+.6*rand(i,5+d))/count
    if(u>=1)continue
    const out=.5+(.75+.55*rand(i,8))*power*(1-(1-u)**3)
    add('puff','#fffbe8',cx+out*cos(a),.2+.2*u*power+.1*rand(i,9),cz+out*sin(a),(.34+.36*u)*(.6+.4*power),.95*(1-u)**.8)
   }
  }
 }
 function trail(pos,roll){
  const since=roll.age-timing.walk
  if(since<0)return
  const gap=lite?.075:.045,life=.46
  for(let k=floor(since/gap);k>=0&&since-k*gap<life;k--){
   const progress=k*gap/timing.step
   if(progress>=roll.n)continue
   const u=(since-k*gap)/life,at=coinAt(pos,progress)
   add(k%3?'puff':'normal',k%2?'#ffd34f':'#ffac2e',at.x+.22*(rand(k,1)-.5),.62+.4*at.arc+.3*(rand(k,2)-.5)-.22*u,at.z+.2*(rand(k,3)-.5),(k%3?.4:.5)*(1-.7*u),.9*(1-u),2*u)
  }
  // Each touched tile answers with a small spray in its own colour.
  for(let i=min(roll.n-1,floor(since/timing.step));i>0;i--){
   const age=since-i*timing.step
   if(age>STEP_LIFE)break
   const index=(pos+i)%tiles.length,[x,z]=positions[index],color=colors[tiles[index]],u=age/STEP_LIFE
   ring(x,.27,z,u,.75,1.45,color,.95)
   for(let j=0,count=some(5);j<count;j++){
    const a=2*PI*(j+.5*rand(i,j))/count,out=.5+.62*sqrt(u)
    add('normal',j%2?color:'#ffe37a',x+out*cos(a),.35+2.3*u-2*u*u,z+out*sin(a),.42*(1-u*u),1-u*u,3*u+j)
   }
  }
 }
 function land(index,real){
  const age=real/SLOW
  const kind=tiles[index],color=colors[kind],[x,z]=positions[index]
  ring(x,.28,z,age/.55,.8,2.5,color);ring(x,.28,z,(age-.11)/.6,.7,1.9,'#fff3b8',.8)
  const each=(count,life,spread,fn)=>{
   for(let i=0,total=some(count);i<total;i++){
    const u=(age-rand(i,31)*spread)/(life*(.8+.35*rand(i,32)))
    if(u>0&&u<1)fn(i,u,2*PI*(i+.7*rand(i,33))/total,rand(i,34))
   }
  }
  // Up and down again under gravity, from the rim of the tile.
  const toss=(count,life,rise,fn)=>each(count,life,.1,(i,u,a,r)=>{
   const out=.4+(1+1.15*r)*u
   fn(i,u,x+out*cos(a),.35+4*rise*(.7+.45*r)*u*(1-u),z+out*sin(a),r)
  })
  switch(kind){
   case 'hug':each(15,1.35,.42,(i,u,a,r)=>add('hug',i%3?color:'#ff6f8c',x+(.45+.75*r)*cos(a)+.14*sin(7*u+i),.4+(1.8+1.3*r)*u,z+.6*sin(a),(.4+.3*r)*fade(u,.2,.62)**.5,fade(u,.1,.62),.35*sin(5*u+i)));break
   case 'lucky':toss(19,1.15,1.65,(i,u,px,y,pz,r)=>add('lucky',i%3?color:'#ffe26a',px,y,pz,.36+.28*r,fade(u,.08,.72),(i%2?5:-5)*u+r));break
   case 'storm':{
    const over=fade(age/1.5,.14,.74)
    for(let i=0;i<5;i++)add('puff',i%2?'#8f86dd':'#a9a2ef',x+(i-2)*.28+.03*sin(9*age+i),2.05+.13*(i%2)+.05*sin(4*age),z,(.95-.15*Math.abs(i-2))*over,.95*over)
    each(16,.52,.86,(i,u,a,r)=>add('drop','#67bdf4',x+1.05*(rand(i,41)-.5),1.95-1.65*u*(.5+.5*u),z+.4*(r-.5),.29,fade(u,.12,.86)))
    for(let i=0;i<2;i++){const u=(age-.2-.42*i)/.3;if(u>0&&u<1)add('storm','#ffd84a',x+(i-.4)*.42,1.32,z+.06,.72,(1-u)*(.7+.3*sin(50*u)),.12*(i-.5))}
    break
   }
   case 'rest':each(11,1.5,.5,(i,u,a,r)=>add(i%4?'puff':'rest',i%4?'#ffffff':color,x+.42*cos(a)+.24*sin(4.5*u+i),.5+(1.7+.9*r)*u,z+.3*sin(a),i%4?.34+.5*u:.52,(i%4?.88:1)*fade(u,.2,.35)));break
   case 'random':each(15,1.35,.3,(i,u,a,r)=>{const turn=a+4.4*u,out=1.05*(1-.4*u);add(i%2?'random':'normal',i%2?color:'#fff0a0',x+out*cos(turn),.4+2.2*u,z+out*sin(turn),.36+.2*r,fade(u),.5*sin(6*u))});break
   case 'finish':toss(28,1.5,1.9,(i,u,px,y,pz,r)=>add(i%6?'paper':'finish',i%6?party[i%5]:color,px,y,pz,i%6?.3:.55,fade(u,.06,.78),(i%2?7:-7)*u*(i%6?1:.1),{wide:i%6?max(.12,Math.abs(cos(11*u+i))):1}));break
   case 'start':each(12,1.05,.3,(i,u,a,r)=>add(i%3?'normal':'start',i%3?'#ffd45c':color,x+(.6+.7*u)*cos(a),.4+2*u,z+(.6+.4*u)*sin(a),i%3?.38:.62,fade(u),i%3?3*u:PI/2));break
   default:toss(13,.95,1.05,(i,u,px,y,pz,r)=>add('normal',i%3?color:'#fff2a6',px,y,pz,.36+.24*r,fade(u,.08,.6),4*u+i))
  }
 }
 let walk=null
 return {
  update(pos,roll,arrived){
   n=0
   if(roll){walk={pos,n:roll.n};dust(roll.age);trail(pos,roll)}
   // The roll ends just after contact; let the last tiles finish glowing.
   else if(arrived&&walk)trail(walk.pos,{n:walk.n,age:timing.walk+walk.n*timing.step+arrived.age})
   else walk=null
   if(arrived)land(arrived.index,arrived.age)
   mesh.visible=n>0
   if(!n)return
   mesh.material.uniforms.map.value??=atlas()
   g.instanceCount=n
   for(const a of [place,look,tint]){a.clearUpdateRanges();a.addUpdateRange(0,4*n);a.needsUpdate=true}
  },
  hide(){mesh.visible=false},
  // A short dip of the board when each die lands.
  thump(roll){
   if(!roll)return 0
   let dip=0
   for(let d=0;d<2;d++){const s=roll.age-d*.075-1.16*.72;if(s>0&&s<.4)dip-=.06*sin(PI*min(1,s/.1))*(s<.1?1:0)-.022*sin(PI*(s-.1)/.3)*(s>=.1?1:0)}
   return dip
  }
 }
}
