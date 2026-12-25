// The guide reacts once when the coin stops, never while it passes a tile.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const bundle=require('esbuild').buildSync({bundle:true,write:false,format:'iife',globalName:'Landing',
 stdin:{contents:"export {makeLanding} from './landing.js';export {Scene} from 'three'",resolveDir:__dirname}}).outputFiles[0].text
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:640,height:360}})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'AnhSao.html')).href+'?render&lite')
  await p.waitForFunction(()=>renderShot(.5).calls>2)
  await p.addScriptTag({content:bundle})
  const calls=await p.evaluate(()=>{
   const R=EmCoinRules,N=R.TILES.length,out={},colors=new Proxy({},{get:()=>'#ffffff'})
   const make=heard=>Landing.makeLanding(new Landing.Scene(),R,colors,kind=>heard.push(kind))
   const run=(arrival,pos,n,from,hide,t0)=>{
    const land=R.timing.walk+n*R.timing.step
    for(let age=from;age<land+.35;age+=1/30)arrival.tick(t0+age,pos,{age,n},hide)
    for(let k=0;k<90;k++)arrival.tick(t0+land+.35+k/30,(pos+n)%N,null,hide)
   }
   for(const kind of new Set(R.TILES)){
    const heard=[];run(make(heard),(R.TILES.indexOf(kind)+N-7)%N,7,0,false,10);out[kind]=heard
   }
   const two=[],arrival=make(two);run(arrival,0,3,0,false,10);run(arrival,3,4,0,false,40)
   const late=[];run(make(late),0,3,R.timing.walk+3*R.timing.step+1,false,10)
   const hidden=[];run(make(hidden),0,3,0,true,10)
   return {out,two,expected:[R.TILES[3],R.TILES[7]],late,hidden}
  })
  assert.equal(Object.keys(calls.out).length,8)
  for(const [kind,heard] of Object.entries(calls.out))assert.deepEqual(heard,[kind])
  assert.deepEqual(calls.two,calls.expected)
  assert.deepEqual(calls.late,[])
  assert.deepEqual(calls.hidden,[])
  // On the real board: body tint changes, nothing is said and the mood stays.
  await p.evaluate(()=>{
   window.now=2500;performance.now=()=>now
   for(const id of ['menu','guide'])document.querySelector('[data-a="'+id+'"]').click()
   now=15000;renderShot(.6)
  })
  const mood=await p.inputValue('#mood')
  // The camera reframes on arrival, so compare the same instant with and without
  // the reaction. Reduced motion keeps the guide calm and serves as the baseline.
  const look=async(kind,reducedMotion)=>{
   await p.emulateMedia({reducedMotion})
   return p.evaluate(kind=>{
    const R=EmCoinRules,N=R.TILES.length,from=(R.TILES.indexOf(kind)+N-7)%N,land=R.timing.walk+7*R.timing.step
    for(let age=0;age<land+.5;age+=.05){now+=50;renderRoll(age,4,3,0,from)}
    now+=50;renderRoll(land+.5,4,3,0,from)
    const c=document.createElement('canvas');c.width=640;c.height=360
    const x=c.getContext('2d');x.drawImage(document.querySelector('canvas'),0,0)
    return [...x.getImageData(68,190,50,50).data]
   },kind)
  }
  const differ=(a,b)=>a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length
  const calm=await look('lucky','reduce'),again=differ(calm,await look('lucky','reduce'))
  console.log('calm',again.toFixed(2))
  for(const kind of Object.keys(calls.out)){
   const moved=differ(await look(kind,'no-preference'),calm)
   console.log(kind,moved.toFixed(2));assert.ok(moved>again+3,kind)
  }
  assert.equal(await p.locator('#speech').count(),0)
  assert.equal(await p.inputValue('#mood'),mood)
  assert.deepEqual(errors,[])
  console.log('Reactions OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
