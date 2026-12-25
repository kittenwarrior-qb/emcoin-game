import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {createBean} from './bean.js'
import {createTalk} from './talk.js'
const scene=new T.Scene();scene.background=new T.Color('#bfeae6')
scene.add(new T.HemisphereLight(0xfffffc,0xafdfff,2.14));const sun=new T.DirectionalLight(0xfff0d8,1.7);sun.position.set(-4,8,5);scene.add(sun)
const lambert=c=>new T.MeshLambertMaterial({color:c})
const group=(p=scene,x=0,y=0,z=0)=>{const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
const mesh=(p,g,c,x,y,z)=>{const m=new T.Mesh(g,c.isMaterial?c:lambert(c));m.position.set(x,y,z);p.add(m);return m}
const rock=(p,c,x,y,z,r,h=r,d=r)=>{const m=mesh(p,new T.DodecahedronGeometry(),c,x,y,z);m.scale.set(r,h,d);return m}
const bake=()=>{}
const make=p=>createBean(p,{group,mesh,rock,bake,gold:'#ffcf78',white:'#fffdf3'})
const floor=mesh(scene,new T.CircleGeometry(30,48),'#8fd9cf',0,0,0);floor.rotation.x=-Math.PI/2
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});document.body.append(r.domElement)
const cam=new T.PerspectiveCamera(25,1,.1,80)
const names=['idle','walk','talk','wave','jump','dance','clap','wink','shy','joy','trust','anticipation','fear','surprise','sadness','angry','disgust']
const label={dance:'Nhảy múa',clap:'Vỗ tay',wink:'Nháy mắt',shy:'Ngại ngùng',idle:'Đặt lại',walk:'Đi bộ',talk:'Nói chuyện',wave:'Chào',jump:'Nhảy',joy:'Vui',trust:'Tin tưởng',anticipation:'Mong chờ',fear:'Sợ',surprise:'Ngạc nhiên',sadness:'Buồn',angry:'Giận',disgust:'Ghê tởm'}
// contact sheet: rows are clips, columns are moments
window.sheet=(list,times,size=150,side=0)=>{
 r.setPixelRatio(1);r.setSize(size*times.length,size*list.length);r.setScissorTest(true)
 cam.position.setFromSphericalCoords(7,1.22,side);cam.lookAt(0,.75,0);cam.aspect=1;cam.updateProjectionMatrix()
 list.forEach((n,row)=>{
  const root=group(),bean=make(root);let t=1
  const step=(to,opt)=>{while(t<to){t+=1/60;bean.update(t,opt)}}
  const opt={walk:n==='walk'?1:0,get lips(){return n==='talk'?window.mouth(t):null},dragged:n==='drag',floating:n==='float'}
  step(3,{});if(!['idle','walk','drag','float','talk'].includes(n))bean.play(n)
  times.forEach((s,col)=>{step(3+s,opt);r.setViewport(col*size,(list.length-1-row)*size,size,size);r.setScissor(col*size,(list.length-1-row)*size,size,size);r.render(scene,cam)})
  scene.remove(root)
 })
}
if(location.search.includes('trio')){
 const cast=['sadness','angry','joy'].map((name,i)=>{
  const root=group();root.position.x=(i-1)*2.72
  const spot=mesh(scene,new T.CircleGeometry(.53,24),new T.MeshBasicMaterial({color:'#386170',transparent:true,opacity:.19}),root.position.x,.012,0)
  spot.rotation.x=-Math.PI/2
  return {bean:make(root),name,spot,root}
 })
 r.setSize(1080,456);cam.aspect=1080/456;cam.updateProjectionMatrix()
 cam.position.set(0,3.35,8.25);cam.lookAt(0,1.03,0)
 let cycle=-1
 window.pose=t=>{
  if(cycle!==Math.floor(t/6)){
   cycle=Math.floor(t/6)
   cast.forEach(({bean,name})=>{bean.play("neutral");bean.play(name)})
  }
  const elapsed=Math.max(0,t%6-2.9),walk=elapsed>0?1:0
  cam.position.set(0,3.35,walk?12:8.25);cam.lookAt(0,1.03,0)
  for(const [i,{bean,spot,root}] of cast.entries()){
   const x=walk?-3.95+i*1.82+elapsed*bean.speed:(i-1)*2.72
   root.position.x=spot.position.x=x
   const h=bean.update(t+1,{walk,x})||0
   spot.scale.setScalar(1-h*.23);spot.material.opacity=.19-h*.12
  }
  r.render(scene,cam)
 }
 r.domElement.style='width:100%;height:auto'
 if(!location.search.includes('render'))r.setAnimationLoop(t=>window.pose(t/1000))
}else if(!location.search.includes('sheet')){
 const root=group(),bean=make(root),orbit=new OrbitControls(cam,r.domElement)
 cam.position.setFromSphericalCoords(8,1.2,.3);orbit.target.set(0,.75,0);orbit.enablePan=false;orbit.maxPolarAngle=1.5;orbit.minDistance=4;orbit.maxDistance=14
 let mode='idle',dir=1,x=0,line=0
 const talk=createTalk(),lines=['Chào bạn! Hôm nay bạn thấy thế nào?','Mình đang lắng nghe, bạn cứ kể từ từ nhé.','Ồ, chuyện đó làm bạn vui lắm đúng không?'],p=new T.Vector3()
 const bar=document.querySelector('#bar')
 for(const n of names){const b=document.createElement('button');b.textContent=label[n];b.onclick=()=>{if(n==='talk')return talk.say(lines[line++%lines.length]);
  if(n==='walk'){mode=mode==='walk'?'idle':'walk';b.textContent=mode==='walk'?'Dừng lại':label.walk;return}
  if(n==='idle'){mode='idle';bar.children[1].textContent=label.walk;bean.play('neutral')}
  else bean.play(n)
 };bar.append(b)}
 const skins=document.createElement('select')
 skins.setAttribute('aria-label','Tủ đồ')
 for(const [id,title] of Object.entries({sprout:'Mầm non',bunny:'Thỏ bông',bear:'Gấu nâu',bloom:'Hoa nắng',crown:'Vương miện'}))skins.add(new Option(title,id))
 skins.onchange=()=>bean.dress(skins.value)
 bar.append(skins)
 const size=()=>{r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};size();addEventListener('resize',size)
 let last=0;r.setAnimationLoop(ms=>{const t=ms/1000,dt=Math.min(.05,t-last);last=t
  if(mode==='walk'){x+=dir*dt*bean.speed;if(Math.abs(x)>1.7)dir=-Math.sign(x)}root.position.x=x
  bean.update(t,{walk:mode==='walk'?dir:0,lips:talk.lips(),view:orbit.getAzimuthalAngle(),x});orbit.update();cam.updateMatrixWorld()
  const yaw=orbit.getAzimuthalAngle(),at=(a,b,c)=>{p.set(a,b,c).project(cam);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]},[hx,middle]=at(x,.67,0)
  talk.place({x:hx,middle,top:at(x,1.45,0)[1],radius:at(x+.85*Math.cos(yaw),.67,-.85*Math.sin(yaw))[0]-hx})
  r.render(scene,cam)})

}
