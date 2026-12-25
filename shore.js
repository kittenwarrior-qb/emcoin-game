import * as T from 'three'

export const shoreZ=x=>-8.85+.23*Math.sin(x*.52)+.12*Math.cos(x*.95)
const coastX=z=>shoreZ(-z)
// Move the complete treeline together, including the grass skirt and rock layers.
const forestOffset=5.6
const meadowX=z=>forestOffset+8.68+.48*Math.cos(z*.56)+.21*Math.sin(z*1.34)
// World-space triangles. Bake the sun and ambient tint into vertex colors once.
export function shore(scene,lite){
 const landscape=new T.Group()
 landscape.rotation.y=-Math.PI/2
 scene.add(landscape)
 const tau=Math.PI*2,C=Math.cos,S=Math.sin
 let seed=245,points=[],colors=[]
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const palette=new Map()
 function rgb(hex){
  if(!palette.has(hex))palette.set(hex,new T.Color(hex).toArray())
  return palette.get(hex)
 }
 function tri(a,b,c,x,y=x,z=x){
  points.push(...a,...b,...c)
  colors.push(...rgb(x),...rgb(y),...rgb(z))
 }
 function quad(a,b,c,d,x,y=x){
  tri(a,b,c,x,x,y);tri(a,c,d,x,y,y)
 }
 function flush(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const mesh=new T.Mesh(g,material)
  landscape.add(mesh);points=[];colors=[]
  return mesh
 }
 function band(a,b,x,y=x){
  for(let i=0;i<a.length-1;i++){
   const j=i+1
   quad(a[i],a[j],b[j],b[i],x,y)
  }
 }
 const ring=(x,y,z,w,d,n=7,phase=0)=>Array.from({length:n},(_,i)=>{
  const a=tau*i/n+phase
  return [x+w*C(a),y,z+d*S(a)]
 })
 function disc(x,y,z,w,d,color,n=7){
  const r=ring(x,y,z,w,d,n)
  for(let i=1;i<n-1;i++)tri(r[0],r[i],r[i+1],color)
 }
 const ranges=[],active=new Map()
 // Each object owns a contiguous range of the shared terrain mesh.
 function mark(kind,wind=0){
  const start=points.length/3
  if(ranges.length)ranges.at(-1).end=start
  ranges.push({start,kind,wind})
 }
 const floor=-1.04,sea=-1.51
 // Open ribbons running down the coastline. The dry surface stays walkable.
 const count=lite?34:52
 const row=(boundary,offset,y,noise=0)=>Array.from({length:count+1},(_,i)=>{
  const z=i===0?-72:i===count?72:(i-count/2)*(lite?1.24:.88)
  return [boundary(z)+offset,y+noise*random(),z]
 })
 function strips(boundary,layers){
  let prev=row(boundary,0,floor)
  for(const [offset,y,h,a,b] of layers){
   const next=row(boundary,offset,y,h)
   band(prev,next,a,b);prev=next
  }
 }
 band(row(coastX,0,floor),row(meadowX,0,floor),'#ffe7aa','#fff0c6')
 strips(coastX,[
  [-.42,-1.22,.06,'#ffe7aa','#ffd58f'],[-.8,-1.4,.04,'#ffd58f','#efbc87'],
  [-1,-1.36,.035,'#fffdf0','#fffeef'],[-1.28,-1.43,.02,'#fffdf3','#9af4df'],
  [-1.7,sea,0,'#83e8d4','#a2f2dc'],[-3,sea,.05,'#91eed8','#51d9d6'],
  [-6,sea,.06,'#51d9d6','#209fd2'],[-13,sea,0,'#209fd2','#1979bd'],[-72,sea,0,'#1979bd','#167bbf']
 ])
 const glints=points.length/3
 for(let i=0;i<(lite?115:190);i++){
  const z=random()*34-19,x=coastX(z)-1.87-random()*13
  const w=.08+random()*.47,y=sea+.08
  quad([x,y,z-w],[x-.084,y+.025,z],[x,y,z+w],[x+.055,y,z+.04],i%4?'#83e8ed':'#edfff4')
 }
 const waterEnd=points.length/3,time={value:0}
 strips(meadowX,[
  [.35,floor,0,'#fff0c6','#edeba0'],[1,floor,0,'#d9e98b','#a5df70'],
  [3,floor,0,'#a5df70','#66c776'],[8,-.85,.6,'#66c776','#48b785'],
  [72,-.32,.5,'#48b785','#32a687']
 ])
 function pebble(x,y,z,w,h,d,light,mid,dark){
  const r=ring(x,y+h*.32,z,w,d,6,.32)
  for(let i=0;i<6;i++){
   const j=(i+1)%6
   tri(r[i],r[j],[x-w*.23,y+h,z-.1*d],i===0||i===5?mid:light)
   tri(r[i],r[j],[x,y-h*.33,z],dark)
  }
 }
 const greens=[['#c0e75f','#71bd49','#4f9b40'],['#69dca2','#32af81','#218677'],['#a4e771','#52b75f','#368955'],['#f0d96b','#b8c948','#709d3c']]
 function thicket(x,z,w,h,d,[sun,mid,shade]){
  const n=lite?5:7
  mark('bush',0.02)
  const low=ring(x,floor-.1,z,w,d,n,.2)
  const high=ring(x-w*.11,floor+h*.77,z,w*.76,d*.79,n,.46)
  const top=[x-w*.19,floor+h,z+d*.05]
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   quad(low[i],low[j],high[j],high[i],shade,i%3===0?shade:mid)
   tri(high[i],high[j],top,i%3===0?mid:sun,sun,sun)
  }
 }
 for(let i=0;i<14;i++){
  const z=i*2.8-18+random(),x=meadowX(z)+2.7+random()*2.6
  thicket(x,z,1.7+random(),1+random()*1.8,2.4,greens[i%3])
  thicket(x-.8,z+.6,1.5,.8+random(),1.69,greens[(i+1)%3])
 }
 mark(null)
 for(let i=0;i<190;i++){
  const z=random()*27-16,x=T.MathUtils.lerp(coastX(z),meadowX(z),random())
  const w=.015+random()*.078
  tri([x-w,floor+.014,z],[x,floor+.018,z-w],[x+w,floor+.014,z+.02],i%2?'#eab77b':'#fffbe1')
 }
 function star(x,z,r){
  mark('star',0.03)
  const edge=ring(x,floor+.028,z,r,r,10,.25)
  edge.forEach((p,i)=>{if(i%2){p[0]=x+(p[0]-x)*.41;p[2]=z+(p[2]-z)*.41;p[1]+=.055}})
  for(let i=0;i<10;i++)tri(edge[i],edge[(i+1)%10],[x,floor+.155,z],i%2?'#ff996b':'#ee7055')
 }
 for(const [x,z,r] of [[-6.45,10.6,.23],[2.2,9.85,.22],[-6.9,-8.4,.27],[11.8,-7.4,.22]])star(x,z,r)
 // Folded fronds with a curved midrib and alternating facets.
 function leaf(x,y,z,a,l,rise,drop,w,n,tone){
  if(lite)n=n===5?4:2
  const p=(t,b,h)=>[x+C(a)*l*t-S(a)*b,y+rise*t-drop*t*t+h,z+S(a)*l*t+C(a)*b]
  let m=p(0,0,0),left=m,right=m
  for(let i=1;i<=n;i++){
   const t=i/n,b=i===n?0:w*Math.sin(Math.PI*t)**.68
   const mid=p(t,0,b*.43),u=p(t,b,0),v=p(t,-b,0)
   const [lit,shade]=greens[tone]
   quad(m,left,u,mid,shade,lit);quad(right,m,mid,v,shade,shade)
   if(i<n&&n>=5){
    tri(mid,u,p(t+.17,b*1.18,-.12),lit)
    tri(mid,v,p(t+.17,-b*1.18,-.12),shade)
   }
   m=mid;left=u;right=v
  }
 }
 for(const [base,z] of [[9.5,2.2],[10,-1.6],[9.35,-4.3],[9.4,7.2],[9.4,-9.4],[10,-13],[9,-6.8]]){
  const x=base+forestOffset
  mark(null)
  disc(x,floor+.02,z,1,.5,'#dfb478')
  mark('stone')
  pebble(x+.29,floor,z,.52,.54,.49,'#ffedcd','#e0ae89','#be9077')
  mark('stone')
  pebble(x-.28,floor,z+.21,.38,.28,.35,'#fff6df','#eabb97','#c69d81')
  mark('flower',0.05)
  for(let j=0;j<6;j++)leaf(x,floor,z,j*2.4+z,.52+random()*.94,1.25+random()*.94,1,.22,3,Math.floor(random()*3))
  if(random()<.42)continue
  const petals=random()<.5?'#ff8873':'#fffef0'
  for(let j=0;j<5;j++)pebble(x+C(j*tau/5)*.145,floor+.62,z+S(j*tau/5)*.14,.109,.094,.11,petals,'#fff2b8','#eabd67')
  pebble(x,floor+.66,z,.106,.11,.106,'#ffdb42','#ffae36','#ea8c2c')
 }
 // Local coordinates on the beach: u runs parallel to the water, v points inland.
 function local(x,z,y,angle){
  return (u,v,h=0)=>[x+v*C(angle)+u*S(angle),y+h,z-u*C(angle)+v*S(angle)]
 }
 function strip(p,u,v,w,d,h,color){
  quad(p(u,v,h),p(u+w,v,h),p(u+w,v+d,h),p(u,v+d,h),color)
 }
 mark(null)
 const mat=local(-4.5,10.12,floor+.032,-.28)
 strip(mat,-1.19,-1.53,2.46,3.2,-.02,'#d3a26c')
 mark('mat',0.009)
 strip(mat,-1.22,-1.6,2.44,3.2,0,'#fff9df')
 for(let i=0;i<6;i++)for(let j=0;j<8;j++){
  strip(mat,-1.14+.38*i,-1.52+.38*j,.38,.38,.009,['#fffbee','#ffb3a6','#f66565'][i%2+j%2])
 }
 for(const sign of [-1,1])for(let i=0;i<12;i++)strip(mat,-1.15+i*.198,sign>0?1.6:-1.73,.085,.13,0,'#fff5df')
 mark(null)
 const [ux,,uz]=mat(-.55,-1.05)
 disc(ux+.37,floor+.019,uz-.35,1.13,1.33,'#dba669',12)
 function column(x,y,z,r,h,color,shade,n=6){
  const base=ring(x,y,z,r,r,n),cap=ring(x,y+h,z,r,r,n)
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   quad(base[i],base[j],cap[j],cap[i],i<n/2?color:shade)
  }
  disc(x,y+h,z,r,r,color,n)
 }
 mark('umbrella',0.055)
 column(ux,floor,uz,.044,2.13,'#fff5ce','#be7b4b')
 const canopy=local(ux,uz,floor+2.28,.15)
 for(let i=0;i<12;i++){
  const edge=(k,r,h)=>canopy(C(k*tau/12)*r,S(k*tau/12)*r,h)
  const a=edge(i,.78,-.17),b=edge(i+1,.78,-.17),c=edge(i,1.43,-.56),d=edge(i+1,1.43,-.56)
  const [top,side,hem]=i%2?['#fffef0','#ffefc5','#ffc88a']:['#ff8762','#fa514f','#d94351']
  tri(canopy(0,0),a,b,top)
  quad(a,b,d,c,top,side)
  tri(c,d,edge(i+.5,1.38,-.75),hem)
 }
 pebble(ux,floor+2.27,uz,.118,.12,.118,'#ffcf62','#f99c42','#ba6743')
 mark('basket',0.03)
 const [bx,by,bz]=mat(.52,.56)
 column(bx,by,bz,.36,.36,'#e69c4e','#b16c3a',8)
 column(bx,by+.31,bz,.4,.08,'#ffce79','#cf8344',8)
 for(let i=0;i<4;i++)pebble(bx+.18*C(i*1.7),by+.41,bz+.18*S(i*1.7),.14,.18,.14,i%2?'#ff6054':'#aadc49','#fca035','#d37624')
 // Open speedboat hull, recessed seats, tinted windscreen and outboard motor.
 mark('boat')
 const boatStart=points.length/3
 const boat=local(-11.46,-4.93,sea+.075,.18)
 const hull=[[-1.48,-.62],[.43,-.62],[1.16,-.43],[1.93,0],[1.16,.43],[.43,.62],[-1.48,.62]]
 function rim(scale,h){return hull.map(([u,v])=>boat(u*scale,v*scale,h+Math.max(0,u-.55)*.12))}
 const keel=rim(.82,-.13),stripe=rim(.95,.21),lip=rim(1,.4),inside=rim(.78,.4),seat=rim(.72,.28)
 for(let i=0;i<hull.length;i++){
  const j=(i+1)%hull.length
  quad(keel[i],keel[j],stripe[j],stripe[i],'#114d85','#27acdd')
  quad(stripe[i],stripe[j],lip[j],lip[i],'#ff7954','#ffac52')
  quad(lip[i],lip[j],inside[j],inside[i],'#fff9dc')
  quad(inside[i],inside[j],seat[j],seat[i],'#76b4c7')
  tri(seat[i],seat[j],boat(0,0,.28),'#176486')
 }
 for(const u of [-1.06,-.34])strip(boat,u,-.42,.29,.84,.43,'#fff3ce')
 quad(boat(.44,-.51,.41),boat(.44,.51,.41),boat(.17,.43,.82),boat(.17,-.43,.82),'#177aab','#85e5f0')
 strip(boat,.15,-.45,.06,.9,.83,'#fffef6')
 const engine=boat(-1.57,0,.04)
 column(engine[0],engine[1],engine[2],.23,.54,'#344f6d','#193d59')
 mark(null)
 for(const sign of [-1,1]){
  tri(boat(1.26,sign*.38),boat(-2.9,sign*1.08),boat(-1.17,sign*.63),'#ecffff','#9cefe4','#ffffff')
  tri(boat(-1.4,sign*.19),boat(-3.3,sign*.44),boat(-1.92,sign*.5),'#ffffff','#84dedb','#ecfffa')
 }
 const boatEnd=points.length/3
 // Seashells and small patches of rounded shingle along the high-water mark.
 for(const [x,z] of [[-7.6,-10.2],[-7.44,7.2],[3.3,-10.4],[12.15,6.8]]){
  mark('shell',0.017)
  for(let i=0;i<4;i++){
   const r=.06+random()*.11
   pebble(x+random()*.5,floor,z+random()*.76,r,r*.69,r*.85,'#fff8dd','#efc290','#cd9369')
  }
  for(let i=0;i<6;i++){
   const tip=k=>[x-.22*C(k*.42-.94),floor+.06,z+.23*S(k*.42-.94)]
   tri([x+.09,floor+.14,z],tip(i),tip(i+1),i%2?'#ffab83':'#fff7cf')
  }
 }
 // Short tapered poles, oriented in the prop's own coordinate system.
 function rod(a,b,r,tint='#fff6d6',shade='#ce844a'){
  const dir=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
  const u=new T.Vector3(Math.abs(dir.y)>.9?1:0,Math.abs(dir.y)>.9?0:1,0).cross(dir).normalize()
  const v=dir.clone().cross(u)
  const face=(p,i)=>new T.Vector3().fromArray(p).addScaledVector(u,r*C(i*tau/3)).addScaledVector(v,r*S(i*tau/3)).toArray()
  for(let i=0;i<3;i++)quad(face(a,i),face(b,i),face(b,i+1),face(a,i+1),i===0?shade:tint)
 }
 // Canvas A-frame, open at both ends, with a contrasting inner lining.
 mark(null)
 const tent=local(3.25,-14.15,floor+.028,2.53)
 disc(3.46,floor+.018,-14.2,2.08,2.19,'#e8bd80',10)
 mark('tent',0.043)
 strip(tent,-1.5,-1.35,3,2.7,0,'#97594a')
 strip(tent,-.81,1,1.62,1.09,.01,'#ed7c50')
 for(const sign of [-1,1]){
  const roof=(u,v)=>tent(sign*u*1.67,v,2.26*(1-u)+.055)
  for(const [a,b,color,shadow] of [[0,.09,'#fff4c3','#ffe2a0'],[.09,.8,'#5ee2d1','#23b7b0'],[.8,.91,'#fffcdf','#fff0b3'],[.91,1,'#1aa19e','#197c98']]){
   quad(roof(a,-1.51),roof(a,1.51),roof(b,1.51),roof(b,-1.51),sign>0?color:shadow,shadow)
  }
  const v=1.36*sign
  tri(tent(-1.55,v,0),tent(1.55,v,0),tent(0,v,2.25),'#ffe59f','#fff5cd','#fffbea')
  tri(tent(-.91,v+sign*.014,.04),tent(.91,v+sign*.014,.04),tent(0,v+sign*.014,1.91),'#316577','#234769','#184963')
  for(const side of [-1,1]){
   rod(tent(side*1.58,v,.02),tent(-side*.14,v,2.49),.051,'#ffcb7b','#aa6541')
   tri(tent(0,v+sign*.03,1.93),tent(side*1.18,v+sign*.03,.09),tent(side*.78,v+sign*.03,.51),'#ff9a58')
  }
 }
 rod(tent(0,1.36,2.25),tent(0,1.36,2.99),.034)
 tri(tent(0,1.36,2.98),tent(.69,1.4,2.79),tent(0,1.36,2.61),'#ff6c56')
 for(let j=0;j<5;j++)strip(tent,-.76,1.48+j*.12,1.52,.035,.019,'#ffe4ad')
 // Two striped folding chairs facing the water.
 function chair(x,z,a,cloth){
  const p=local(x,z,floor+.025,a)
  mark(null)
  disc(x,floor+.014,z,.93,.62,'#e8bb7d',8)
  mark('chair',0.025)
  for(const side of [-.51,.51]){
   rod(p(side,-.76,0),p(side,.75,1.47),.062,'#ffda91')
   rod(p(side,.66,0),p(side,-.66,.61),.064,'#efaf65','#a15a34')
  }
  for(let i=0;i<7;i++){
   const u=(i-3.5)*.14,v=u+.14,tint=i%2?'#fffbe9':cloth
   quad(p(u,-.64,.56),p(v,-.64,.56),p(v,.0,.39),p(u,.0,.39),tint)
   quad(p(u,.0,.39),p(v,.0,.39),p(v,.72,1.4),p(u,.72,1.4),tint)
  }
  for(const [v,h] of [[-.64,.56],[.72,1.4]])rod(p(-.55,v,h),p(.55,v,h),.049)
 }
 chair(-4.18,-12.61,-.36,'#ff6b56')
 chair(-3.62,-14.68,-.06,'#35bccc')
 mark(null)
 const tx=-4.05,tz=-13.61
 disc(tx,floor+.017,tz,.48,.37,'#e0b37a')
 mark('table',0.02)
 column(tx,floor,tz,.067,.55,'#ffdda0','#b47c48')
 column(tx,floor+.52,tz,.39,.077,'#fff4cf','#d4944e',9)
 column(tx,floor+.60,tz,.104,.24,'#ffc54b','#fd7c4a')
 rod([tx,floor+.78,tz],[tx+.08,floor+1,tz],.019,'#fffdf7')
 function crab(x,z,angle,k){
  const origin=local(x,z,floor+.03,angle)
  const p=(u,v,h)=>origin(k*u,k*v,k*h)
  const red=['#ff8650','#ef4737','#bd4036']
  mark(null)
  disc(x,floor+.022,z,k*.3,k*.48,'#ce9266',8)
  mark('crab',0.074)
  pebble(...p(0,0,.13),.26*k,.28*k,.38*k,...red)
  for(const side of [-1,1]){
   for(let i=0;i<3;i++)tri(p(side*.24,i*.14-.16,.24),p(side*.59,i*.21-.24,0),p(side*.31,i*.14-.05,.09),'#f15537')
   rod(p(side*.24,.05,.15),p(side*.48,.17,.42),.054*k,'#ef5433','#cb3929')
   pebble(...p(side*.51,.19,.41),.143*k,.17*k,.157*k,...red)
   tri(p(side*.48,.21,.47),p(side*.65,.2,.69),p(side*.63,.19,.45),'#ff5937')
   pebble(...p(side*.14,.095,.395),.081*k,.116*k,.08*k,'#fffdf6','#fff2d1','#ffe4b6')
   pebble(...p(side*.14,.157,.449),.045*k,.054*k,.041*k,'#163852','#163852','#245362')
  }
 }
 crab(-8.43,-1.68,.22,.78)
 // Layered scalloped ground cover softens the transition into the grove.
 for(let i=0;i<19;i++){
  const z=-16+i*1.8+random()*.68,x=meadowX(z)+.37
  mark('grass',0.018)
  disc(x,floor+.02,z,.78+random()*.81,1.36, i%2?'#b6df72':'#addd78',9)
  for(let j=0;j<6;j++){
   const a=random()*tau,h=.17+random()*.34
   tri([x-.76,floor+.04,z+j*.19],[x-.67,floor+.04,z+j*.19+.15],[x-.74+C(a)*.27,floor+h,z+j*.19+S(a)*.27],i%2?'#70bf63':'#84c653')
  }
 }
 // Distant vegetation stays in the static batch, with fewer facets than the near trees.
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   const x=[-1.7,3.7,6.4,9.7][i],z=side*([22,17.7,16.6,20.2][i]+random()*1.9)
   mark(null)
   disc(x,floor+.025,z,2.1,2.06,'#d4e48a',10)
   mark('bush',0.025)
   pebble(x+.52,floor,z+.14,1.35,.72+random(),1.46,...greens[i%3])
   if(i===2||i===3)continue
   mark('palm',0.09)
   const h=2.5+random()*1.65,bend=(random()-.5)*2
   const trunk=ring(x,floor,z,.3,.3,5),crown=ring(x+bend,floor+h,z,.14,.14,5)
   for(let k=0;k<5;k++)quad(trunk[k],trunk[(k+1)%5],crown[(k+1)%5],crown[k],k%2?'#c87a4c':'#eaab60','#f8cc7f')
   for(let k=0;k<7;k++)leaf(x+bend,floor+h,z,k*tau/7+i,1.55+random()*.75,1.3+random(),2.04,.46,3,(k+i)%3)
  }
  for(const [x,z,r] of [[-5.2,21.4,1.35],[-4.7,20.35,.81],[2.55,16.84,.68],[4.4,13.3,.82],[4.7,12.4,.46]]){
   if(side<0&&z<14)continue
   mark('stone')
   pebble(x,floor,side*z,r,r*.76,r*.85,'#ffe8c0','#d7ad89','#b98165')
  }
 }
 for(let i=0;i<16;i++){
  const x=forestOffset+16.1+random()*4,z=i*3.2-24
  thicket(x,z,3.2+random(),2+random()*2.6,3.6,greens[i%3])
 }
 // A pair of longboards planted nose-up near the far end of the camp.
 for(const side of [-1,1]){
  mark('surfboard',0.048)
  const p=local(-1.12,-17+.57*side,floor,-.62)
  const edge=(a,d)=>p(.49*C(a)+side*.32*S(a),d,1.46+1.58*S(a))
  for(let i=0;i<12;i++){
   const a=i*tau/12,b=(i+1)*tau/12
   for(const d of [-.096,.096])tri(edge(a,d),edge(b,d),p(0,d,1.46),i%6===1?'#fff9dd':side===1?'#ff8159':'#36bfd2')
   quad(edge(a,-.096),edge(b,-.096),edge(b,.096),edge(a,.096),'#fff0bb')
  }
 }
 mark(null)
 const sand=flush()
 const attr=sand.geometry.attributes.position
 const targets=ranges.filter(r=>r.kind)
 const wind=new Float32Array(attr.count*2),ids=new Uint16Array(attr.count/3)
 const v=new T.Vector3()
 targets.forEach((r,index)=>{
  const bounds=new T.Box3()
  for(let i=r.start;i<r.end;i++)bounds.expandByPoint(v.fromBufferAttribute(attr,i))
  r.pivot=bounds.getCenter(new T.Vector3())
  r.pivot.y=bounds.min.y
  r.height=bounds.max.y-bounds.min.y
  ids.fill(index+1,r.start/3,r.end/3)
  for(let i=r.start;i<r.end;i++){
   wind[i*2]=r.wind*(.1+.9*(attr.getY(i)-bounds.min.y)/Math.max(.001,r.height))
   wind[i*2+1]=index*2.4
  }
 })
 sand.geometry.setAttribute('breeze',new T.BufferAttribute(wind,2))
 attr.setUsage(T.DynamicDrawUsage)
 // Idle sway runs in the existing vertex pass. Only pressed ranges are uploaded.
 sand.material=material.clone()
 sand.material.onBeforeCompile=shader=>{
  shader.uniforms.tide=time
  shader.vertexShader='uniform float tide; attribute vec2 breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   if(gl_VertexID < ${waterEnd} && position.y < -1.16){
    float swell=sin(tide*1.34 + position.z*.64 + position.x*.44);
    transformed.x+=.16*swell;
    transformed.y+=.038*swell;
    if(gl_VertexID >= ${glints}){
     transformed.z+=.19*sin(tide+position.x*2.);
     vColor.rgb*=.85+.15*sin(position.z*3.+tide*2.5);
    }
   }else if(gl_VertexID >= ${boatStart} && gl_VertexID < ${boatEnd}){
    transformed.y+=.045*sin(tide*1.34-.85)+.022*(position.z+4.93)*sin(tide*1.7);
    transformed.z+=.13*sin(tide*.62);
   }else if(breeze.x>0.0){
    float phase=tide*1.83+breeze.y;
    transformed.z+=breeze.x*sin(phase);
    transformed.y+=breeze.x*.55*sin(phase*1.53);
   }`)
 }
 const trees=[]
 for(const [x,z,h,lean] of [[10,-10,3.4,.45],[10.9,-7.8,2.3,-.9],[9.75,-3.7,3.54,-.72],[11.35,-1.7,2.2,.41],[9.7,4.85,2.82,-.8],[10,9.5,3.56,-.4]]){
  const bend=random()*1.9-.95,phase=random()*tau,fronds=7+Math.floor(random()*4),hue=Math.floor(random()*3)
  disc(.13,.04,.05,1.06,.78,'#83ca60',9)
  disc(.04,.051,.02,.54,.39,'#549e51',8)
  for(let j=0;j<7;j++)leaf(0,.06,0,j*2.4+phase,.54+random()*.55,1.1+random()*.46,.87,.2,2,j%3)
  pebble(.32,.04,-.18,.22,.23,.2,'#fff4ce','#e7bd8b','#ca8e60')
  let last=ring(0,0,0,.32,.32)
  for(let i=1;i<=7;i++){
   const t=i/7,r=(.29-.15*t)*h/3,next=ring(lean*t*t,h*t,bend*t*t,r,r)
   for(let j=0;j<7;j++){
    const k=(j+1)%7
    quad(last[j],last[k],next[k],next[j],j===0||j>4?'#a66846':'#d08546',j===0||j>4?'#ce8c57':'#ffcd78')
   }
   last=next
  }
  if(h<2.6){
   for(let i=0;i<5;i++){
    const dx=i===4?0:C(i*1.57)*.71,dz=i===4?0:S(i*1.57)*.71
    pebble(lean+dx,h-.58+(i===4?.64:random()*.34),bend+dz,1.13,1.19,1.19,...greens[(i+hue)%3])
   }
  }else for(let i=0;i<fronds;i++){
   const low=i%2
   leaf(lean,h,bend,i*tau/fronds+phase,(low?1.3:1.64)+random()*.6,(low?1.2:1.86)+random()*.44,1.8+random()*.55,.3+random()*.15,5,i%3?hue:(hue+1)%4)
  }
  for(let i=0;i<3;i++)pebble(lean+C(i*2.1)*.22,h-.24,bend+S(i*2.1)*.22,.235,.32,.24,'#f2ab49','#b76b38','#8b5636')
  const tree=flush()
  tree.position.set(x-.55+forestOffset,floor,z)
  trees.push(tree)
 }
 function pick(ray,press,grab){
  const hit=ray.intersectObjects([sand,...trees.filter(tree=>tree.visible)],false)[0]
  if(!hit)return
  const target=hit.object===sand?targets[ids[hit.faceIndex]-1]:hit.object
  if(!target)return
  if(grab)return target.isMesh?{node:target}:{node:sand,range:target}
  if(press){
   if(!target.isMesh&&!target.rest)target.rest=attr.array.slice(target.start*3,target.end*3)
   active.set(target,performance.now())
  }
  return target.kind||'palm'
 }
 function update(angle,t){
  time.value=t
  for(const tree of trees){
   const {x,z}=tree.position
   const depth=x*C(angle)-z*S(angle)
   // Cut away only palms between the lens and the playable area.
   tree.visible=depth<2.96
   if(tree.visible)tree.scale.set(1,.84,1).multiplyScalar(1-T.MathUtils.smoothstep(depth,.85,2.96))
   tree.rotation.x=.023*S(t*1.64+z)
   tree.position.y=floor
  }
  const now=performance.now()
  for(const [target,start] of active){
   const u=Math.min(1,(now-start)/720)
   const f=T.MathUtils.clamp((u-.14)/.59,0,1),jump=4*f*(1-f)
   const squash=u<.14?S(Math.PI*u/.14):u<.73?-.56*jump:.52*S(tau*(u-.73)/.27)*(1-u)/.27
   const sy=1-.38*squash,sx=1+.16*squash
   if(target.isMesh){
    target.position.y+=jump*.61
    if(target.visible)target.scale.multiply(v.set(sx,sy,sx))
   }else{
    const {start:first,pivot,rest,height}=target
    const lift=(.5+Math.min(.34,.13*height))*jump
    for(let i=0;i<rest.length;i+=3){
     attr.setXYZ(first+i/3,pivot.x+(rest[i]-pivot.x)*sx,pivot.y+(rest[i+1]-pivot.y)*sy+lift,pivot.z+(rest[i+2]-pivot.z)*sx)
    }
    attr.addUpdateRange(first*3,rest.length)
    attr.needsUpdate=true
   }
   if(u===1)active.delete(target)
  }
 }
 return {update,pick,busy:()=>active.size>0,landscape}
}
