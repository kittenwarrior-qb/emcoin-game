import {classroom,woodenDesk} from './classroom.js'
import {maple,supplies} from './study.js'
const study=typeof STUDY!=='undefined'&&STUDY
import * as T from 'three'
export const shoreZ=()=>-8.4
export function shore(scene,lite){
 const landscape=new T.Group()
 scene.add(landscape)
 const floor=-1.04,pi=Math.PI,sin=Math.sin,cos=Math.cos
 const pos=[],col=[],targets=[],active=new Map()
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const light=new T.Vector3(-.5,.8,.32).normalize()
 const shade=new T.Color(),v=new T.Vector3()
 let scale=1,ox=0,oz=0,angle=0
 function part(g,color,x,y,z,rx=0,ry=0,rz=0,flat=false){
  if(scale!==1)g.scale(scale,scale,scale)
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x*scale,y*scale,z*scale);g.rotateY(angle);g.translate(ox,floor,oz)
  const a=g.attributes
  shade.set(color)
  for(let i=0;i<(g.index?.count??a.position.count);i++){
   const j=g.index?g.index.getX(i):i
   v.fromBufferAttribute(a.position,j);pos.push(v.x,v.y,v.z)
   const k=flat?1:.74+.29*light.dot(v.fromBufferAttribute(a.normal,j))
   col.push(shade.r*k,shade.g*k,shade.b*k+.023*(1-k))
  }
  g.dispose()
 }
 const box=(x,y,z,w,h,d,c,r=0)=>part(new T.BoxGeometry(w,h,d),c,x,y,z,0,r)
 const cyl=(x,y,z,r,h,c,b=r,n=16)=>part(new T.CylinderGeometry(r,b,h,n),c,x,y,z)
 const ball=(x,y,z,r,c)=>part(new T.IcosahedronGeometry(r,0),c,x,y,z)
 const gold='#ffd071',cream='#fff4da',pink='#ff82ac',iris='#9073e4'
 function star(x,y,z,r,n=5,tilt=-pi/2){
  const shape=new T.Shape()
  for(let i=0;i<2*n;i++){
   const a=pi*i/n,d=i%2?r*.48:r
   shape[i?'lineTo':'moveTo'](sin(a)*d,cos(a)*d)
  }
  shape.closePath()
  part(new T.ExtrudeGeometry(shape,{depth:r*.18,bevelEnabled:false}),gold,x,y,z,tilt)
 }
 // Bake pools of light, contact shadows and a soft fabric border into the desktop.
 const canvas=document.createElement('canvas'),size=lite?512:1024
 canvas.width=canvas.height=size
 const c=canvas.getContext('2d')
 const span=study?26:40
 c.scale(size/span,size/span);c.translate(span/2,span/2)
 const bg=c.createLinearGradient(-9,5,8,-10)
 ;['#fda5cb','#efacde','#baa3f5','#889cea','#6976ca'].forEach((s,i)=>bg.addColorStop(i/4,s))
 c.fillStyle=bg;c.fillRect(-20,-20,40,40)
 function pool(x,z,w,d,color){
  c.save();c.translate(x,z);c.scale(w,d)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 if(study)maple(c)
 else {
 pool(-7,-7,8,7,'#ffdfb6d9');pool(8,4,9,9,'#79e8ffa8')
 c.strokeStyle='#fff5ff75';c.lineWidth=.042
 for(const r of [9.55,9.74]){
  c.beginPath();c.ellipse(0,0,r+1.9,r,0,0,2*pi);c.stroke()
 }
 }
 function prop(name,x,z,a,w,d,draw){
  scale=name==='moon'?.77:name==='books'?.84:1;ox=x;oz=z;angle=a
  c.save();c.translate(x+.08,z+.1);c.rotate(-a)
  pool(0,0,w*1.55,d*1.45,study?'#873b2996':'#57298288')
  c.restore()
  const start=pos.length/3
  draw()
  targets.push({name,x,z,start,end:pos.length/3})
 }
 function books(){
  for(let i=0;i<3;i++){
   angle+=i===1?.32:-.16
   const h=i*.37,w=2.55-i*.21,d=1.79-i*.12,color=[iris,'#77cdec',pink][i]
   box(0,h+.19,0,w-.08,.25,d-.11,cream)
   for(const y of [.046,.335])box(0,h+y,0,w,.08,d,color)
   box(-w/2+.03,h+.18,0,.1,.35,d,color)
   box(.48,h+.152,d*.5,.2,.04,.48,gold)
  }
  star(0,1.13,0,.43)
 }
 if(study)supplies({prop,box,part,cyl,star,books,cream,pink,iris,gold})
 else {
 prop('books',8.4,-7.5,.36,1.64,1.25,books)
 prop('moon',-9.49,-6.12,.22,1.38,1.05,()=>{
  cyl(0,.1,0,1.12,.2,iris);cyl(0,.245,0,1,.11,gold)
  cyl(0,.36,0,.94,.14,pink)
  const moon=new T.Shape()
  moon.moveTo(.45,1.08)
  moon.bezierCurveTo(-1.45,1.35,-1.73,-1.05,-.13,-1.11)
  moon.quadraticCurveTo(.82,-1.17,1.11,-.26)
  moon.bezierCurveTo(-.24,-.94,-.7,.69,.45,1.08)
  part(new T.ExtrudeGeometry(moon,{depth:.26,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:9}), '#ffe494',0,1.57,-.13)
  star(.57,1.77,.05,.45,5,-.15)
  for(let i=-1;i<=1;i++)ball(i*.46,.34,.87-Math.abs(i)*.13,.09,cream)
 })
 prop('cocoa',9.24,-3.58,-.43,1.36,1.22,()=>{
  cyl(0,.08,0,1.06,.14,'#ffafcf');cyl(0,.17,0,.91,.06,cream)
  cyl(0,.84,0,.77,1.28,'#85dafa',.59)
  part(new T.TorusGeometry(.42,.118,6,14), '#85dafa',.79,.91,0)
  part(new T.TorusGeometry(.725,.063,6,22),cream,0,1.47,0,pi/2)
  cyl(0,1.49,0,.69,.026,'#703833')
  for(let i=0;i<3;i++)part(new T.CylinderGeometry(.16,.16,.22,8),i===2?'#ffbbce':cream,.3*cos(2.3*i),1.55,.3*sin(2.3*i),.3,i,.23*i)
  star(0,.88,.702,.28,5,.12)
 })
 function letter(){
  box(0,.06,0,1.96,.12,1.32,'#ffacc6')
  const flap=new T.Shape();flap.moveTo(-.98,.66);flap.lineTo(.98,.66);flap.lineTo(0,-.21);flap.closePath()
  part(new T.ShapeGeometry(flap),'#fff2db',0,.13,0,-pi/2)
  cyl(0,.17,.14,.235,.095,'#ef527c');star(0,.23,.14,.155)
 }
 prop('letter',-9.22,-3.15,-.53,1.4,.94,letter)
 prop('letter',3.6,8.1,2.74,1.4,.94,letter)
 prop('books',-6.55,7.8,2.9,1.65,1.33,books)
 function pencil(){
  part(new T.CylinderGeometry(.117,.117,2.1,6),gold,0,.125,0,0,0,pi/2)
  part(new T.CylinderGeometry(.117,.02,.39,6),cream,1.24,.125,0,0,0,pi/2)
  ball(1.43,.125,0,.053,'#653567')
  box(-1.12,.125,0,.22,.21,.21,pink)
 }
 prop('pencil',-9.24,1,1.15,.7,1.4,pencil)
 prop('pencil',1.6,8.35,-.91,.7,1.4,pencil)
 // String lights around the outside of the play area.
 for(let side of [-1,1]){
  const cord=[]
  for(let i=-8;i<=8;i++){
   const x=i*.8,z=side*(9.25+.82*cos(i*.49))
   cord.push(new T.Vector3(x,.062,z))
   if(i%2===0)continue
   pool(x,z,.95,.95,'#ffdd91cd')
   prop('light',x,z,i,.19,.19,()=>{ball(0,.16,0,.195,'#fff7ac')})
  }
  prop('cord',0,0,0,.01,.01,()=>part(new T.TubeGeometry(new T.CatmullRomCurve3(cord),32,.032,4,false),'#ffdd9c',0,0,0))
 }
 for(let i=0;i<32;i++){
  const a=i*2.4,r=1+.25*(.5+.5*cos(i*9)),x=9.12*r*sin(a),z=7.36*r*cos(a)
  if(targets.some(o=>Math.hypot(x-o.x,z-o.z)<1.57)||Math.abs(x)<7.5&&Math.abs(z)<6.5)continue
  prop('star',x,z,a,.32,.32,()=>star(0,.04,0,.13+.16*(i%3)/2,i%2?4:5))
 }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const backdrop=study?classroom(scene,lite):null
 if(study){
  ox=oz=angle=0;scale=1
  woodenDesk(landscape,map,span,floor,part)
 }else{
 const desk=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshBasicMaterial({map}))
 if(study)map.wrapS=map.wrapT=T.MirroredRepeatWrapping
 map.repeat.setScalar(120/span);map.offset.setScalar(.5-60/span)
 desk.rotation.x=-pi/2;desk.position.y=floor;landscape.add(desk)
 }
 const g=new T.BufferGeometry(),attr=new T.Float32BufferAttribute(pos,3)
 g.setAttribute('position',attr);g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 const mesh=new T.Mesh(g,mat);landscape.add(mesh)
 function pick(ray,press,grab){
  const hit=ray.intersectObject(mesh)[0]
  if(!hit)return
  const target=targets.find(o=>hit.faceIndex*3<o.end)
  if(!target)return
  if(grab)return {node:mesh,range:target}
  if(press)active.set(target,performance.now())
  return target.name
 }
 const moving=targets.filter(o=>['moon','cocoa','books'].includes(o.name))
 function update(angle,t){
  const now=performance.now()
  for(const o of targets){
   const u=active.has(o)?Math.min(1,(now-active.get(o))/680):1
   const cut=moving.includes(o)?1-T.MathUtils.smoothstep(o.x*sin(angle)+o.z*cos(angle),3,7):1
   const twinkle=o.name==='light'?.035*(1+sin(t*1.6+o.x)):0
   if(!twinkle&&!active.has(o)&&cut===o.cut&&o.twinkle===twinkle)continue
   o.twinkle=twinkle
   o.cut=cut
   const f=T.MathUtils.clamp((u-.15)/.6,0,1),jump=4*f*(1-f)
   const squeeze=u<.15?sin(pi*u/.15):u<.75?-.6*jump:.4*sin(8*pi*(u-.75))*(1-u)*4
   const w=1+.16*squeeze,h=cut*(1-.43*squeeze)
   for(let i=o.start*3;i<o.end*3;i+=3)attr.setXYZ(i/3,o.x+(pos[i]-o.x)*w,floor+(pos[i+1]-floor)*h+twinkle+jump*.61-.02*(1-cut),o.z+(pos[i+2]-o.z)*w)
   attr.addUpdateRange(o.start*3,(o.end-o.start)*3);attr.needsUpdate=true
   if(u===1)active.delete(o)
  }
 }
 return {backdrop,landscape,pick,update,busy:()=>active.size>0}
}
