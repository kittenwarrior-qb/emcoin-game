import * as T from 'three'

// A low-resolution room pass is cached until the camera changes.
export function classroom(scene,lite){
 const room=new T.Scene(),walls=[],target=new T.WebGLRenderTarget(lite?144:224,lite?81:126)
 room.background=new T.Color('#ffe6cd')
 scene.background=target.texture
 const scratch=new T.WebGLRenderTarget(target.width,target.height,{depthBuffer:false})
 const blur=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthTest:false,depthWrite:false,
  uniforms:{frame:{value:null},stepUV:{value:new T.Vector2()}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D frame; uniform vec2 stepUV; varying vec2 v;
  void main(){
   vec2 a=stepUV*1.385,b=stepUV*3.231;
   gl_FragColor=.227*texture2D(frame,v)+.3162*(texture2D(frame,v+a)+texture2D(frame,v-a))+.0703*(texture2D(frame,v+b)+texture2D(frame,v-b));
   if(stepUV.y>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.935,.864),.68+.13*smoothstep(.1,.7,v.y));
  }`
 }))
 blur.frustumCulled=false
 function pass(renderer,camera,src,dest,x,y){
  blur.material.uniforms.frame.value=src.texture
  blur.material.uniforms.stepUV.value.set(x/src.width,y/src.height)
  renderer.setRenderTarget(dest);renderer.render(blur,camera)
 }
 const mat=new T.MeshBasicMaterial({vertexColors:true})
 const temp=new T.Vector3(),light=new T.Vector3(-.48,.8,.26).normalize()
 let vertices=[],colors=[]
 function add(g,x,y,z,paint,rotation=0){
  g.rotateZ(rotation);g.translate(x,y,z)
  const a=g.attributes,tint=new T.Color(paint)
  for(let i=0;i<g.index.count;i++){
   const j=g.index.getX(i)
   temp.fromBufferAttribute(a.position,j);vertices.push(temp.x,temp.y,temp.z)
   const k=.79+.24*temp.fromBufferAttribute(a.normal,j).dot(light)
   colors.push(tint.r*k+.045,tint.g*k+.036,tint.b*k+.052)
  }
  g.dispose()
 }
 function flush(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const m=new T.Mesh(g,mat);room.add(m);vertices=[];colors=[];return m
 }
 const box=(x,y,z,w,h,d,color,a)=>add(new T.BoxGeometry(w,h,d),x,y,z,color,a)
 const orb=(x,y,z,w,h,d,color)=>add(new T.SphereGeometry(1,10,7).scale(w,h,d),x,y,z,color)
 const ivory='#fff2d5',oak='#d28e64',mint='#92d8c4',rose='#f08b9a',gold='#ffcb63',blue='#80b6dc',purple='#b29ad4'
 const paints=[rose,gold,mint,blue,purple,ivory]
 box(0,-8.91,0,68,.4,68,'#d8a282')
 for(let i=-14;i<=14;i++)box(0,-8.69,i*2.3,68,.03,.045,'#b97f68')
 for(const [r,y,color] of [[16,-8.65,'#86bbc0'],[15.5,-8.59,ivory],[15.15,-8.53,'#a6d4ce'],[12,-8.47,'#79a9b0']])
  add(new T.CylinderGeometry(r,r,.063,40).scale(1,1,.81),0,y,0,color)
 box(.3,-8.42,.28,22.6,.04,15.4,'#608e92')
 for(const a of [-1,1])for(const b of [-1,1])add(new T.CylinderGeometry(1.16,1.16,.04,12),a*10.62,-8.37,b*7.26,'#547c82')
 flush()
 for(let i=0;i<4;i++){
  box(0,3,-19,66.5,24,.32,[ '#ffdeba','#c2dbdb','#ffe0c6','#cbd9ee'][i])
  box(0,-6.4,-18.74,66,5,.18,i%2?'#aad0c8':'#efbaa0')
  for(const y of [-3.9,-8.3])box(0,y,-18.55,66,.32,.4,ivory)
  const x=i%2?6:-4
  box(x,1.7,-18.54,13,12,.33,ivory)
  box(x,1.8,-18.3,12.3,11,.18,'#bceaff')
  for(let j=0;j<9;j++)orb(x-5+j*1.24,-3.4,-18.1,1.1,1.4+Math.sin(j*1.8),.15,j%2?'#abdf9a':'#cde992')
  for(let j=-1;j<=1;j++)box(x+j*3,1.6,-17.85,.28,11.6,.33,ivory)
  box(x,.1,-17.8,12.8,.33,.46,ivory)
  box(x,-4,-17.7,14,.48,1.8,ivory)
  for(let s of [-1,1])for(let j=0;j<3;j++)box(x+s*(5.76+j*.71),1.4,-17.4,.92,13,.58,j===1?'#ffac98':'#ffc39a',s*.07)
  const a=i%2?-8:9
  box(a,-3.2,-17.8,9,10,1.5,oak)
  for(let j=0;j<3;j++){
   const y=-8.3+j*3.35
   box(a,y,-16.6,9.6,.36,3.7,'#ffd199')
   for(let k=0;k<9;k++){
    const h=1.75+.87*Math.abs(Math.sin(k*4+i+j))
    box(a-3.64+k*.91,y+.18+h/2,-16.48,.76,h,1.85,paints[(k+j*2+i)%6],k===8?-.16:0)
    box(a-3.64+k*.91,y+.74,-15.52,.69,.17,.05,ivory)
   }
  }
  for(let s of [-1,1])box(a+s*4.6,-3.25,-16.61,.38,10.5,3.8,'#ffcc94')
  box(a,1.94,-16.6,9.6,.43,3.7,'#ffcf9c')
  const b=i%2?14:-14
  add(new T.CylinderGeometry(1.72,1.26,2.75,10),b,-7.28,-14.9,i%2?rose:ivory)
  for(let j=-2;j<3;j++)add(new T.SphereGeometry(1,8,6).scale(.75,2.45,.84),b+j*.86,-4.1+Math.cos(j),-14.95+Math.sin(j),j%2?'#7aba9c':'#99d48b',-j*.54)
  const m=flush();m.rotation.y=i*Math.PI/2;m.translateZ(-14);walls.push(m)
 }
 let last=''
 document.querySelector('canvas').addEventListener('webglcontextrestored',()=>{last=''})
 const dir=new T.Vector3()
 return (renderer,camera)=>{
  const key=camera.position.toArray().join()+','+camera.projectionMatrix.elements.join()
  if(last===key)return
  last=key
  camera.getWorldDirection(dir)
  for(const w of walls)w.visible=dir.x*Math.sin(w.rotation.y)+dir.z*Math.cos(w.rotation.y)<.15
  renderer.setRenderTarget(target);renderer.render(room,camera)
  const radius=lite?.94:1.25
  pass(renderer,camera,target,scratch,radius,0)
  pass(renderer,camera,scratch,target,0,radius*target.height*camera.aspect/target.width)
  renderer.setRenderTarget(null)
 }
}

export function woodenDesk(landscape,map,span,floor,part){
 const x=11.95,z=8.45,r=1.05
 const shape=new T.Shape()
 shape.moveTo(-x+r,-z);shape.lineTo(x-r,-z);shape.quadraticCurveTo(x,-z,x,-z+r)
 shape.lineTo(x,z-r);shape.quadraticCurveTo(x,z,x-r,z)
 shape.lineTo(-x+r,z);shape.quadraticCurveTo(-x,z,-x,z-r)
 shape.lineTo(-x,-z+r);shape.quadraticCurveTo(-x,-z,-x+r,-z)
 const top=new T.ShapeGeometry(shape,8),uv=top.attributes.uv,p=top.attributes.position
 for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/span,.5+p.getY(i)/span)
 const surface=new T.Mesh(top,new T.MeshBasicMaterial({map}))
 surface.rotation.x=-Math.PI/2;surface.position.y=floor;landscape.add(surface)
 part(new T.ExtrudeGeometry(shape,{depth:.55,curveSegments:8,bevelThickness:.115,bevelSize:.13,bevelSegments:3}),'#e89d62',0,-.677,0,-Math.PI/2)
 for(let i of [-1,1]){
  part(new T.BoxGeometry(21.5,.79,.5),'#b87552',0,-1.13,i*7.34)
  part(new T.BoxGeometry(.5,.79,14.5),'#bc7a58',i*10.65,-1.13,0)
  for(let j of [-1,1]){
   const a=i*10.62,b=j*7.26
   part(new T.CylinderGeometry(.73,.48,6.55,10),'#d88e55',a,-4,b)
   part(new T.CylinderGeometry(.54,.49,.48,10),'#81c7bc',a,-7.13,b)
   part(new T.CylinderGeometry(.748,.71,.18,10),'#ffce8c',a,-1.69,b)
  }
 }
}
