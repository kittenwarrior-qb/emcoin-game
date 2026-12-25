import * as T from 'three'

// Apply a visual offset after gameplay/idle animation, then undo it before the next tick.
// Merged props only upload the vertex range belonging to the selected item.
// Reuse the selected mesh's position buffer. Two narrow bands in one draw,
// depth-tested behind the object, with no mask texture or full-screen pass.
function makeRim(scene){
 const geometry=new T.InstancedBufferGeometry()
 geometry.instanceCount=2
 const uniforms={anchor:{value:new T.Vector3()},width:{value:0},fade:{value:0}}
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthFunc:T.LessDepth,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   uniform vec3 anchor;
   uniform float width;
   varying float strength;
   void main(){
    vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);
    float layer=float(gl_InstanceID);
    vec2 xy=p.xy/p.w;
    xy+=(xy-anchor.xy)*width*(1.+layer*1.15);
    gl_Position=vec4(xy,anchor.z+layer*.00001,1.);
    strength=mix(.68,.22,layer);
   }`,
  fragmentShader:`
   uniform float fade;
   varying float strength;
   void main(){gl_FragColor=vec4(1.,.97,.78,strength*fade);}`
 })
 const rim=new T.Mesh(geometry,material)
 rim.matrixAutoUpdate=false;rim.frustumCulled=false;rim.visible=false
 rim.renderOrder=12;scene.add(rim)
 return {
  bind(target){
   const {node,range}=target
   let source=target.shell
   if(!source)(target.visual||node).traverse(m=>{
    if(m.isMesh&&!m.material.transparent&&!source)source=m
   })
   geometry.setAttribute('position',source.geometry.attributes.position)
   geometry.setIndex(source.geometry.index)
   geometry.setDrawRange(range?.start||0,range?range.end-range.start:Infinity)
   return source
  },
  show(a,camera,goal,scale,pixels,fade){
   rim.visible=fade>.01
   if(!rim.visible)return
   a.source.updateWorldMatrix(true,false)
   rim.matrix.copy(a.source.matrixWorld);rim.matrixWorldNeedsUpdate=true
   const center=uniforms.anchor.value.copy(goal)
   center.y+=a.mid*scale
   center.applyMatrix4(camera.matrixWorldInverse)
   center.z-=a.radius*scale*.68
   const z=camera.projectionMatrix.elements
   const depth=-z[10]-z[14]/center.z
   center.z+=a.radius*scale*.68
   center.applyMatrix4(camera.projectionMatrix)
   center.z=depth
   uniforms.width.value=Math.min(.105,1.65*pixels/Math.max(.01,a.radius))
   uniforms.fade.value=fade
  },
  hide(){rim.visible=false}
 }
}
export function makeLift(camera,reduced,scene){
 let rim,edge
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
   a.node.matrixAutoUpdate=a.auto
   a.node.scale.copy(a.scale);a.node.position.copy(a.home);a.node.quaternion.copy(a.q)
   a.node.updateMatrixWorld(true)
  }
  a.applied=false
 }
 function start(target){
  restore()
  const {node,range}=target
  const a=current={node,range,x:0,y:0,start:performance.now(),end:null,home:new T.Vector3(),q:new T.Quaternion()}
  rim??=makeRim(scene)
  a.source=rim.bind(target)
  const bounds=new T.Box3()
  if(range){
   a.attr=node.geometry.attributes.position
   a.offset=range.start*3
   a.rest=new Float32Array((range.end-range.start)*3)
   for(let i=range.start;i<range.end;i++)bounds.expandByPoint(v.fromBufferAttribute(a.attr,i))
   bounds.getCenter(a.home)
   bounds.applyMatrix4(node.matrixWorld)
  }else{
   a.auto=node.matrixAutoUpdate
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
  if(cancel||u>=1){rim.hide();clearEdge(null);current=null;return}
  const {node,range}=a,parent=range?node:node.parent
  parent.updateWorldMatrix(true,false)
  camera.updateMatrixWorld()
  if(!range){a.home.copy(node.position);a.q.copy(node.quaternion);a.scale.copy(node.scale)}
  origin.copy(a.home).applyMatrix4(parent.matrixWorld)
  center.copy(origin).applyMatrix4(camera.matrixWorldInverse)
  const depth=-center.z
  const travel=soft?u:Math.min(1,u/.72),distance=Math.min(1,Math.hypot(a.x,a.y)/105)
  const f=1-T.MathUtils.smootherstep(travel,0,1)
  const arc=soft?0:4*travel*(1-travel)*distance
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
  move.subVectors(goal,origin)
  inverse.copy(parent.matrixWorld).invert()
  move.applyMatrix3(basisMatrix.setFromMatrix4(inverse))
  const bank=soft?0:Math.tanh(a.x/95)*(-.22*f+.51*arc)
  parent.getWorldQuaternion(basis).invert().multiply(camera.quaternion)
  axis.set(.54,0,1).normalize().applyQuaternion(basis)
  rot.setFromAxisAngle(axis,bank+.11*arc+(soft?0:.08*rise*f))
  const flex=!soft&&u>0
  if(flex){
   if(u<.72){
    axis.set(-a.x,a.y+(.5-travel)*1.74*distance/pixels,0).normalize().applyQuaternion(basis)
    deform(axis,.105*distance*Math.sin(Math.PI*travel)**2)
   }else{
    const t=(u-.72)/.28
    const strain=(.45+.55*distance)*(t<.58?-.113*Math.sin(Math.PI*t/.58)**2:.038*Math.sin(Math.PI*(t-.58)/.42)**2)
    // Keep the base planted through compression and rebound.
    move.y+=strain*a.bottom
    deform(axis.set(0,1,0),strain)
   }
  }
  if(range){
   const {attr,offset,rest}=a
   rest.set(attr.array.subarray(offset,offset+rest.length))
   for(let i=0;i<rest.length;i+=3){
    v.fromArray(rest,i).sub(a.home).applyQuaternion(rot).multiplyScalar(scale)
    if(flex)v.applyMatrix3(linear)
    v.add(a.home).add(move).toArray(attr.array,offset+i)
   }
   attr.addUpdateRange(offset,rest.length);attr.needsUpdate=true
  }else{
   node.scale.multiplyScalar(scale);node.position.add(move);node.quaternion.premultiply(rot)
   if(flex){
    node.updateMatrix();node.matrixAutoUpdate=false
    node.matrix.premultiply(stretch).setPosition(node.position)
   }
  }
  rim.show(a,camera,goal,scale,pixels,1-T.MathUtils.smoothstep(u,0,.56))
  a.applied=true
 }
 const basisMatrix=new T.Matrix3(),stretch=new T.Matrix4(),linear=new T.Matrix3()
 // Stretch along the path and compress across it, preserving the volume.
 function deform(direction,strain){
  const {x,y,z}=direction,s=1/Math.sqrt(1+strain),d=1+strain-s
  stretch.set(s+d*x*x,d*x*y,d*x*z,0,
              d*x*y,s+d*y*y,d*y*z,0,
              d*x*z,d*y*z,s+d*z*z,0,
              0,0,0,1)
  linear.setFromMatrix4(stretch)
 }
 return {start,restore,update,release,busy:()=>!!current,move(x,y){
  if(current&&current.end===null){current.x=x;current.y=y}
 }}
}
