import * as T from 'three'

// Apply a visual offset after gameplay/idle animation, then undo it before the next tick.
// Merged props only upload the vertex range belonging to the selected item.
// One cached, camera-facing marker. No postprocessing or per-frame texture uploads.
function makeHalo(scene){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=192
 const c=canvas.getContext('2d')
 c.translate(96,96)
 const glow=c.createRadialGradient(0,0,43,0,0,96)
 for(const [p,color] of [[0,'#fffbd000'],[.47,'#ffed8599'],[.61,'#fffef6bd'],[1,'#ffcd4100']])glow.addColorStop(p,color)
 c.fillStyle=glow;c.fillRect(-96,-96,192,192)
 c.lineCap='round';c.lineJoin='round'
 for(const [width,color] of [[9,'#bd6419aa'],[6,'#fffdf2']]){
  c.lineWidth=width;c.strokeStyle=color
  for(let i=0;i<2;i++){
   c.beginPath();c.arc(0,0,73,i*Math.PI+.16,(i+1)*Math.PI-.23);c.stroke()
  }
 }
 for(const side of [-1,1]){
  c.save();c.translate(side*73,0)
  c.beginPath();c.moveTo(0,-17)
  for(let i=0;i<4;i++){c.quadraticCurveTo(2,-2,17,0);c.rotate(Math.PI/2)}
  c.closePath();c.strokeStyle='#e58c24';c.lineWidth=5;c.stroke()
  c.strokeStyle='white';c.lineWidth=3;c.stroke();c.fillStyle='#ffdf58';c.fill();c.restore()
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const halo=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false,fog:false}))
 halo.renderOrder=90;halo.visible=false;scene.add(halo)
 return halo
}
export function makeLift(camera,reduced,scene){
 let halo,edge
 function clearEdge(next){
  if(edge===next)return
  if(edge)document.body.classList.remove(edge)
  if(next)document.body.classList.add(next)
  edge=next
 }
 const origin=new T.Vector3(),goal=new T.Vector3(),size=new T.Vector3()
 let current=null
 const center=new T.Vector3(),move=new T.Vector3(),v=new T.Vector3(),axis=new T.Vector3()
 const rot=new T.Quaternion(),basis=new T.Quaternion(),inverse=new T.Matrix4()
 function restore(){
  const a=current
  if(!a?.applied)return
  if(a.range){
   a.attr.array.set(a.rest,a.offset)
   a.attr.addUpdateRange(a.offset,a.rest.length);a.attr.needsUpdate=true
  }else{
   a.node.scale.copy(a.scale);a.node.position.copy(a.home);a.node.quaternion.copy(a.q)
   a.node.updateMatrixWorld(true)
  }
  a.applied=false
 }
 function start(target){
  restore()
  const {node,range}=target
  const a=current={node,range,x:0,y:0,start:performance.now(),end:null,home:new T.Vector3(),q:new T.Quaternion()}
  halo??=makeHalo(scene)
  const bounds=new T.Box3()
  if(range){
   a.attr=node.geometry.attributes.position
   a.offset=range.start*3
   a.rest=new Float32Array((range.end-range.start)*3)
   for(let i=range.start;i<range.end;i++)bounds.expandByPoint(v.fromBufferAttribute(a.attr,i))
   bounds.getCenter(a.home)
   bounds.applyMatrix4(node.matrixWorld)
  }else{
   a.scale=new T.Vector3()
   bounds.setFromObject(target.visual||node)
  }
  bounds.getSize(size)
  a.radius=.5*Math.max(size.x,size.y,size.z)
  a.mid=bounds.getCenter(new T.Vector3()).y-node.getWorldPosition(v).y
  a.bottom=range?size.y*.5:node.getWorldPosition(v).y-bounds.min.y
  if(range)a.mid=0
 }
 function release(){
  if(current&&current.end===null)current.end=performance.now()
 }
 function update(cancel){
  const a=current
  if(!a)return
  const now=performance.now(),soft=reduced.matches
  const u=a.end===null?0:Math.min(1,(now-a.end)/(soft?145:485))
  if(cancel||u>=1){halo.visible=false;clearEdge(null);current=null;return}
  const {node,range}=a,parent=range?node:node.parent
  parent.updateWorldMatrix(true,false)
  camera.updateMatrixWorld()
  if(!range){a.home.copy(node.position);a.q.copy(node.quaternion);a.scale.copy(node.scale)}
  origin.copy(a.home).applyMatrix4(parent.matrixWorld)
  center.copy(origin).applyMatrix4(camera.matrixWorldInverse)
  const depth=-center.z
  const f=1-T.MathUtils.smootherstep(u,0,1),arc=soft?0:4*u*(1-u)*Math.min(1,Math.hypot(a.x,a.y)/72)
  const rise=soft?1:T.MathUtils.smoothstep(now-a.start,0,125)
  const pixels=2*depth/(innerHeight*camera.projectionMatrix.elements[5])
  // First project the pointer offset. Slide the result toward the lens along
  // the same sight line until its lowest point is clear of the board.
  goal.copy(center)
  goal.x+=a.x*f*pixels
  goal.y-=a.y*f*pixels
  const hover=soft?0:Math.min(17,innerHeight*.028)*rise*f
  goal.y+=arc*.87+hover*pixels
  // Keep the selection on screen and make room under the HUD near either edge.
  const pad=Math.min(innerHeight*.21,Math.max(34,1.31*a.radius/pixels))
  const projection=camera.projectionMatrix.elements
  const x=innerWidth*.5+goal.x/pixels
  const y=innerHeight*.5*(1+projection[9])-(goal.y+a.mid*camera.matrixWorld.elements[5])/pixels
  const visibleY=T.MathUtils.clamp(y,pad,innerHeight-pad)
  goal.x+=(T.MathUtils.clamp(x,pad,innerWidth-pad)-x)*pixels*f
  goal.y+=(y-visibleY)*pixels*f
  clearEdge(u>.36?null:visibleY+pad>innerHeight*.8?'liftBottom':visibleY-pad<innerHeight*.12?'liftTop':null)
  goal.applyMatrix4(camera.matrixWorld)
  const clearance=Math.max(0,1.04+a.bottom-origin.y)+Math.min(.62,.25*a.radius)
  const floor=origin.y+clearance*f+(.49*rise*f+.36*arc)
  const ratio=goal.y<floor?(camera.position.y-floor)/(camera.position.y-goal.y):1
  const pull=T.MathUtils.clamp(ratio,.16,1)
  goal.lerp(camera.position,1-pull)
  const scale=pull*(1+(soft?0:.085*rise*f))
  halo.visible=true
  halo.position.copy(goal);halo.position.y+=a.mid*scale
  const diameter=Math.max(76*pixels,3.12*a.radius)*scale
  halo.scale.set(diameter,diameter,1)
  halo.material.opacity=1-T.MathUtils.smoothstep(u,0,.68)
  halo.material.rotation=soft?-.46:-.46+.18*Math.sin((now-a.start)*.004)
  move.subVectors(goal,origin)
  inverse.copy(parent.matrixWorld).invert()
  move.applyMatrix3(basisMatrix.setFromMatrix4(inverse))
  const bank=soft?0:Math.tanh(a.x/95)*(-.22*f+.51*arc)
  parent.getWorldQuaternion(basis).invert().multiply(camera.quaternion)
  axis.set(.54,0,1).normalize().applyQuaternion(basis)
  rot.setFromAxisAngle(axis,bank+.11*arc+(soft?0:.08*rise*f))
  if(range){
   const {attr,offset,rest}=a
   rest.set(attr.array.subarray(offset,offset+rest.length))
   for(let i=0;i<rest.length;i+=3){
    v.fromArray(rest,i).sub(a.home).applyQuaternion(rot).multiplyScalar(scale).add(a.home).add(move).toArray(attr.array,offset+i)
   }
   attr.addUpdateRange(offset,rest.length);attr.needsUpdate=true
  }else{
   node.scale.multiplyScalar(scale);node.position.add(move);node.quaternion.premultiply(rot)
  }
  a.applied=true
 }
 const basisMatrix=new T.Matrix3()
 return {start,restore,update,release,busy:()=>!!current,move(x,y){
  if(current&&current.end===null){current.x=x;current.y=y}
 }}
}
