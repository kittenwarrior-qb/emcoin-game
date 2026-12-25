import * as T from 'three'
import {digits} from './digits.js'

// Build each numeral once. All bevel, face and side colours share one material.
// Fit the projected tabletop below the score, preserving the player's orbit and zoom.
export function scoreSpace(camera,roll,depth,elevation,distance,timing,arrival=0){
 const projection=camera.projectionMatrix.elements
 if(!arrival&&(!roll||roll.age<timing.land-.42||roll.age>=timing.walk))return 0
 const ease=T.MathUtils.smootherstep
 const mix=arrival||ease(roll.age,timing.land-.42,timing.land+.03)*(1-ease(roll.age,timing.walk-.35,timing.walk))
 const c=Math.cos(elevation),s=Math.sin(elevation)
 const above=.5*projection[5]*(depth*s+.49*c)/(distance+depth*c-.49*s)
 const below=.5*projection[5]*(depth*s+.8*c)/(distance-depth*c+.8*s)
 const center=.5+.5*projection[9]
 const band=.357
 const factor=Math.min(1,(.874-band)/(above+below))
 const scale=1+(factor-1)*mix
 projection[0]*=scale;projection[5]*=scale
 const target=T.MathUtils.clamp(center,band+above*factor,.874-below*factor)
 projection[9]+=2*mix*(target-center)
 return .5+.5*projection[9]-above*scale
}
export function makeTotal(scene){
 const root=new T.Group(),cache=[]
 scene.add(root)
 root.visible=false
 const material=new T.MeshBasicMaterial({vertexColors:true})
 const slots=[0,1].map(()=>{const m=new T.Mesh(new T.BufferGeometry(),material);root.add(m);return m})
 function geometry(n){
  if(cache[n])return cache[n]
  const paths=digits[n].map(ring=>{
   const points=[]
   for(let j=0;j<ring.length;j+=2)points.push(new T.Vector2(ring[j]/700,ring[j+1]/700))
   return points
  })
  const shape=new T.Shape(paths[0])
  shape.holes=paths.slice(1).map(points=>new T.Path(points))
  const g=new T.ExtrudeGeometry(shape,{depth:.18,bevelSize:.046,bevelThickness:.046,bevelSegments:2})
  const p=g.attributes.position,c=new T.Color(),colors=new Float32Array(p.count*3)
  const cream=new T.Color('#fffde5'),honey=new T.Color('#ffb025')
  for(let i=0;i<p.count;i++){
   const z=p.getZ(i)
   if(z>.224)c.copy(honey).lerp(cream,T.MathUtils.smoothstep(p.getY(i),-.2,.85))
   else if(z>.2)c.set('#eb8721')
   else if(z>.17)c.set('#aa4330')
   else c.set('#8c3c41')
   c.toArray(colors,i*3)
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.center();g.computeBoundingBox()
  return cache[n]=g
 }
 const sparkle=new T.Shape()
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,r=i%2?.25:1
  sparkle[i?'lineTo':'moveTo'](.78*r*Math.sin(a),r*Math.cos(a))
 }
 const gem=new T.ExtrudeGeometry(sparkle,{depth:.13,bevelEnabled:false})
 const shine=new T.MeshBasicMaterial({color:'#ffbb30'})
 const stars=[-1,1].map(()=>{const m=new T.Mesh(gem,shine);root.add(m);return m})
 let number=0,width=0
 return function update(roll,camera,reduced,timing,edge){
  const u=roll?(roll.age-timing.land)/(timing.walk-timing.land):1
  root.visible=u>=0&&u<1
  if(!root.visible)return
  if(number!==roll.n){
   number=roll.n;width=0
   const str=String(number)
   slots.forEach((m,i)=>{
    m.visible=i<str.length
    if(!m.visible)return
    m.geometry=geometry(+str[i])
    const box=m.geometry.boundingBox,w=box.max.x-box.min.x
    if(i)width+=.085
    m.position.x=width+w/2;width+=w
   })
   for(const m of slots)m.position.x-=width/2
  }
  const smooth=T.MathUtils.smoothstep
  const rise=reduced?1:smooth(u,0,.125)
  const exit=reduced?0:smooth(u,.86,1)
  const spring=reduced?0:Math.sin(26*u)*Math.exp(-7*u)
  // Camera-local placement keeps the glyphs readable even at maximum zoom-out.
  const projection=camera.projectionMatrix.elements
  const gap=Math.min(.396,edge)-.122
  const height=Math.min(.211,gap*.77)
  const localDepth=12
  const units=2*localDepth/projection[5]
  const size=height*units*rise*(1-exit)
  const y=.118+gap*.5+.15*(1-rise)-.013*spring+.04*exit
  root.scale.set(size*(1-.14*spring),size*(1+.27*spring),size)
  root.position.set(0,(.5+.5*projection[9]-y)*units,-localDepth)
  root.position.applyQuaternion(camera.quaternion).add(camera.position)
  root.quaternion.copy(camera.quaternion)
  root.rotateX(-.22+.12*spring)
  root.rotateY(-.14-.15*spring)
  stars.forEach((m,i)=>{
   m.visible=!reduced
   m.position.set((i*2-1)*(width/2+.22+.24*u),i?.32:-.07,0)
   m.scale.setScalar(.165*Math.sin(u*Math.PI)**.55)
   m.rotation.z=(u-.5)*.79
  })
 }
}
