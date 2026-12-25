import * as T from 'three'
import {tileMark} from './textures.js'

const {sin,cos,exp,PI}=Math
const smooth=T.MathUtils.smoothstep
const duration=2.15

// The roll ends shortly after contact. Keep the reveal on its own visual
// clock so the next action and the shared turn timer never have to wait.
export function makeLanding(scene,rules,colors,onLand){
 let reacted=false
 let shown=false,end=0,index=-1,last=-1,age=Infinity
 const root=new T.Group()
 root.visible=false;scene.add(root)
 let chip,title,ctx,map,width,fx
 const dummy=new T.Object3D()
 const W=864,H=192
 function build(){
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  ctx=canvas.getContext('2d')
  map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=false;map.minFilter=T.LinearFilter
  // Turn a rounded, stepped profile into a single medallion with a recessed face.
  const profile=[[0,-.12],[.42,-.12],[.476,-.1],[.50,-.057],[.50,.046],[.486,.084],[.455,.111],[.411,.093],[.411,.093],[0,.093]]
  const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),44)
  g.rotateX(PI/2)
  const pos=g.attributes.position,uv=g.attributes.uv
  const shades=[.47,.51,.64,.84,.97,1.15,1.32,1.1,1,1]
  const rgb=new Float32Array(pos.count*3)
  for(let i=0;i<pos.count;i++){
   const j=i%profile.length,x=pos.getX(i),y=pos.getY(i)
   if(j>=8)uv.setXY(i,(96+222*x)/W,.5+222*y/H)
   else uv.setXY(i,(j===4?776:786)/W,.95)
   const l=shades[j]*(j>=8?1:1+.58*y-.29*x)
   rgb.fill(l,3*i,3*i+3)
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false,fog:false})
  const metal=mat.clone();metal.vertexColors=true
  chip=new T.Mesh(g,metal)
  title=new T.Mesh(new T.PlaneGeometry(1,1),mat)
  const quad=new T.PlaneGeometry(1,1),q=quad.attributes.uv
  for(let i=0;i<4;i++)q.setXY(i,(770+92*q.getX(i))/W,(4+92*q.getY(i))/H)
  fx=new T.InstancedMesh(quad,mat,8);fx.frustumCulled=false
  fx.instanceMatrix.setUsage(T.DynamicDrawUsage)
  fx.renderOrder=79;chip.renderOrder=80;title.renderOrder=81
  root.add(chip,title,fx)
 }
 function paint(i,k){
  if(!ctx)build()
  const c=ctx,color=colors[k]
  c.clearRect(0,0,W,H)
  c.save();c.scale(.75,.75)
  c.beginPath();c.arc(128,128,127,0,2*PI)
  c.fillStyle=color;c.fill()
  const glaze=c.createRadialGradient(77,43,5,128,128,136)
  glaze.addColorStop(0,'#ffffff72');glaze.addColorStop(.66,'#ffffff02');glaze.addColorStop(1,'#381d693d')
  c.fillStyle=glaze;c.fill()
  c.strokeStyle='#ffffff88';c.lineWidth=6;c.lineCap='round'
  c.beginPath();c.arc(128,128,112,3.59,4.67);c.stroke()
  c.translate(128,129);c.scale(1.08,1.08)
  c.shadowColor='#42275266';c.shadowOffsetY=5
  tileMark(c,k);c.restore()
  c.fillStyle=color;c.fillRect(772,0,9,20)
  c.fillStyle='#fff1c5';c.fillRect(782,0,10,20)
  const name=rules.TILE[k].name
  c.font='bold 80px Q, sans-serif'
  const w=Math.min(535,c.measureText(name).width)
  width=(w+40)/H
  const x=212+w/2
  c.textAlign='center';c.lineJoin='round'
  c.save()
  c.shadowColor='#39225054';c.shadowOffsetY=7;c.shadowBlur=8
  c.strokeStyle='#fffdf6';c.lineWidth=17;c.strokeText(name,x,144,w)
  c.restore()
  c.strokeStyle='#fffdf6';c.lineWidth=14;c.strokeText(name,x,140,w)
  c.fillStyle='#372f60';c.fillText(name,x,140,w)
  c.font='bold 44px Q, sans-serif'
  const tag='Ô '+String(i).padStart(2,'0')
  c.lineWidth=10;c.strokeText(tag,x,54);c.fillText(tag,x,54)
  for(const side of [-1,1]){
   c.save();c.translate(x+side*85,38);c.rotate(PI/4)
   c.fillStyle=color;c.lineWidth=6;c.strokeRect(-9,-9,18,18);c.fillRect(-9,-9,18,18);c.restore()
  }
  c.save();c.translate(816,142);c.scale(.45,.45)
  c.shadowColor='#55336f40';c.shadowOffsetY=2
  tileMark(c,k,color,11);c.restore()
  const uv=title.geometry.attributes.uv
  for(let j=0;j<4;j++)uv.setX(j,(192+(j%2)*width*H)/W)
  uv.needsUpdate=true;map.needsUpdate=true
 }
 function sparks(k,x,age){
  for(let i=0;i<8;i++){
   const side=i%2?1:-1,n=i>>1
   const t=T.MathUtils.clamp((age-.04-n*.115)/(1.12+n*.14),0,1)
   const a=PI*t,r=.14+.23*(1-(1-t)**3)
   let dx=side<0?x-.46-r:.55+width*.5+r,dy=.29*cos(n*2.4)+.22*sin(a)
   let spin=side*(t-.5)*1.3,sz=(.246+.112*(n%2))*sin(a)**.65
   switch(k){
    case 'hug':dy=-.42+.94*t-.04*n;dx+=side*(.24*(n%2)-.06)+.052*sin(7*t+n);spin*=.42;break
    case 'storm':dy=.42-1.04*t+.045*n;dx+=.061*sin(15*t+n)+side*.23*(n%2);sz*=.74+.44*sin(13*t+n)**2;break
    case 'lucky':spin+=side*5*t;dy+=.18*sin(2*a+n);break
    case 'rest':dy=-.26+.8*t-.05*n;dx+=.05*cos(8*t)+side*.21*(n%2);spin=0;sz*=.84;break
    case 'random':dy=.08+.32*sin(5*t+n);spin*=.63;break
    case 'finish':dy=.47-t+.12*sin(a);dx+=side*.26*(n%2);spin+=t*4;break
    case 'start':dx+=.31*(.5-t);spin=0;break
    default:sz*=.72+.32*cos(9*t)
   }
   dummy.position.set(dx,dy,.32*sin(a+n));dummy.rotation.z=spin;dummy.scale.setScalar(sz)
   dummy.updateMatrix();fx.setMatrixAt(i,dummy.matrix)
  }
  fx.instanceMatrix.needsUpdate=true
 }
 function tick(t,pos,roll,hide){
  if(roll){
   const elapsed=roll.age-rules.timing.walk-roll.n*rules.timing.step
   const next=(pos+roll.n)%rules.TILES.length
   if(elapsed<0||next!==index)reacted=false
   index=next
   end=t-elapsed+duration
  }else if(index!==pos||t<end-duration||hide)end=-Infinity
  age=t-end+duration
  if(!reacted&&age>=0){
   reacted=true
   if(!hide&&age<.6)onLand(rules.TILES[index])
  }
  root.visible=age>=0&&age<duration&&!hide
  shown=age>=0&&age<3.35&&!hide
  return !hide&&age>-.23&&age<duration?smooth(age,-.23,.21)*(1-smooth(age,duration-.36,duration)):0
 }
 function draw(camera,edge,reduced){
  if(!root.visible)return
  const k=rules.TILES[index]
  if(last!==index){paint(index,k);last=index}
  const enter=reduced?1:smooth(age,0,.22),exit=smooth(age,duration-.32,duration)
  const spring=reduced?0:sin(17*age)*exp(-4.5*age)
  const p=camera.projectionMatrix.elements,units=24/p[5]
  const space=Math.max(.12,Math.min(.40,edge)-.126)
  const h=Math.min(space*.79,.63*innerWidth/innerHeight/(width+2.1))
  const y=.126+space*.5+.056*(1-enter)+.03*exit
  root.position.set(0,(.5+.5*p[9]-y)*units,-12).applyQuaternion(camera.quaternion).add(camera.position)
  root.quaternion.copy(camera.quaternion)
  root.scale.setScalar(h*units*(.76+.24*enter+.06*spring)*(1-.18*exit))
  chip.material.opacity=title.material.opacity=enter*(1-exit)
  title.position.set(.56,0,0);title.scale.set(width,1,1)
  let x=-width/2-.055,bob=0,tilt=0,scale=1,turn=0
  if(!reduced){
   const wave=sin(age*5),kick=exp(-2.65*age)
   switch(k){
    case 'hug': scale+=.16*Math.max(0,sin(12*age))**4*(1-.34*age);break
    case 'storm': x+=.066*sin(38*age)*kick;tilt=.29*cos(29*age)*kick;break
    case 'lucky': tilt=2*PI*smooth(age,0,.69);bob=.08*Math.sin(PI*smooth(age,0,.69));break
    case 'rest': bob=.039*wave;scale+=.042*wave;break
    case 'random': tilt=.25*sin(3.7*age);bob=.034*cos(age*3.7);break
    case 'finish': turn=.52*sin(10*age)*(1-.35*age);tilt=-.1*wave;break
    case 'start': x+=.38*(1-enter)-.09*spring;tilt=.15*spring;break
    default: bob=.18*Math.abs(sin(9*age))*kick;tilt=.22*spring
   }
  }
  fx.visible=!reduced&&age<1.95
  if(fx.visible)sparks(k,x,age)
  chip.position.set(x,bob,0)
  chip.rotation.set(-.31-.16*spring,turn-.26-.63*(1-enter),tilt)
  chip.scale.set(scale*(1-.13*spring),scale*(1+.14*spring),1)
 }
 return {tick,draw,prepare(){if(!ctx)build()},busy:()=>root.visible,get state(){return shown?{age,index}:null}}
}
