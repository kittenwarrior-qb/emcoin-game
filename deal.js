import * as T from 'three'

const smooth=T.MathUtils.smoothstep, mix=T.MathUtils.lerp
// Reuse one flexible sheet and one face texture for all the decks.
export function makeDraw(scene,camera){
 const root=new T.Group(),pivot=new T.Group(),sheet=new T.Group()
 scene.add(root);root.add(pivot);pivot.add(sheet);root.visible=false
 const geo=new T.PlaneGeometry(1,1,10,12)
 const pos=geo.attributes.position
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=792
 const face=new T.CanvasTexture(canvas)
 face.colorSpace=T.SRGBColorSpace
 face.repeat.x=-1;face.offset.x=1
 function side(which,map){
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({side:which,map,transparent:true,depthTest:false,depthWrite:false}))
  m.renderOrder=1000;sheet.add(m)
  return m
 }
 const back=side(T.FrontSide,null)
 side(T.BackSide,face)
 const origin=new T.Vector3(),rot=new T.Quaternion(),flat=new T.Quaternion()
 let target,started,dir,rect
 function stop(){
  root.visible=false
  target?.closest('.draw-card')?.classList.remove('dealing')
  target=null
 }
 function start(top,img){
  stop()
  target=img
  img.closest('.draw-card').classList.add('dealing')
  const ready=()=>{
   if(target!==img)return
   if(!img.naturalWidth)return stop()
   const ctx=canvas.getContext('2d')
   ctx.clearRect(0,0,512,792)
   ctx.save();ctx.beginPath();ctx.roundRect(0,0,512,792,30);ctx.clip()
   ctx.drawImage(img,0,0,512,792);ctx.restore()
   face.needsUpdate=true
   back.material.map=top.material.map
   camera.updateMatrixWorld()
   top.getWorldPosition(origin).applyMatrix4(camera.matrixWorldInverse)
   top.getWorldQuaternion(rot).premultiply(camera.quaternion.clone().invert())
   dir=origin.x>0?-1:1
   rect=img.getBoundingClientRect()
   started=performance.now()/1000
   root.visible=true
  }
  if(img.complete)ready()
  else {img.onload=ready;img.onerror=()=>{if(target===img)stop()}}
 }
 function update(t){
  if(!root.visible)return
  const u=Math.max(0,(t-started)/1.06)
  if(u>=1){const img=target;stop();return img?.dispatchEvent(new Event('dealt',{bubbles:true}))}
  const fly=smooth(u,0,.86),turn=smooth(u,.18,.8)
  const flex=Math.sin(Math.PI*turn),settle=Math.sin(Math.PI*smooth(u,.64,1))
  const arc=Math.sin(Math.PI*Math.pow(u,.78))*(1-smooth(u,.58,.97))
  // Work in camera space, including the asymmetric lens shift of the board.
  root.position.copy(camera.position);root.quaternion.copy(camera.quaternion)
  const p=camera.projectionMatrix.elements,depth=mix(-origin.z,10,fly)
  const h=2*depth/p[5],w=2*depth/p[0],r=rect
  const x=(r.left+r.width/2)/innerWidth-.5+p[8]/2
  const y=.5-(r.top+r.height/2)/innerHeight+p[9]/2
  pivot.position.set(mix(origin.x,w*x,fly)-dir*h*.032*arc,mix(origin.y,h*y,fly)+h*(.148*arc-.012*settle),-depth)
  pivot.quaternion.copy(rot).slerp(flat,smooth(u,0,.65))
  sheet.rotation.set(-.18*arc+.045*settle,dir*(Math.PI*turn+.065*settle),dir*(.18*arc-.034*settle),'ZXY')
  const grow=smooth(u,.075,.84),pop=1+.038*settle
  sheet.scale.set(mix(1.42,w*r.width/innerWidth,grow)*pop,mix(2.2,h*r.height/innerHeight,grow)*pop,h*.09)
  for(let i=0;i<pos.count;i++){
   const a=pos.getX(i),b=pos.getY(i)
   pos.setZ(i,flex*((a*a-.25)*1.25+dir*a*b*.6)+arc*(b*b-.25)*.48)
  }
  pos.needsUpdate=true
 }
 return {start,stop,update,get busy(){return root.visible}}
}
