import * as T from 'three'

// Cards drawn this turn hover over the deck they came from: real cards in the scene, the same size as the decks.
const W=1.42,H=2.2,lean=T.MathUtils.degToRad(-78)
const smooth=T.MathUtils.smootherstep
export function makeFloatCards(parent,camera,decks,reduced){
 const plane=new T.PlaneGeometry(W,H),wide=new T.PlaneGeometry(W*1.62,H*1.42),pool=new T.PlaneGeometry(2.5,2.9)
 const paint=(w,h,f)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;f?.(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
 }
 // White light, tinted per card. The rim follows the card's own proportions.
 const rim=paint(162,220,c=>{
  c.shadowColor='#fff';c.fillStyle='#fff'
  for(const blur of [34,20,9]){c.shadowBlur=blur;c.beginPath();c.roundRect(28,29,106,162,9);c.fill()}
 })
 const pooled=paint(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#ffffffd0');g.addColorStop(.5,'#ffffff70');g.addColorStop(1,'#fff0')
  c.fillStyle=g;c.fillRect(0,0,64,64)
 })
 const light=(map,geo,order)=>{
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  m.renderOrder=order;return m
 }
 const slots=['sit','emo','emo','ref','care'].map((type,i)=>{
  const root=new T.Group(),map=paint(320,496)
  const face=new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:true,alphaTest:.4,side:T.DoubleSide}))
  const glow=light(rim,wide,6),floor=light(pooled,pool,5)
  face.renderOrder=7;glow.position.z=-.03;floor.rotation.x=-Math.PI/2
  root.add(glow,face);root.visible=floor.visible=false
  parent.add(root,floor)
  return {type,root,face,glow,floor,map,order:i,id:'',card:null,born:-1,from:null}
 })
 function draw(slot,card){
  const img=new Image()
  img.src=card.src
  // Decode off the main thread and hand over one card per frame, so several new cards never stall the table.
  waiting=Promise.all([img.decode(),waiting]).then(()=>new Promise(requestAnimationFrame)).then(()=>{
   if(slot.card!==card)return
   const c=slot.map.image.getContext('2d')
   c.clearRect(0,0,320,496);c.save();c.beginPath();c.roundRect(0,0,320,496,24);c.clip()
   c.drawImage(img,0,0,320,496);c.restore()
   if(card.more){
    c.fillStyle='#16717f';c.beginPath();c.arc(268,52,42,0,7);c.fill()
    c.fillStyle='white';c.font='bold 44px Q,Arial';c.textAlign='center';c.fillText('+'+card.more,266,68)
   }
   slot.map.needsUpdate=true;slot.ready=true
   window.dispatchEvent(new Event('deckready'))
  }).catch(()=>{})
 }
 let waiting
 let shown=''
 // from: where the open card was on screen, so it flies back down to the table.
 function set(list,focus,from){
  const emotions=list.filter(c=>c.type==='emo'),used=new Set()
  for(const card of list){
   const n=emotions.indexOf(card)
   if(n>1)continue
   const slot=slots.find(s=>s.type===card.type&&!used.has(s)&&(n<0||s.order===1+n))
   used.add(slot)
   const more=n===1?emotions.length-2:0,id=card.id+'+'+more
   slot.fan=Math.max(0,n)
   slot.focus=card.type===focus
   if(slot.id!==id){
    slot.id=id;slot.card={...card,more};slot.born=-1;slot.ready=false;slot.from=null
    slot.glow.material.color.set(card.color);slot.floor.material.color.set(card.color)
    draw(slot,slot.card)
   }
   if(from&&slot.focus&&n<1){slot.from=from;slot.born=-1}
  }
  for(const s of slots)if(!used.has(s)){s.id='';s.card=null;s.root.visible=s.floor.visible=false}
  shown=list.map(c=>c.id).join()
 }
 const home=new T.Vector3(),start=new T.Vector3(),facing=new T.Quaternion(),tilt=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ')
 let moving=false
 function update(t,hide){
  moving=false
  for(const s of slots){
   const on=!!s.card&&s.ready&&!hide
   s.root.visible=on;s.floor.visible=on&&!s.fan
   if(!on)continue
   if(s.born<0)s.born=t
   const deck=decks.find(d=>d.type===s.type).deck.position
   const still=reduced(),age=t-s.born,time=s.from?.62:.55
   const u=still?1:Math.min(1,age/time),k=smooth(u,0,1)
   if(u<1)moving=true
   const wave=still?0:Math.sin(t*1.7+s.order*1.3)
   // Cards belong to the table: they keep one heading, however the view turns. Two feelings lie side by side, never on top of each other.
   home.set(deck.x+s.fan*1.58,1.45+(s.focus?.1:0)+.04*wave,deck.z+.3)
   e.set(lean,0,0)
   tilt.setFromEuler(e)
   if(s.from&&u<1){
    const p=camera.projectionMatrix.elements,r=s.from,d=H*p[5]*innerHeight/(2*r.height)
    start.set(((r.left+r.width/2)/innerWidth*2-1+p[8])*d/p[0],(1-(r.top+r.height/2)/innerHeight*2+p[9])*d/p[5],-d)
    parent.worldToLocal(camera.localToWorld(start))
    s.root.position.lerpVectors(start,home,k)
    s.root.quaternion.copy(facing.copy(camera.quaternion)).slerp(tilt,k)
    s.root.scale.setScalar(1)
   }else{
    s.root.position.copy(home);s.root.position.y-=(1-k)*1.25
    s.root.quaternion.copy(tilt)
    s.root.scale.setScalar(.35+.65*k+(still?0:.1*Math.sin(Math.PI*u)))
   }
   const pulse=still?.5:.5+.5*Math.sin(t*(s.focus?3.4:1.9)+s.order)
   s.glow.material.opacity=k*((s.focus?.34:.2)+.08*pulse)
   s.floor.position.set(deck.x,.56,deck.z)
   s.floor.material.opacity=k*(s.focus?.24:.14)
  }
 }
 return {set,update,get busy(){return moving},get shown(){return shown},
  hit(ray){
   const found=ray.intersectObjects(slots.filter(s=>s.root.visible).map(s=>s.face))[0]
   return found&&slots.find(s=>s.face===found.object).card.id
  },
  // Screen centre of a card, for checks.
  at(id){
   const s=slots.find(s=>s.card?.id===id&&s.root.visible)
   if(!s)return null
   s.root.updateWorldMatrix(true,false)
   const v=s.root.getWorldPosition(new T.Vector3()).project(camera)
   return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
  }}
}
