// Screen-space bursts for cards, gifts and the shared win. The canvas exists
// only while something is flying, so an idle screen costs nothing.
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const colors=['#ff7a86','#ffc83d','#5fd3a8','#5cb8f5','#b48cf2','#ff9f5a']
const between=(a,b)=>a+Math.random()*(b-a)
const heart=new Path2D('M0 9 C-17 -3 -9 -15 0 -6 C9 -15 17 -3 0 9Z'),spark=new Path2D('M0 -11 Q1.6 -1.6 11 0 Q1.6 1.6 0 11 Q-1.6 1.6 -11 0 Q-1.6 -1.6 0 -11Z')
let canvas,c,bits=[],last=0
function draw(now){
 const dt=Math.min(.05,(now-last)/1000);last=now
 const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio,1.5)
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
 c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h)
 bits=bits.filter(b=>{
  b.age+=dt
  if(b.age<0)return true
  const drag=Math.exp(-b.drag*dt)
  b.vx*=drag;b.vy=b.vy*drag+b.fall*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.turn+=b.spin*dt
  const u=b.age/b.life
  if(u>=1||b.y>h+30)return false
  c.save();c.translate(b.x+(b.sway?b.sway*Math.sin(b.age*4+b.phase):0),b.y);c.rotate(b.turn)
  c.globalAlpha=Math.min(1,(1-u)*3);c.fillStyle=b.color
  const size=b.size*Math.min(1,b.age*12+.3)
  if(b.kind==='paper'){c.scale(size*Math.cos(b.age*b.flip+b.phase),size);c.fillRect(-.5,-.8,1,1.6)}
  else{c.scale(size/20,size/20);c.lineWidth=5;c.strokeStyle='#fffdf4';c.lineJoin='round';const p=b.kind==='heart'?heart:spark;c.stroke(p);c.fill(p)}
  c.restore()
  return true
 })
 if(bits.length)requestAnimationFrame(draw)
 else{canvas.remove();canvas=null}
}
function launch(list){
 if(reduced.matches||document.hidden)return
 bits.push(...list)
 if(canvas)return
 canvas=document.createElement('canvas');canvas.id='party';canvas.setAttribute('aria-hidden','true')
 c=canvas.getContext('2d');document.body.append(canvas)
 last=performance.now();requestAnimationFrame(draw)
}
const bit=o=>({age:0,life:1,size:20,drag:2.4,fall:0,spin:between(-3,3),turn:between(-.5,.5),phase:between(0,6),flip:between(5,10),sway:0,vx:0,vy:0,color:'#ffc83d',kind:'spark',...o})
const unit=()=>Math.min(innerWidth,innerHeight*1.6)/1000
// A contribution reaching the shared heart. Fuller funds answer with more.
export function giftBurst(x,y,fill=0){
 const k=Math.max(.7,unit()),count=Math.round(12+14*fill)
 launch(Array.from({length:count},(_,i)=>{
  const a=2*Math.PI*i/count+between(-.2,.2),v=between(150,330)*k
  return bit({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a)+30,fall:260*k,life:between(.6,1.05),size:between(15,27)*k,kind:i%2?'heart':'spark',color:i%2?'#ff6f83':'#ffc53a'})
 }))
}
// Sparks leave the edge of a freshly dealt card.
export function cardBurst(rect,color='#ffd257'){
 const k=Math.max(.7,unit())
 launch(Array.from({length:22},(_,i)=>{
  const side=i%4,f=between(0,1),x=side<2?rect.left+rect.width*f:side===2?rect.left:rect.right,y=side<2?(side?rect.bottom:rect.top):rect.top+rect.height*f
  const dx=x-(rect.left+rect.width/2),dy=y-(rect.top+rect.height/2),d=Math.hypot(dx,dy)||1,v=between(90,230)*k
  return bit({x,y,vx:dx/d*v,vy:dy/d*v,life:between(.55,1),size:between(14,30)*k,color:i%3?color:'#fff0a3',age:-between(0,.12)})
 }))
}
// Two cannons, then a slow shower over the whole table.
export function celebrate(lite=false){
 const w=innerWidth,h=innerHeight,k=Math.max(.75,unit()),many=lite?.5:1,list=[]
 for(let shot=0;shot<3;shot++)for(const side of [0,1])for(let i=0;i<26*many;i++){
  const a=(side?Math.PI:0)+(side?1:-1)*between(.75,1.35),v=between(650,1350)*k
  list.push(bit({x:side?w+10:-10,y:h*.86,vx:v*Math.cos(a),vy:v*Math.sin(a),drag:1.5,fall:560*k,life:between(2,3.2),size:between(9,17)*k,sway:8,kind:i%7?'paper':'heart',color:colors[i%6],age:-.55*shot-between(0,.09),...(i%7?{}:{size:26*k})}))
 }
 for(let i=0;i<90*many;i++)list.push(bit({x:between(0,w),y:-20,vy:between(70,150)*k,drag:.25,fall:28*k,life:between(4,5.5),size:between(9,16)*k,sway:between(10,32),kind:i%9?'paper':'spark',color:colors[i%6],age:-between(.7,3.4),...(i%9?{}:{size:24*k})}))
 launch(list)
}
