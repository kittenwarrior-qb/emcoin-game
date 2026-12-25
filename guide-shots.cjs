// Photographs the real 3D board for the guide book. Run after a build, then build again to pack the pictures.
const {chromium}=require('playwright'),sharp=require('sharp'),fs=require('fs'),path=require('path')
const R=require('./rules.js'),url=require('url').pathToFileURL
process.chdir(__dirname)
const W=1200,H=675,DPR=1.6
// Tiles at the back of the board are photographed after turning it round.
const tiles={start:0,storm:1,normal:5,lucky:3,hug:4,rest:9,random:24,finish:15}
async function theme(browser,file,name){
 const out='guide-assets/'+name;fs.mkdirSync(out,{recursive:true})
 const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:DPR})
 await page.goto(url(path.resolve(file+'.html')).href+'?render')
 await page.waitForFunction(()=>window.renderShot(.4).calls>0)
 await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(500)
 await page.addStyleTag({content:'#ui,#tools,#pace,#notice{visibility:hidden!important}'})
 const save=async(id,clip,width)=>sharp(await page.screenshot({clip})).resize(width).webp({quality:78}).toFile(out+'/'+id+'.webp')
 let turned=0
 const roll=(age,a,b,from,angle=0)=>{const delta=angle-turned;turned=angle;return page.evaluate(([age,a,b,d,from])=>{renderRoll(age,a,b,d,from);renderRoll(age,a,b,0,from)},[age,a,b,delta,from])}
 await page.evaluate(()=>renderShot(.4));await save('board',{x:130,y:90,width:940,height:540},760)
 await roll(.62,4,3,0);await save('roll',{x:340,y:110,width:520,height:300},760)
 await roll(2.3,4,3,0);await save('total',{x:330,y:20,width:540,height:312},760)
 for(const [id,at] of Object.entries(tiles)){
  const a=4,b=3,n=a+b,from=(at-n+30)%30,back=at>=12&&at<=26
  await roll(R.timing.walk+n*R.timing.step+.85,a,b,from,back?Math.PI:0)
  const spot=await page.evaluate(()=>{let n=0,x=0,y=0;for(let j=120;j<innerHeight-10;j+=9)for(let i=100;i<innerWidth-100;i+=9)if(probeBoard(i,j)==='coin'){n++;x+=i;y+=j}return n?[x/n,y/n]:null})
  if(!spot)throw Error(name+' '+id+': coin not found')
  const w=520,h=300,x=Math.max(0,Math.min(W-w,spot[0]-w/2)),y=Math.max(0,Math.min(H-h,spot[1]-h*.56))
  await save(id,{x,y,width:w,height:h},760)
 }
 await page.close()
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{await Promise.all([['GocHocTap','study'],['EmCoin','board'],['AnhSao','stars']].map(([f,n])=>theme(browser,f,n)))}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
