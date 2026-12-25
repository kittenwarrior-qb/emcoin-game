import * as T from 'three'

// Apply a visual offset after gameplay/idle animation, then undo it before the next tick.
// Merged props only upload the vertex range belonging to the selected item.
export function makeLift(camera,reduced){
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
   a.node.position.copy(a.home);a.node.quaternion.copy(a.q)
   a.node.updateMatrixWorld(true)
  }
  a.applied=false
 }
 function start(target){
  restore()
  const {node,range}=target
  const a=current={node,range,x:0,y:0,start:performance.now(),end:null,home:new T.Vector3(),q:new T.Quaternion()}
  if(range){
   a.attr=node.geometry.attributes.position
   a.offset=range.start*3
   a.rest=new Float32Array((range.end-range.start)*3)
   const bounds=new T.Box3()
   for(let i=range.start;i<range.end;i++)bounds.expandByPoint(v.fromBufferAttribute(a.attr,i))
   bounds.getCenter(a.home)
  }
 }
 function release(){
  if(current&&current.end===null)current.end=performance.now()
 }
 function update(cancel){
  const a=current
  if(!a)return
  const now=performance.now(),soft=reduced.matches
  const u=a.end===null?0:Math.min(1,(now-a.end)/(soft?145:485))
  if(cancel||u>=1){current=null;return}
  const {node,range}=a,parent=range?node:node.parent
  parent.updateWorldMatrix(true,false)
  camera.updateMatrixWorld()
  if(!range){a.home.copy(node.position);a.q.copy(node.quaternion)}
  center.copy(a.home).applyMatrix4(parent.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
  const depth=-center.z
  const f=1-T.MathUtils.smootherstep(u,0,1),arc=soft?0:4*u*(1-u)
  const lift=(soft?0:Math.min(depth*.23,Math.max(1.65,depth-17)))*T.MathUtils.smoothstep(now-a.start,0,125)*f
  const pixels=2*(depth-lift)/(innerHeight*camera.projectionMatrix.elements[5])
  move.set(a.x*f*pixels-center.x*lift/depth,-a.y*f*pixels-center.y*lift/depth+arc*.98,lift)
  move.applyQuaternion(camera.quaternion)
  inverse.copy(parent.matrixWorld).invert()
  move.applyMatrix3(basisMatrix.setFromMatrix4(inverse))
  const bank=soft?0:Math.tanh(a.x/95)*(-.22*f+.51*arc)
  parent.getWorldQuaternion(basis).invert().multiply(camera.quaternion)
  axis.set(.54,0,1).normalize().applyQuaternion(basis)
  rot.setFromAxisAngle(axis,bank+.11*arc)
  if(range){
   const {attr,offset,rest}=a
   rest.set(attr.array.subarray(offset,offset+rest.length))
   for(let i=0;i<rest.length;i+=3){
    v.fromArray(rest,i).sub(a.home).applyQuaternion(rot).add(a.home).add(move).toArray(attr.array,offset+i)
   }
   attr.addUpdateRange(offset,rest.length);attr.needsUpdate=true
  }else{
   node.position.add(move);node.quaternion.premultiply(rot)
  }
  a.applied=true
 }
 const basisMatrix=new T.Matrix3()
 return {start,restore,update,release,busy:()=>!!current,move(x,y){
  if(current&&current.end===null){current.x=x;current.y=y}
 }}
}
