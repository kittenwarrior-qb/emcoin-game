import * as T from 'three'

// Maple veneer, painted once in local desk coordinates.
export function maple(c){
 let seed=712
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const grad=c.createLinearGradient(-10,-8,9,12)
 ;['#efb079','#ffd59d','#f9c08c','#e99d74'].forEach((v,i)=>grad.addColorStop(i/3,v))
 c.fillStyle=grad;c.fillRect(-34,-34,68,68)
 for(let p=-10;p<10;p++){
  const y=p*3.6+.76
  c.save();c.beginPath();c.rect(-34,y,68,3.6);c.clip()
  c.fillStyle=p%2?'#fff7bf23':'#bc552009';c.fillRect(-34,y,68,3.6)
  const knot=rand()*18-9,phase=rand()*6
  for(let i=0;i<31;i++){
   const t=rand()*3.6,start=-36+rand()*44
   c.beginPath()
   for(let j=0;j<=100;j++){
    const x=start+j*.32,u=(x-knot)*.57
    c.lineTo(x,y+t+.081*Math.sin(x*.67+phase+t)+.03*Math.sin(x*1.4+phase)+.36*(t-1.8)*Math.exp(-u*u))
   }
   c.lineCap='round';c.lineWidth=.022+rand()**3*.115
   c.strokeStyle=i%3?'#af552218':'#fff4c947';c.stroke()
  }
  for(let j=0;j<3;j++){
   c.beginPath();c.ellipse(knot,y+1.8,.29+j*.36,.064+.075*j,.05,0,Math.PI*2)
   c.lineWidth=.047;c.strokeStyle='#ae572121';c.stroke()
  }
  c.fillStyle='#a358383d';c.fillRect(-34,y,68,.043)
  c.fillStyle='#fff4c774';c.fillRect(-34,y+.043,68,.048)
  c.restore()
 }
}
export function supplies({prop,box,part,cyl,star,books,cream,pink,iris,gold}){
 const mint='#51cfc2',blue='#5da9f4',ink='#53446b',red='#f05973',pi=Math.PI
 function pencil(color){
  return ()=>{
   function rod(x,r,b,len,c){part(new T.CylinderGeometry(r,b,len,6),c,x,.124,0,0,0,pi/2)}
   rod(0,.125,.125,2.14,color)
   rod(1.23,.125,.038,.32,'#ffe4b5');rod(1.44,.04,.004,.108,color===gold?ink:color)
   rod(-1.08,.131,.131,.19,'#deddf9');rod(-1.25,.11,.11,.17,pink)
  }
 }
 function ruler(){
  box(0,.066,0,4.65,.13,.81,mint)
  box(0,.135,.28,4.58,.018,.19,'#92f1d9')
  for(let i=0;i<=40;i++){
   const len=i%5?.14:.35
   part(new T.PlaneGeometry(i%5?.028:.044,len),ink,-1.95+i*.1,.139,-.39+len/2,-pi/2)
  }
  cyl(-2.15,.145,.13,.089,.014,cream,.089,8)
 }
 function eraser(){
  box(0,.167,0,1.2,.33,.66,pink)
  box(-.15,.17,0,.75,.35,.69,'#fbf7ed')
  box(-.15,.176,0,.55,.364,.7,blue)
  star(-.15,.367,0,.17)
 }
 function notebook(){
  box(0,.06,0,3.66,.12,2.53,iris)
  for(const sign of [-1,1]){
   const x=sign*.88
   box(x,.155,0,1.71,.12,2.34,'#fff9ec')
   for(let i=0;i<8;i++)box(x,.218,-.77+i*.234,1.46,.009,.016,'#b4d3f9')
  }
  for(let i=-4;i<=4;i++)part(new T.TorusGeometry(.117,.026,5,10),ink,0,.213,i*.24)
  star(-.97,.23,-.17,.47)
  for(let i=0;i<3;i++)box(.74,.23,-.72+i*.34,1-i*.21,.018,.084,[pink,blue,mint][i])
 }
 prop('books',8.46,-6.76,.33,1.48,1.08,books)
 prop('ruler',-3.21,-7.49,-.16,2.5,.59,ruler)
 prop('eraser',1.26,-7.64,.38,.87,.56,eraser)
 prop('notebook',-9.74,-5.97,-.42,2.19,1.62,notebook)
 prop('pencil',-8.92,-1.59,1.08,1.49,.28,pencil(gold))
 prop('pencil',-9.65,-1.79,1.25,1.49,.28,pencil(red))
 for(let i=0;i<3;i++)prop('pencil',8.62+i*.5,-2.45-i*.24,1.25-i*.14,1.49,.28,pencil([iris,mint,pink][i]))
 prop('books',-7.59,6.93,2.93,1.5,1.15,books)
 prop('notebook',4.8,6.59,2.8,2.09,1.58,notebook)
 prop('pencil',2.14,6.54,2,1.49,.28,pencil(blue))
 prop('eraser',-3.52,6.55,2.67,.8,.54,eraser)
 prop('ruler',-9.5,4.42,1.16,2.5,.6,ruler)
 prop('paint',9.86,3.89,-1.24,1.93,1,()=>{
  box(0,.11,0,3.3,.22,1.74,blue)
  box(0,.23,0,3.19,.08,1.61,cream)
  for(let i=0;i<8;i++){
   const x=(i%4-1.5)*.77,z=i<4?-.38:.38
   cyl(x,.28,z,.343,.057,'#d9cde3',.343,12)
   cyl(x,.324,z,.29,.05,[pink,red,gold,'#a5d952',mint,blue,iris,ink][i],.29,12)
  }
 })
}
