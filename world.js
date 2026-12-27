import {makeLanding} from './landing.js'
import {makeFloatCards} from './float-cards.js'
import {makeLift} from './lift.js'
import {makeVfx} from './vfx.js'
import {makeDraw} from './deal.js'
import {makeTotal,scoreSpace} from './total.js'
import {shore,shoreZ} from './shore.js'
import {createBean} from './bean.js'
import {createTalk} from './talk.js'
import {felt,woodgrain,tile,tileMark} from './textures.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const pi=Math.PI,scene=new T.Scene(),camera=new T.PerspectiveCamera(25,1,.1,80)
const distance=22
export const lite=/Android/i.test(navigator.userAgent)||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4||location.search.includes('lite')
document.body.classList.toggle('lite',lite)
const renderer=new T.WebGLRenderer({alpha:true,antialias:!lite,powerPreference:lite?'low-power':'default',canvas:document.querySelector('canvas')})
const R=window.EmCoinRules
const beach=shore(scene,lite)
// Blend distant scenery into the sky when the score widens the framing.
if(!beach.backdrop){
 scene.background=new T.Color(beach.landscape.rotation.y?'#a6e7fa':'#f8d7ff')
 scene.fog=new T.Fog(scene.background,30,53)
}
function group(parent=scene,x=0,y=0,z=0){
 const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
}
const base=group(),die=group(),pawn=group(),white='#fffdf3',gold='#ffcf78',wood='#d59151'
const geometry=new Map(),material=new Map()
function mesh(p,g,c,x,y,z){
 if(!material.has(c))material.set(c,new T.MeshLambertMaterial({color:c}))
 const m=new T.Mesh(g,c.isMaterial?c:material.get(c));m.position.set(x,y,z);p.add(m);return m
}
function shape(key,create){if(!geometry.has(key))geometry.set(key,create());return geometry.get(key)}
function box(p,c,x,y,z,w,h,d,r=0){
 return mesh(p,shape([w,h,d,r].join(),()=>r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)),c,x,y,z)
}
function tube(p,c,x,y,z,r,h,b=r,n=16){
 return mesh(p,shape('c'+[r,h,b,n],()=>new T.CylinderGeometry(r,b,h,n)),c,x,y,z)
}
function rock(p,c,x,y,z,r,h=r,d=r){
 const m=mesh(p,shape('rock',()=>new T.DodecahedronGeometry()),c,x,y,z);m.scale.set(r,h,d);return m
}
// Batch rigid pieces in local coordinates, keeping textured surfaces independent.
function bake(parent){
 parent.updateWorldMatrix(true,true)
 const inv=parent.matrixWorld.clone().invert(),parts=[],remove=[]
 parent.traverse(m=>{
  if(!m.isMesh||m.material.map||m.material.transparent)return
  const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld))
  g.deleteAttribute('uv')
  const a=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<a.length;i+=3)m.material.color.toArray(a,i)
  g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g);remove.push(m)
 })
 remove.forEach(m=>m.removeFromParent())
 parent.add(new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true})))
}
function paint(p,x,y,z,w,d,f,size=256,height=size){
 const a=document.createElement('canvas');a.width=size;a.height=height
 const ctx=a.getContext('2d');ctx.scale(size/256,height/256);f(ctx)
 const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const m=mesh(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z)
 m.rotation.x=-pi/2;return m
}
const shadows=[]
function shadow(p,x,y,z,w,d){
 const m=paint(p,x,y,z,w,d,c=>{let g=c.createRadialGradient(128,128,2,128,128,128);g.addColorStop(0,'#326699a0');g.addColorStop(.6,'#3787a743');g.addColorStop(1,'#10224400');c.fillStyle=g;c.fillRect(0,0,256,256)},64)
 if(p!==scene)shadows.push(m);return m
}
function batchPrints(items,cols,rows,size){
 const atlas=document.createElement('canvas')
 atlas.width=cols*size;atlas.height=rows*size
 const ctx=atlas.getContext('2d')
 base.updateMatrixWorld()
 const pieces=items.map((m,i)=>{
  const x=i%cols,y=Math.floor(i/cols)
  ctx.drawImage(m.material.map.image,x*size,y*size,size,size)
  const g=m.geometry.applyMatrix4(m.matrixWorld),uv=g.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setXY(j,(x+uv.getX(j))/cols,(rows-1-y+uv.getY(j))/rows)
  m.removeFromParent()
  return g
 })
 const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const batch=new T.Mesh(mergeGeometries(pieces),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 scene.add(batch)
 return batch
}
scene.add(new T.HemisphereLight(0xfffffc,0xafdfff,2.14))
const sun=new T.DirectionalLight(0xfff3dd,1.88);sun.position.set(-6,12,4);scene.add(sun)
// Rounded slabs use independent corner and bevel radii.
function slab(y,w,h,d,r,color){
 const b=Math.min(.056,h*.36),x=w/2-b,z=d/2-b
 const s=new T.Shape()
 s.moveTo(-x+r,-z)
 s.lineTo(x-r,-z);s.quadraticCurveTo(x,-z,x,-z+r)
 s.lineTo(x,z-r);s.quadraticCurveTo(x,z,x-r,z)
 s.lineTo(-x+r,z);s.quadraticCurveTo(-x,z,-x,z-r)
 s.lineTo(-x,-z+r);s.quadraticCurveTo(-x,-z,-x+r,-z)
 const g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:8})
 mesh(base,g,color,0,y-h+b,0).rotation.x=-pi/2
}
slab(-.48,12.98,.33,9.12,1.16,'#328998')
slab(-.42,13.14,.095,9.28,1.2,'#ffd481')
slab(-.15,13.21,.3,9.35,1.22,'#d48845')
slab(-.035,13.22,.15,9.36,1.22,'#ffda92')
slab(0,12.96,.09,9.1,1.1,'#f0b76e')
slab(.044,12.68,.082,8.86,1.04,'#fff4d6')
slab(.079,9.54,.061,5.8,.78,'#efba6e')
slab(.114,9.44,.06,5.7,.73,'#42b2b6')
paint(base,0,.004,0,12.85,9,woodgrain,512)
paint(base,0,.12,0,9.36,5.62,felt,1024,616)
const stones=group(),decks=[]
const labels=[],positions=[],colors={normal:'#68d7ed',storm:'#aba0fa',hug:'#ff95aa',lucky:'#ffc15b',rest:'#b9e872',random:'#8296eb',finish:'#ff8279',start:'#ff9660'}
for(let i=0;i<30;i++){
 let x,z
 if(i<=9){x=5.53-i*11.06/9;z=3.64}
 else if(i<=15){x=-5.53;z=3.64-(i-9)*7.28/6}
 else if(i<=24){x=-5.53+(i-15)*11.06/9;z=-3.64}
 else{x=5.53;z=-3.64+(i-24)*7.28/6}

 const corner=i%15===0||i%15===9
 if(corner){x*=.976;z*=.958}
 else if(Math.abs(z)===3.64){x*=.972;z+=Math.sign(z)*.055}
 else{z*=.963;x+=Math.sign(x)*.04}
 positions.push([x,z])
 const k=R.TILES[i],r=corner?.585:.532
 const sides=lite?24:40
 tube(stones,'#b89362',x,.079,z,r+.012,.07,r+.04,sides)
 tube(stones,'#fffdf6',x,.151,z,r,.092,r+.01,sides)
 tube(stones,colors[k],x,.21,z,r-.038,.045,r-.018,sides)
 labels.push(paint(base,x,.236,z,2*r-.072,2*r-.072,c=>tile(c,k,i,colors[k]),lite?128:256))
}
bake(stones)
const symbols=batchPrints(labels,6,5,lite?128:256)
// One atlas for all upright number badges so camera pitch never flattens the digits.
const numbers=positions.map(([x,z],i)=>{
 const side=(i>9&&i<15)||i>24||i===0
 const badge=paint(base,x-(side?Math.sign(x)*.39:0),.365,z-(side?-.07:.15),.455,.323,c=>{
  c.fillStyle='#fffdf4';c.beginPath();c.roundRect(4,10,248,236,109);c.fill()
  c.lineWidth=9;c.strokeStyle='#327585';c.stroke()
  c.fillStyle='#174c62';c.textAlign='center';c.font='900 176px "Trebuchet MS",Arial'
  c.fillText(i,128,190,207)
 },128)
 badge.rotation.x=-.54
 return badge
})
const badges=batchPrints(numbers,6,5,128)
badges.renderOrder=2
// One contiguous vertex range per tile in each of the three shared meshes.
const batches=[stones.children[0],symbols,badges].map(m=>{
 m.geometry.computeBoundingSphere()
 m.geometry.boundingSphere.radius+=1
 const attr=m.geometry.attributes.position
 return {attr,rest:attr.array.slice(),stride:attr.count/positions.length}
})
function emotionCover(c){
 const wash=c.createLinearGradient(0,0,0,256)
 wash.addColorStop(0,'#70c6e0');wash.addColorStop(.65,'#ffc2be');wash.addColorStop(1,'#ffe692')
 c.beginPath();c.roundRect(0,0,256,256,12);c.clip()
 c.fillStyle=wash;c.fillRect(0,0,256,256)
 function circle(x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,2*pi);c.fillStyle=color;c.fill()
 }
 for(const [x,y,r] of [[26,94,32],[212,70,13],[200,213,44],[41,198,9]]){
  circle(x,y,r,'#ffffff3d');circle(x-r*.4,y-r*.44,r*.18,'#ffffffaa')
 }
 c.textAlign='center';c.font='900 35px Arial';c.fillStyle='#3084a0'
 c.fillText('CẢM XÚC',128,49);c.fillStyle='white';c.fillText('CẢM XÚC',128,46)
 circle(128,132,59,'#fff9da');circle(128,132,52,'#ffca54')
 for(const x of [110,146])circle(x,122,6,'#603949')
 for(const x of [96,160])circle(x,137,7,'#fd9178')
 c.strokeStyle='#603949';c.lineWidth=6;c.lineCap='round'
 c.beginPath();c.arc(128,133,19,.18*pi,.82*pi);c.stroke()
}
const deckShadows=[]
for(const [type,x] of [['sit',-3.56],['emo',-1.8],['ref',1.8],['care',3.56]]){
 const sign=Math.sign(x),outer=Math.abs(x)>3
 const deck=group(scene,x,.13,outer?-.12:.18)
 deck.rotation.y=sign*(outer?-.095:.028)
 const shade=shadow(scene,x+.06,.131,deck.position.z+.05,2.79,3.85)
 shade.updateMatrixWorld();deckShadows.push(shade)
 for(let i=0;i<3;i++){
  const layer=group(deck,0,.051+i*.092,0)
  layer.rotation.y=(i-2)*.036*sign
  box(layer,i%2?'#aed7da':white,0,0,0,1.48,.105,2.26,.05)
 }
 const src='./print-assets/'+type+'01_back.webp'
 const top=paint(deck,0,.292,0,1.42,2.2,type==='emo'?emotionCover:c=>c.clearRect(0,0,256,256),256,396)
 bake(deck)
 decks.push({type,deck,top})
 if(type==='emo')continue
 const img=new Image()
 img.onload=()=>{
  const map=top.material.map,ctx=map.image.getContext('2d')
  ctx.beginPath();ctx.roundRect(0,0,256,256,12);ctx.clip()
  ctx.drawImage(img,0,0,256,256);map.needsUpdate=true
  window.dispatchEvent(new Event('deckready'))
 }
 img.src=window.printCards?.[src]||src
}
const deckShade=batchPrints(deckShadows,2,2,64)
shadow(base,0,-.98,0,21,15)
batchPrints(shadows,4,4,64)
bake(base)
const pivot=group(die)
// Pearl shell with a cool reflected edge along its underside.
const shell=new RoundedBoxGeometry(1.81,1.81,1.81,3,.34)
const tint=[],pearl=new T.Color('#fff4d6'),mint=new T.Color('#69d9d1')
for(let i=0;i<shell.attributes.position.count;i++){
 const y=shell.attributes.position.getY(i)
 tint.push(...pearl.clone().lerp(mint,.82*(1-T.MathUtils.smoothstep(y,-.94,.24))).toArray())
}
shell.setAttribute('color',new T.Float32BufferAttribute(tint,3))
const angles=[[0,0],[-pi/2,0],[0,pi/2],[0,-pi/2],[pi/2,0],[0,pi]]
angles.forEach(([a,b],i)=>{
 const side=group(pivot);side.rotation.set(a,b,0)
 const dots=[[0],[-4,4],[-4,0,4],[-4,-2,2,4],[-4,-2,0,2,4],[-4,-2,-1,1,2,4]][i]
 for(let v of dots){
  const x=(v-Math.round(v/3)*3)*.435,y=Math.round(v/3)*.435,r=i?.133:.18
  tube(side,'#fff9dc',x,y,.906,r+.028,.012,undefined,16).rotation.x=pi/2
  const m=tube(side,i===0?'#ff795e':'#117c99',x,y,.915,r,.014,r+.012,16)
  m.rotation.x=pi/2
 }
})
bake(pivot)
mesh(pivot,shell,new T.MeshPhongMaterial({vertexColors:true,specular:0xa7ffe9,shininess:42,emissive:0x243537}),0,0,0)
const contact=shadow(scene,.12,.135,0,3.6,3)
// Both dice share the same shell, pips and shadow texture.
const other=die.clone(),otherShadow=contact.clone()
otherShadow.material=contact.material.clone()
scene.add(other,otherShadow)
const dice=[{cube:die,body:pivot,shadow:contact},{cube:other,body:other.children[0],shadow:otherShadow}]
const token=group(pawn)
tube(token,'#e67926',0,.1,0,.45,.19,.52,32)
tube(token,gold,0,.21,0,.46,.08,.48,32)
const coin=group(token,0,.75,0);coin.rotation.x=-.43
tube(coin,gold,0,0,0,.55,.24,.55,32).rotation.x=pi/2
tube(coin,'#f5931a',0,0,.12,.44,.03,.44,32).rotation.x=pi/2
for(let i of [-1,1])rock(coin,'#7bd944',i*.19,.62,0,.27,.125,.12).rotation.z=i*.57
bake(token)
paint(coin,0,0,.15,.82,.82,c=>{c.fillStyle=white;c.font='bold 200px Georgia';c.textAlign='center';c.fillText('♥',128,197)}).rotation.x=0
// Reuse two contact lights as the coin passes. Neither casts a real-time shadow.
function halo(c){
 const g=c.createRadialGradient(128,128,0,128,128,128)
 for(const [u,color] of [[0,'#fff6a49c'],[.5,'#fff181aa'],[.61,'#ffaf16ee'],[.67,'#fffdf2'],[.74,'#fffec2'],[.78,'#ffb020'],[.84,'#ffd34088'],[1,'#ffcf2000']])g.addColorStop(u,color)
 c.fillStyle=g;c.fillRect(0,0,256,256)
}
const aura=paint(scene,0,.25,0,1.58,1.58,halo,128)
aura.renderOrder=1
const trail=aura.clone();trail.material=aura.material.clone();scene.add(trail)
const marker=paint(pawn,0,1.72,0,.69,.69,c=>{
 c.lineJoin='round';c.lineCap='round'
 const arrow=new Path2D('M52 83L128 145L204 83')
 for(const [w,color] of [[74,'#99430c'],[64,'#fff'],[37,'#ff9614']]){
  c.strokeStyle=color;c.lineWidth=w;c.stroke(arrow)
 }
},96)
const burst=paint(pawn,0,.73,0,2.82,2.82,()=>{},192)
let burstKind
function prepareBurst(kind){
 if(burstKind===kind)return
 burstKind=kind
 const map=burst.material.map,c=map.image.getContext('2d')
 c.clearRect(0,0,256,256)
 for(let i=0;i<8;i++){
  const a=(i+.5)*pi/4
  c.save();c.translate(128+Math.cos(a)*99,128+Math.sin(a)*95)
  c.rotate(kind==='start'?a+pi:.28*Math.cos(a))
  const r=i%2?.23:.16
  c.scale(r,r);tileMark(c,kind,colors[kind],12);c.restore()
 }
 map.needsUpdate=true
}
const contactLift=new Float32Array(positions.length)
let lastContact=0
const tableRoot=group()
for(const obj of [...scene.children]){
 if(obj!==tableRoot&&obj!==beach.landscape&&!obj.isLight)tableRoot.add(obj)
}
const updateTotal=makeTotal(scene),arrival=makeLanding(scene,R,colors,reactToLanding)
// Where the coin is after a fractional number of steps.
function coinAt(pos,progress){
 const i=Math.floor(progress),index=(pos+i)%positions.length,[x,z]=positions[index],b=positions[(index+1)%positions.length]
 const u=reduced.matches?progress-i:T.MathUtils.clamp((progress-i-toeOff)/(1-toeOff),0,1)
 const travel=u*(.72+.28*u*(3-2*u)),dx=b[0]-x,dz=b[1]-z
 return {x:x+dx*travel,z:z+dz*travel,dx,dz,u,arc:reduced.matches?0:4*u*(1-u)}
}
const vfx=makeVfx(tableRoot,{timing:R.timing,tiles:R.TILES,colors,positions,coinAt,lite})
const draw=makeDraw(scene,camera)
const deckHalo=paint(tableRoot,0,0,0,2.44,3.22,c=>{
 c.scale(256/244,256/322)
 c.beginPath();c.roundRect(44,44,156,234,12)
 c.shadowColor='#ffa000';c.shadowBlur=24;c.lineWidth=21;c.strokeStyle='#ffb82bc9';c.stroke()
 c.shadowColor='#fff254';c.shadowBlur=13;c.lineWidth=13;c.strokeStyle='#ffe74b';c.stroke()
 c.shadowBlur=7;c.strokeStyle='#fffda8';c.lineWidth=6;c.stroke()
 c.strokeStyle='white';c.lineWidth=5;c.stroke()
 for(const [x,y,r] of [[46,48,24],[69,23,10],[199,265,21]]){
  c.beginPath();c.moveTo(x,y-r)
  for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]])c.quadraticCurveTo(x,y,x+a*r,y+b*r)
  c.fillStyle='white';c.fill()
 }
},192,256)
deckHalo.renderOrder=5
const deckArrow=paint(tableRoot,0,0,0,1.03,1.03,c=>{
 c.beginPath();c.moveTo(128,203);c.lineTo(43,77);c.lineTo(213,77);c.closePath()
 c.lineJoin='round';c.lineWidth=30
 c.shadowBlur=18;c.shadowColor='#62312099';c.shadowOffsetY=12
 c.strokeStyle='#fff';c.stroke();c.shadowColor='transparent'
 const fill=c.createLinearGradient(0,75,0,206)
 fill.addColorStop(0,'#ffeb59');fill.addColorStop(1,'#ff822e')
 c.fillStyle=fill;c.fill()
 c.lineWidth=9;c.strokeStyle='#ffac29';c.stroke()
 c.strokeStyle='#fff9b6';c.lineCap='round'
 c.beginPath();c.moveTo(78,98);c.lineTo(174,98);c.stroke()
},128)
deckArrow.material.depthTest=false
deckArrow.renderOrder=10
deckArrow.visible=deckHalo.visible=false
let cueDeck=null,cueTime=0
const floating=makeFloatCards(tableRoot,camera,decks,()=>reduced.matches)
export const layCards=floating.set
export const cardAt=floating.at
export function setDrawCue(type){
 const d=decks.find(d=>d.type===type)
 if(d!==cueDeck){
  cueTime=performance.now()/1000
  if(cueDeck){cueDeck.release=cueTime;cueDeck.releasePulse=cueDeck.pulse}
 }
 cueDeck=d
 deckArrow.visible=deckHalo.visible=!!d
}
export function revealCard(type,img){
 if(!reduced.matches)draw.start(decks.find(d=>d.type===type).top,img)
}
export const cancelDraw=draw.stop
let tablePress=-Infinity
let guide
export function enableGuide(wanted){
 if(!guide)guide=createGuide()
 guide.root.visible=wanted??!guide.root.visible
 if(guide.root.visible)guide.bean.play('wave')
 else guide.talk.stop()
 return guide.root.visible
}
const moods={angry:'angry',hope:'anticipation',happy:'joy',trust:'trust',fear:'fear',wow:'surprise',sad:'sadness',disgust:'disgust'}
export function guideAction(kind,value){
 if(!guide?.root.visible)return
 if(kind==='mood')guide.bean.play(moods[value]||value)
 if(kind==='talk')guide.talk.say(value)
 if(kind==='motion')guide.motion=value
 if(kind==='skin')guide.bean.dress(value)
}
function createGuide(){
 const root=group(),body=group(root)
 root.visible=false;root.position.set(-7.5,-1.04,.35)
 body.scale.setScalar(1.2)
 const under=shadow(root,0,.003,0,1.9,1.3)
 under.renderOrder=1
 return {root,body,bean:createBean(body,{group,mesh,rock,bake,gold,white}),motion:'idle',talk:createTalk(),shadow:under}
}
// Signed distance to the rounded board edge, with a short hop down to the sand.
function edgeDistance(x,z){
 const a=Math.abs(x)-5.4,b=Math.abs(z)-3.47
 return Math.hypot(Math.max(0,a),Math.max(0,b))+Math.min(0,Math.max(a,b))-1.2
}
const projected=new T.Vector3()
function placeGuide(g,x,z){
 const px=x,pz=z
 // Keep the head within reach when the camera turns or the viewport changes.
 for(let i=0;i<3;i++){
  x=T.MathUtils.clamp(x,beach.backdrop?-11.4:-12,beach.backdrop?11.4:12)
  z=T.MathUtils.clamp(z,shoreZ(x)+.38,8)
  const edge=edgeDistance(x,z),step=T.MathUtils.smoothstep(edge,0,.76)
  const y=.14-1.18*step+.26*Math.sin(pi*step)
  g.root.position.set(x,y,z)
  projected.set(x,y+1,z).project(camera)
  const dx=projected.x-T.MathUtils.clamp(projected.x,-.92,.92)
  const dy=projected.y-T.MathUtils.clamp(projected.y,-.59,.70)
  if(i===2||Math.abs(dx)+Math.abs(dy)<.001)break
  const offset=dx*distance/camera.projectionMatrix.elements[0]
  const depth=dy*distance/(.53*camera.projectionMatrix.elements[5])
  x+=-Math.cos(yaw)*offset+Math.sin(yaw)*depth
  z+=Math.sin(yaw)*offset+Math.cos(yaw)*depth
 }
 return Math.abs(px-x)+Math.abs(pz-z)>.001
}
// Project the cue once per visit. The guide walks on the same surface as when dragged.
export function pointGuide(target,t,outfit){
 if(reduced.matches||gesture||guide?.visit)return false
 if(!guide)guide=createGuide()
 const g=guide,home=g.root.position.clone(),guest=!g.root.visible
 if(guest)g.motion='idle'
 const board=typeof target==='string'
 const aimAt=board?(target==='dice'?new T.Vector3(0,.5,0):decks.find(d=>d.type===target).top.getWorldPosition(new T.Vector3())).project(camera):null
 const rect=board?null:target.getBoundingClientRect()
 const x=board?aimAt.x:(rect.left+rect.right)/innerWidth-1
 const y=board?aimAt.y:1-(rect.top+rect.bottom)/innerHeight
 const side=x<-.39?-1:x>.39?1:home.clone().project(camera).x<x?1:-1
 const offset=board?1.98*camera.projectionMatrix.elements[0]/distance:.23
 ray.setFromCamera({x:T.MathUtils.clamp(x-side*offset,-.83,.83),y:board?y-.19:-.51},camera)
 ground.constant=board?-.14:1.03
 if(!ray.ray.intersectPlane(ground,hit))return false
 if(guest){
  g.bean.dress(outfit.skin)
  g.root.visible=true
  placeGuide(g,-side*7.5*Math.cos(yaw),side*7.5*Math.sin(yaw))
  home.copy(g.root.position)
 }
 const d=Math.hypot(hit.x-home.x,hit.z-home.z)
 g.visit={start:t,home,from:home,to:hit.clone(),duration:T.MathUtils.clamp(d/4.8,.55,1.85),side,guest,board,target}
 return true
}
export function stopPoint(t,grab=false){
 const g=guide,v=g?.visit
 if(!v)return
 if(!v.board)v.target.classList.remove('buddyTarget')
 if(grab){
  g.visit=null;g.root.scale.setScalar(1)
  if(v.guest)canvas.dispatchEvent(new Event('guideadopt'))
  return
 }
 if(v.back)return
 v.back=true;v.start=t;v.from=g.root.position.clone();v.to=v.home
 v.initial=g.root.scale.x
 v.duration=T.MathUtils.clamp(Math.hypot(v.to.x-v.from.x,v.to.z-v.from.z)/6,.32,1.55)
}
function visitTarget(g,t){
 const v=g.visit,age=Math.max(0,t-v.start),u=Math.min(1,age/v.duration)
 const k=u*(.6+.4*u*(3-2*u))
 placeGuide(g,T.MathUtils.lerp(v.from.x,v.to.x,k),T.MathUtils.lerp(v.from.z,v.to.z,k))
 v.heading=Math.atan2(v.to.x-v.from.x,v.to.z-v.from.z)
 v.moving=u<1
 if(v.guest)g.root.scale.setScalar(v.back?v.initial*(1-T.MathUtils.smoothstep(u,.68,1)):T.MathUtils.smoothstep(age,0,.22))
 if(u<1)return
 if(v.back){
  if(v.guest)g.root.visible=false
  g.root.scale.setScalar(1);g.visit=null
 }else if(age>v.duration+2.3)stopPoint(t)
 else if(!v.board&&!v.marked){v.target.classList.add('buddyTarget');v.marked=true}
}
const across=new T.Vector3()
function reactToLanding(kind){
 if(!guide?.root.visible||guide.drag!=null||guide.visit||reduced.matches)return
 guide.bean.play('land:'+kind)
}
function animateGuide(t,focus){
 const g=guide
 if(g.visit)visitTarget(g,t)
 const visit=g.visit,walk=visit?visit.moving:g.motion==='walk'&&!g.bean.reacting,floating=!visit&&g.motion==='float'
 const pos=g.root.position
 if(!visit&&g.drag==null&&focus<.1){
  const dir=g.direction||1
  const dx=walk?dir*Math.min(.06,t-(g.last||t))*g.bean.speed*g.body.scale.x:0
  const oldX=pos.x
  if(placeGuide(g,pos.x+dx,pos.z)&&walk&&(pos.x-oldX)*dir<Math.abs(dx)*.5)g.direction=-dir
 }
 g.last=t
 const behind=pos.x*Math.sin(yaw)+pos.z*Math.cos(yaw)<0
 const clearance=behind?Math.max(0,1.14-edgeDistance(pos.x,pos.z)*.56):0
 let lift=pos.y<0?Math.min(-pos.y+.14,clearance):0
 if(!floating&&pos.y>=.13){
  for(const {deck} of decks){
   const d=Math.max(Math.abs(pos.x-deck.position.x)-.85,Math.abs(pos.z-deck.position.z)-1.28)
   lift=Math.max(lift,.31*(1-T.MathUtils.smoothstep(d,-.1,.32)))
  }
  const d=Math.min(...dice.map(({cube})=>Math.hypot(pos.x-cube.position.x,pos.z-cube.position.z)))
  lift=Math.max(lift,.94*(1-T.MathUtils.smoothstep(d,.64,1.19)))
 }
 g.body.position.y=lift+focus*(.14-pos.y-lift)
 g.body.position.x=focus*(-6.3*Math.cos(yaw)+1.2*Math.sin(yaw)-pos.x)
 g.body.position.z=focus*(6.3*Math.sin(yaw)+1.2*Math.cos(yaw)-pos.z)
 g.shadow.position.y=(pos.y<.12?-1.035:.19)-pos.y
 g.shadow.visible=focus<.1
 g.shadow.material.opacity=floating?.48:.83
 const height=g.bean.update(t,{travel:visit?.heading,point:visit&&!walk&&!visit.back?visit.side:0,down:visit&&!visit.board,walk:walk&&focus<.1?g.direction||1:0,floating,lips:g.talk.lips(),dragged:g.drag!=null,view:yaw,x:pos.x,y:pos.y+lift,z:pos.z})
 // Anchor the speech bubble to the head on screen.
 const base=pos.y+g.body.position.y+1.2*(height||0),x=pos.x+g.body.position.x,z=pos.z+g.body.position.z
 const sx=v=>(v.x+1)*innerWidth/2,sy=v=>(1-v.y)*innerHeight/2
 const top=sy(projected.set(x,base+1.72,z).project(camera))
 across.set(x+Math.cos(yaw),base+.8,z-Math.sin(yaw)).project(camera)
 projected.set(x,base+.8,z).project(camera)
 g.talk.place({x:sx(projected),top,middle:sy(projected),radius:sx(across)-sx(projected),above:focus>.5})
}
const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),-1.24),hit=new T.Vector3()
const canvas=renderer.domElement
let tap=null,gesture=null
function aim(e){
 ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
}
canvas.addEventListener('pointerdown',e=>{
 if(!guide?.root.visible||!e.isPrimary||e.button!==0)return
 aim(e)
 if(!ray.intersectObject(guide.body,true).length){tap=null;return}
 stopPoint(performance.now()/1000,true)
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,start:performance.now()}
 canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointermove',e=>{
 if(gesture?.id!==e.pointerId)return
 if(guide.drag==null){
  if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<8)return
  tap=null;guide.drag=e.pointerId
  gesture.motion=guide.motion;guide.motion='float'
  document.getElementById('guideTools').hidden=true
 }
 aim(e)
 ground.constant=-1.24
 if(ray.ray.intersectPlane(ground,hit)){
  // The lower surface is farther along the same pointer ray.
  const amount=T.MathUtils.smoothstep(edgeDistance(hit.x,hit.z),.05,1.3)
  ground.constant+=amount*1.18
  ray.ray.intersectPlane(ground,hit)
  placeGuide(guide,hit.x,hit.z)
 }
})
canvas.addEventListener('pointerup',e=>{
 if(gesture?.id!==e.pointerId)return
 const now=performance.now()
 if(guide.drag==null&&now-gesture.start<420&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<8){
  if(tap&&now-tap.at<=400&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<32){
   tap=null;canvas.dispatchEvent(new CustomEvent('guideoptions',{detail:{x:e.clientX}}))
  }else{
   tap={at:now,x:e.clientX,y:e.clientY}
   if(!reduced.matches)guide.bean.play('jump')
  }
 }else tap=null
 if(gesture.motion)guide.motion=gesture.motion
 gesture=null;guide.drag=null;guide.released=now
})
canvas.addEventListener('lostpointercapture',e=>{
 if(gesture?.id===e.pointerId){
  if(gesture.motion)guide.motion=gesture.motion
  gesture=tap=null;guide.drag=null;guide.released=performance.now()
 }
})
export function touchedGuide(){return guide?.drag!=null||performance.now()-guide?.released<250}
// Share of the normal resolution to draw at; pace.js lowers it when the device cannot keep up.
let detail=1
export function setDetail(k){detail=k;resize()}
function resize(){
 const w=innerWidth,h=innerHeight,k=Math.max(9.45,17.6*h/w)
 const full=lite?Math.min(devicePixelRatio,1.25,960/w,Math.sqrt(480000/(w*h))):Math.min(devicePixelRatio,1.6,1920/w)
 renderer.setPixelRatio(Math.min(full,Math.max(full*detail,Math.sqrt(230000/(w*h)))))
 renderer.setSize(w,h,false)
 camera.aspect=w/h
 camera.fov=T.MathUtils.radToDeg(2*Math.atan(k/(2*distance)))
 camera.updateProjectionMatrix()
}
resize();addEventListener('resize',resize)
// Prepare every shader while the game opens, including effects that are still hidden.
// Otherwise the first roll stops for most of a second to build them.
export function warm(){
 updateTotal.prepare();arrival.prepare()
 // Reading the uniforms finishes each program now rather than at its first draw.
 return renderer.compileAsync(scene,camera).then(()=>renderer.info.programs.forEach(p=>p.getUniforms())).catch(()=>{})
}
let shot=0,focus=0,prev=0
const hops=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)')
let spin=-Infinity,occupied=0,yaw=0,lastYaw=0,entering=false
export function toggleNumbers(){return badges.visible=!badges.visible}
let tilt=0,magnification=beach.backdrop?.84:1
export function rotateBoard(delta,vertical=0,ratio=1){
 yaw+=delta
 tilt=T.MathUtils.clamp(tilt+vertical,-5,5)
 magnification=T.MathUtils.clamp(magnification*ratio,beach.backdrop?.49:.89,1.085)
}
export function idleMotion(){return !reduced.matches}
const props=makeLift(camera,reduced,scene)
// Floating cards have their own spring; everything else on the table uses the general lift.
let card=false
export const lift={...props,
 start(target){card=!!target.card;card?floating.grab(target.card):props.start(target)},
 move(x,y){card?floating.drag(x,y):props.move(x,y)},
 release(){card?floating.letGo():props.release();card=false}
}
document.addEventListener('pointerdown',floating.wake,{passive:true,capture:true})
export function busy(){return arrival.busy()||lift.busy()||guide?.visit||draw.busy||floating.busy||hops.size||beach.busy()||performance.now()-Math.max(spin,tablePress)<840}
export const announcing=()=>arrival.busy()
// Where the pawn is on the screen.
export function pawnSpot(){
 const v=token.getWorldPosition(new T.Vector3()).project(camera)
 return {x:(1+v.x)*innerWidth/2,y:(1-v.y)*innerHeight/2}
}
export function deckOrigin(type){
 const d=decks.find(d=>d.type===type)
 const p=d.top.getWorldPosition(new T.Vector3())
 const width=1.42*innerHeight*camera.projectionMatrix.elements[5]/(-2*p.clone().applyMatrix4(camera.matrixWorldInverse).z)
 const v=p.project(camera)
 return {type,x:(1+v.x)*innerWidth/2,y:(1-v.y)*innerHeight/2,width,incline:58-shot*5-tilt,cover:d.top.material.map.image,angle:Math.atan2(Math.sin(d.deck.rotation.y-yaw),Math.cos(d.deck.rotation.y-yaw))}
}
export function boardHit(e,press=false,grab=false){
 aim(e)
 const now=performance.now()
 if(guide?.root.visible&&ray.intersectObject(guide.body,true).length)return 'guide'
 const card=floating.hit(ray)
 if(card)return grab?{node:tableRoot,card}:'seen:'+card
 if(cueDeck&&ray.intersectObject(deckArrow).length)return grab?{node:cueDeck.deck}:press?deckOrigin(cueDeck.type):cueDeck.type
 if(ray.intersectObject(token,true).length||(grab&&marker.visible&&ray.intersectObject(marker).length)){
  if(press&&!reduced.matches){spin=now;hops.set(occupied,now)}
  return grab?{node:pawn,visual:token}:'coin'
 }
 const dieHit=dice.find(d=>ray.intersectObject(d.body,true).length)
 if(dieHit)return grab?{node:dieHit.cube,shell:dieHit.body.children.find(m=>m.geometry===shell)}:'die'
 for(const d of decks)if(ray.intersectObject(d.deck,true).length){
  if(press&&d!==cueDeck&&!reduced.matches)d.time=now
  return grab?{node:d.deck}:press?deckOrigin(d.type):d.type
 }
 const badge=badges.visible&&ray.intersectObject(badges)[0]
 const hit=badge||ray.intersectObject(stones.children[0])[0]
 if(hit){
  const i=Math.floor(hit.faceIndex/(badge?2:batches[0].stride/3))
  if(press&&!reduced.matches){
   hops.set(i,now)
   if(i===occupied)spin=now
  }
  return i
 }
 if(ray.intersectObject(base,true).length){
  if(press&&!reduced.matches)tablePress=now
  return 'table'
 }
 const prop=beach.pick(ray,press&&!reduced.matches,grab)
 if(grab)return prop
 if(prop)return 'prop:'+prop
}
function pop(age,delay){
 const u=T.MathUtils.clamp((age-delay)/.46,0,1)
 return 1+(u-1)**2*(2.48*(u-1)+1.48)
}
// One clock for contact, flight and tile lights, even when a frame is skipped.
const toeOff=.18
function animateTable(age,angle,t,pos,roll,progress){
 const now=performance.now()
 const intro=age<2.25,refresh=intro||entering
 const c=Math.cos(angle),s=Math.sin(angle)
 const reached=Math.floor(progress)
 const index=(pos+reached)%positions.length
 const moving=roll&&progress>0&&reached<roll.n
 const landing=roll&&reached===roll.n
 const since=roll?Math.max(0,roll.age-R.timing.walk-reached*R.timing.step):0
 // The same clock drives the pawn and the tiles, even after dropped frames.
 const impact=landing?T.MathUtils.clamp(since/.35,0,1):1
 const punch=landing&&!reduced.matches?Math.sin(pi*impact)**2:0
 let mask=0
 if(reached&&!reduced.matches){
  const duration=landing?.24:.112
  const u=Math.min(1,since/duration)
  if(u<1){
   // The tile yields on contact and returns flush, never rising above the board.
   const peak=landing?.31:.36
   const press=u<peak?1-(1-u/peak)**2:1-T.MathUtils.smoothstep(u,peak,1)
   contactLift[index]=-(landing?.085:.058)*press
   mask=1<<index
  }
 }
 const dirty=lastContact|mask
 lastContact=mask
 for(let i=0;i<positions.length;i++){
  const touched=dirty&(1<<i)
  if(touched&&!(mask&(1<<i)))contactLift[i]=0
  const lift=contactLift[i]
  const time=hops.get(i)
  if(!touched&&!refresh&&time==null&&angle===lastYaw)continue
  const u=time==null?1:Math.min(1,(now-time)/740),[x,z]=positions[i]
  const flight=T.MathUtils.clamp((u-.15)/.55,0,1)
  const jump=4*flight*(1-flight)
  const squeeze=u<.15?Math.sin(pi*u/.15):u<.7?-.85*Math.sin(pi*flight):u<.84?.79*Math.sin(pi*(u-.7)/.14):-.26*Math.sin(pi*(u-.84)/.16)
  const scale=pop(age,.18+i*.035)
  const w=scale*(1+squeeze*.19-lift*.22),h=scale*(1-squeeze*.78+lift*.6)
  for(const {attr,rest,stride} of batches){
   const face=attr===badges.geometry.attributes.position
   if(!touched&&!face&&!refresh&&time==null)continue
   const start=i*stride*3,end=start+stride*3
   for(let j=start;j<end;j+=3){
    const dx=rest[j]-x,dz=rest[j+2]-z
    attr.array[j]=x+(face?dx*c+dz*s:dx)*w
    attr.array[j+1]=.044+(rest[j+1]-.044)*h+lift+jump*.69+Math.max(0,scale-1)*1.4
    attr.array[j+2]=z+(face?dz*c-dx*s:dz)*w
   }
   if(!refresh&&!face)attr.addUpdateRange(start,end-start)
   attr.needsUpdate=true
  }
  if(u===1)hops.delete(i)
 }
 const light=(m,i,size,opacity)=>{
  const [x,z]=positions[i],r=i%15===0||i%15===9?1.09:1
  m.position.set(x,.25+contactLift[i]*1.12,z)
  m.scale.setScalar(size*r*pop(age,1.77));m.material.opacity=opacity
 }
 const pulse=reduced.matches?0:.025*Math.sin(4*t)
 const cross=moving&&!reduced.matches?T.MathUtils.smoothstep(progress-reached,toeOff,.97):0
 light(aura,index,moving?1.04-.1*cross:1.04+pulse+.19*punch,1-cross)
 trail.visible=!!moving&&!reduced.matches
 if(trail.visible)light(trail,(index+1)%positions.length,.94+.1*cross,cross)
 marker.visible=!moving
 marker.position.y=1.72+pulse*1.4+.18*punch
 lastYaw=angle;entering=intro
 deckShade.material.opacity=.45*T.MathUtils.smoothstep(age,1.09,1.69)
 for(const d of decks)if(refresh||d===cueDeck||d.time!=null||!reduced.matches){
  const u=d.time==null?1:Math.min(1,(now-d.time)/420),v=Math.sin(pi*2*u)*(1-u)
  const k=pop(age,{sit:1.09,emo:1.21,ref:1.33,care:1.45}[d.type])
  d.deck.scale.set(1+.09*v,1-.48*v,1+.09*v).multiplyScalar(k)
  const float=reduced.matches?0:.016*(1+Math.sin(t*1.8+d.deck.position.x))
  d.deck.position.y=.13+Math.sin(pi*Math.min(1,k))*.39+float+.29*Math.sin(pi*u)
  
  d.deck.rotation.z=.09*v
  const dt=Math.max(0,t-cueTime),strength=reduced.matches?1:T.MathUtils.smoothstep(dt,0,.32)
  if(d===cueDeck){
   d.pulse=reduced.matches?0:(.5-.5*Math.cos(dt*4.65))*strength
  }else if(d.pulse){
   d.pulse=d.releasePulse*(1-T.MathUtils.smoothstep(t-d.release,0,.28))
  }
  if(d.pulse){
   d.deck.position.y+=.145*d.pulse
   d.deck.rotation.z+=.031*d.pulse
  }
  if(d===cueDeck){
   const pulse=d.pulse
   deckHalo.position.copy(d.deck.position);deckHalo.position.y+=.3
   deckHalo.quaternion.copy(d.deck.quaternion);deckHalo.rotateX(-pi/2)
   deckHalo.material.opacity=strength*(.76+.24*pulse)
   deckHalo.scale.setScalar(k*(1+.036*pulse))
  }
  if(u===1)d.time=null
 }
}
export function frame(t,pos,roll,view,instant=false,reading=false,result=null,age=Infinity){
 lift.restore()
 occupied=pos
 const pulse=Math.min(1,(performance.now()-tablePress)/650)
 tableRoot.position.y=.27*Math.sin(pi*pulse)+(reduced.matches?0:vfx.thump(roll))
 tableRoot.scale.y=1-.105*Math.sin(4*pi*pulse)*(1-pulse)
 const elapsed=roll?roll.age-R.timing.walk:0
 const progress=roll?T.MathUtils.clamp(elapsed/R.timing.step+1e-8,0,roll.n):0
 animateTable(age,yaw,t,pos,roll,progress)
 const i=Math.floor(progress),index=(pos+i)%positions.length
 let [x,z]=positions[index],f=0,arc=0,leanX=0,leanZ=0,activity=0
 const press=contactLift[index]
 let support=press
 if(roll){
  f=Math.min(1,roll.age/1.24)
  const remaining=roll.n*R.timing.step-elapsed
  activity=T.MathUtils.smoothstep(elapsed,-.11,0)*T.MathUtils.smoothstep(remaining,-.34,0)
  if(i<roll.n&&progress>0){
   const at=coinAt(pos,progress),{u,dx,dz}=at
   x=at.x;z=at.z
   if(!reduced.matches){
    arc=at.arc
    // Tip back on takeoff, then lean into the landing along the current edge.
    const tilt=-.17*Math.sin(2*pi*u)
    leanX=dz*tilt;leanZ=-dx*tilt
    support*=1-T.MathUtils.smoothstep(u,0,.14)
   }
  }
 }
 const idle=reduced.matches?0:1-activity
 pawn.position.set(x,.25+support*1.12,z)
 token.position.set(0,.031+.39*arc+idle*.022*Math.sin(3*t),0)
 const stretch=.028*arc+support*1.05
 token.scale.set(.76-.45*stretch,.76+stretch,.76-.45*stretch)
 token.rotation.set(leanX,yaw+.19*idle*Math.sin(2*t),leanZ,'ZXY')
 pawn.scale.setScalar(pop(age,1.77))
 const twirl=Math.min(1,(performance.now()-spin)/830)
 if(twirl<1&&!roll){
  token.rotation.y+=2*pi*twirl*twirl*(3-2*twirl)
  const a=T.MathUtils.clamp((twirl-.115)/.69,0,1)
  token.position.y+=1.65*4*a*(1-a)+.17*Math.sin(pi*T.MathUtils.clamp((twirl-.805)/.195,0,1))
  token.scale.y*=1-.32*Math.sin(4*pi*twirl)*(1-twirl)
 }


 for(let i=0;i<2;i++){
 const {cube:die,body:pivot,shadow:contact}=dice[i],sign=i*2-1
 const value=(roll?.dice||result||[2,5])[i]
 if(roll)f=T.MathUtils.clamp((roll.age-i*.075)/1.16,0,1)
 if(!roll&&result)f=1
 // Match the six local face normals (+Z,+Y,+X,-X,-Y,-Z) to world up.
 const faces=[[-pi/2,0],[0,0],[0,pi/2],[0,-pi/2],[0,pi],[pi/2,0]]
 const end=faces[value-1],from=faces[(roll?.from?.[i]??[2,5][i])-1]
 const clamp=x=>Math.max(0,Math.min(1,x))
 const flight=clamp((f-.13)/.59),bounce=clamp((f-.72)/.23)
 const height=7*flight*(1-flight)+1.05*bounce*(1-bounce)
 const ease=T.MathUtils.smootherstep(f,.10,.75)
 const squash=-.18*Math.sin(pi*clamp(f/.13))+.08*Math.sin(pi*flight)-.18*Math.sin(pi*clamp((f-.68)/.12))-.06*Math.sin(pi*clamp((f-.92)/.08))
 die.rotation.set(0,sign*.31,.10*Math.sin(pi*bounce))
 pivot.rotation.set(T.MathUtils.lerp(from[0],sign*pi*4+end[0],ease),pi*2*ease,T.MathUtils.lerp(from[1],end[1],ease))
 die.scale.set(1-squash*.5,1+squash,1-squash*.5).multiplyScalar(.48)
 die.position.set(sign*(.34+.16*Math.sin(pi*flight)),.125+height+.435*(1+squash),.34+sign*(.72+.23*Math.sin(pi*flight)))
 if(!roll&&!reduced.matches)die.position.y+=.022*(1+Math.sin(t*2.15+i))
 contact.position.x=die.position.x+.12;contact.position.z=die.position.z
 contact.material.opacity=.74-height*.32;contact.scale.setScalar(.38+height*.2)
 const dieSize=pop(age,1.52+i*.10)
 die.scale.multiplyScalar(dieSize);contact.scale.multiplyScalar(dieSize)
 die.position.y+=.95*Math.sin(pi*Math.min(1,dieSize))
 }
 const blend=instant?1:1-Math.exp(-Math.min(.12,t-prev)*10);prev=t
 shot+=((reading?0:view)-shot)*blend
 focus+=(Number(reading)-focus)*blend
 const elevation=T.MathUtils.degToRad(32+shot*5+tilt)
 const depth=4.68*Math.abs(Math.cos(yaw))+6.61*Math.abs(Math.sin(yaw))
 const forest=T.MathUtils.smoothstep(-Math.cos(yaw),.35,1)
 camera.zoom=magnification*(.9-.08*forest-Math.abs(shot)*.085+.07*focus)/(1+.092*(depth-4.68))
 camera.position.setFromSphericalCoords(distance,pi/2-elevation,yaw+shot*.19)
 beach.update(yaw+shot*.19,reduced.matches?0:t)
 camera.lookAt(0,0,0)
 marker.quaternion.copy(camera.quaternion);burst.quaternion.copy(camera.quaternion)
 if(cueDeck){
  const bob=reduced.matches?0:.16*(1+Math.sin((t-cueTime)*6.4))
  deckArrow.quaternion.copy(camera.quaternion)
  deckArrow.position.copy(deckHalo.position)
  deckArrow.translateY(.43+1.12*Math.sin(elevation)+bob)
  deckArrow.material.opacity=Math.min(1,deckHalo.material.opacity*1.45)
 }
 camera.updateProjectionMatrix()
 camera.projectionMatrix.elements[9]=-((beach.backdrop?.66:1.45)+focus*.18-1.23*forest)/(2*distance*Math.tan(T.MathUtils.degToRad(camera.fov/2)))
 const mix=arrival.tick(t,pos,roll,reading||draw.busy||document.body.classList.contains('reading'))
 const landed=arrival.state,bloom=landed?landed.age/1.1:1
 burst.visible=bloom<.999&&!reduced.matches
 if(burst.visible){
  prepareBurst(R.TILES[landed.index])
  burst.scale.setScalar(.56+.72*Math.sqrt(bloom))
  burst.material.opacity=Math.sin(pi*Math.sqrt(bloom))
 }
 const scoreEdge=scoreSpace(camera,roll,depth,elevation,distance,R.timing,mix)
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
 if(guide?.root.visible){camera.updateMatrixWorld();animateGuide(t,focus)}
 camera.updateMatrixWorld()
 floating.update(t,roll||reading||document.body.classList.contains('reading'))
 draw.update(t)
 updateTotal(roll,camera,reduced.matches,R.timing,scoreEdge)
 arrival.draw(camera,scoreEdge,reduced.matches)
 if(reduced.matches)vfx.hide()
 else vfx.update(pos,roll,arrival.state)
 beach.backdrop?.(renderer,camera)
 lift.update(roll||reading||draw.busy)
 renderer.render(scene,camera)
 return renderer.info.render
}
