// Artwork is baked into canvas textures once, before the first frame.
const tau=2*Math.PI
function gradient(g,colors){
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
function path(c,d,fill,stroke,width=1){
 const shape=new Path2D(d)
 if(fill){c.fillStyle=fill;c.fill(shape)}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(shape)}
}
export function felt(c){
 c.scale(1,9.36/5.62)
 c.beginPath();c.roundRect(0,0,256,154,19);c.clip()
 c.fillStyle=gradient(c.createLinearGradient(0,0,28,154),['#48c0da','#85dfd7','#cfedbf'])
 c.fillRect(0,0,256,156)
 path(c,'M0 21 Q62 8 110 25 T256 13 V0 H0Z','#ffffff36')
 path(c,'M0 132 Q45 112 122 134 T256 123 V156 H0Z','#fff8d961')
 c.strokeStyle='#ffffe2bc';c.lineWidth=.72
 c.beginPath();c.roundRect(3,3,250,148,17);c.stroke()
 c.save();c.translate(128,84)
 c.fillStyle='#ffffff25';c.beginPath();c.arc(0,0,51,0,tau);c.fill()
 c.strokeStyle='#ffffefbb';c.lineWidth=.7;c.stroke()
 for(let i=0;i<8;i++){
  c.rotate(tau/8)
  path(c,'M0 45 Q1 50 4 51 Q1 52 0 57 Q-1 52 -4 51 Q-1 50 0 45','#fffad9')
 }
 c.restore()
 for(const [x,y,r] of [[20,18,23],[43,37,5],[215,10,9],[238,131,34],[198,141,6],[68,127,12],[79,138,4],[175,37,13],[162,18,4]]){
  c.save();c.translate(x,y)
  c.fillStyle=gradient(c.createRadialGradient(0,0,0,0,0,r),['#ffffff03','#ffffff10','#ffffff67'])
  c.beginPath();c.arc(0,0,r,0,tau);c.fill()
  c.strokeStyle='#fff9';c.lineWidth=r*.105;c.lineCap='round'
  c.beginPath();c.arc(0,0,r*.79,3.65,4.34);c.stroke()
  c.restore()
 }
}
export function woodgrain(c){
 c.beginPath();c.roundRect(0,0,256,256,30);c.clip()
 c.fillStyle=gradient(c.createLinearGradient(0,0,0,256),['#f6d592','#edb970','#d69251','#ffdc99'])
 c.fillRect(0,0,256,256)
 for(let j=1;j<134;j++){
  c.beginPath()
  for(let x=0;x<=256;x+=2)c.lineTo(x,2*j+1.2*Math.sin(x*.07+j*.6)+.42*Math.sin(x*.23+j))
  c.strokeStyle=j%3?'#fff6be44':'#95532344';c.lineWidth=.46;c.stroke()
 }
}
const symbols={
 normal:'M0 -79 Q9 -16 70 0 Q9 14 0 79 Q-10 15 -70 0 Q-10 -17 0 -79Z',
 storm:'M6 -78 L-58 11 L-9 11 L-25 80 L61 -19 L14 -19 L40 -78Z',
 hug:'M0 70 C-128 -14 -43 -101 0 -45 C48 -101 121 -14 0 70Z',
 lucky:'M0 -75 L22 -24 L76 -20 L35 16 L46 70 L0 42 L-47 70 L-36 16 L-76 -20 L-22 -24Z',
 random:'M24 -77 A76 76 0 1 0 74 34 A69 69 0 0 1 24 -77',
 finish:'M-50 -71H-39V-62 Q-10 -85 22 -62 Q42 -49 65 -68 V5 Q42 25 10 7 Q-14 -6 -39 12 V76 H-50Z',
 start:'M-80 0 L-9 -66 L-9 -29 H75 V29 H-9 V66Z',
 rest:'M-65 -23 H62 Q63 41 27 49 H-32 Q-64 35 -65 -23 M-67 61 H63 V72 H-67Z'
}
export function tile(c,k,i,color){

 c.beginPath();c.arc(128,128,127,0,tau)
 c.fillStyle=color;c.fill()
 c.fillStyle=gradient(c.createLinearGradient(0,0,0,256),['#ffffff48','#ffffff03','#214b681a']);c.fill()
 c.translate(128,152);c.scale(.95,.95);c.lineJoin='round';c.lineCap='round'
 c.shadowColor='#21466844';c.shadowOffsetY=4
 tileMark(c,k)
}
export function tileMark(c,k,fill='#fffef8',stroke=5){
 c.lineJoin='round';c.lineCap='round'
 path(c,symbols[k],fill,'#fffef8',stroke)
 if(k==='rest')path(c,'M53 -11 Q101 -12 56 22 M-15 -39 Q-30 -46 -14 -70 M15 -40 Q0 -51 15 -77',null,'white',11)
}
