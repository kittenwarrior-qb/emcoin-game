// Runs the prototype's own browser tests, unchanged, against the new client and server. What passes there must pass here.
//   npm run parity            every test
//   npm run parity -- lift    only files whose name contains "lift"
//   npm run parity -- --prototype   the same tests on the prototype itself, to compare
const path=require('node:path'),root=path.join(__dirname,'..')
if(process.env.EMCOIN_PARITY){
 // Loaded inside each test: pages come from the new server instead of the prototype's files.
 const Module=require('node:module'),load=Module._load,create=require('../server/index.cjs')
 const open=options=>create({...options,anyCode:true})
 // One wanted difference: with a home page there is "Rời phòng" instead of typing another room code inside the game.
 const compile=Module.prototype._compile
 Module.prototype._compile=function(code,file){
  if(path.basename(file)==='coop.cjs'){
   const old=/await click\(b,'changeRoom'\);.*room=test02\*'\)/
   if(!old.test(code))throw Error('coop.cjs đã đổi, xem lại parity.cjs')
   code=code.replace(old,"await click(b,'leave');await click(b,'leaveNow');await b.waitForSelector('#tables');await a.waitForSelector('.roster:has-text(\"1/5\")')")
  }
  return compile.call(this,code,file)
 }
 let base
 const ready=new Promise(ok=>{const s=open();s.listen(0,'127.0.0.1',()=>{base='http://127.0.0.1:'+s.address().port;s.unref();ok()})})
 Module._load=function(name,...rest){
  if(name==='./room.cjs')return open
  const lib=load.call(this,name,...rest)
  if(name!=='playwright')return lib
  return {...lib,chromium:{launch:async options=>{
   await ready
   const browser=await lib.chromium.launch(options)
   const page=p=>{
    const goto=p.goto.bind(p)
    p.goto=(url,o)=>{url=url.replace(/(:\d+)\/\?/,'$1/GocHocTap.html?');const m=url.match(/\/(GocHocTap|AnhSao|EmCoin)\.html(.*)$/);return goto(m&&(url.startsWith('file:')||!/[?&]room=/.test(url))?base+'/'+m[1]+'.html'+m[2]:url,o)}
    return p
   }
   const newPage=browser.newPage.bind(browser),newContext=browser.newContext.bind(browser)
   browser.newPage=async o=>page(await newPage(o))
   browser.newContext=async o=>{const c=await newContext(o),make=c.newPage.bind(c);c.newPage=async()=>page(await make());return c}
   return browser
  }}}
 }
}else{
 const fs=require('node:fs'),os=require('node:os'),{spawn}=require('node:child_process')
 const args=process.argv.slice(2),prototype=args.includes('--prototype'),only=args.filter(a=>!a.startsWith('--'))
 const skip={'rules.test.cjs':'không dùng trình duyệt','moods.test.cjs':'trang xem thử BanNho, không thuộc game'}
 const files=[...fs.readdirSync(root).filter(f=>f.endsWith('.test.cjs')&&!skip[f]),'smoke.cjs','branches.cjs','coop.cjs'].filter(f=>!only.length||only.some(o=>f.includes(o)))
 const work=fs.mkdtempSync(path.join(os.tmpdir(),'emcoin-parity-')),failed=[]
 const run=file=>new Promise(done=>{
  const cwd=path.join(work,file);fs.mkdirSync(cwd)
  // Tests that open files look for them in the folder they run in.
  if(prototype)for(const f of ['GocHocTap.html','AnhSao.html','EmCoin.html'])fs.copyFileSync(path.join(root,f),path.join(cwd,f))
  const at=Date.now(),child=spawn(process.execPath,[...(prototype?[]:['-r',__filename]),path.join(root,file)],{cwd,env:{...process.env,EMCOIN_PARITY:prototype?'':'1'}})
  let log='';child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d)
  const timer=setTimeout(()=>{log+='\nquá 150 giây';child.kill()},150e3)
  child.on('close',code=>{
   clearTimeout(timer)
   console.log((code?'HỎNG ':'đạt  ')+file+' '+Math.round((Date.now()-at)/1000)+'s'+(code?'\n'+log.trim().split('\n').slice(0,25).join('\n'):''))
   if(code)failed.push(file);done()
  })
 })
 ;(async()=>{
  const queue=[...files]
  await Promise.all(Array.from({length:4},async()=>{for(let f;f=queue.shift();)await run(f)}))
  fs.rmSync(work,{recursive:true,force:true,maxRetries:5,retryDelay:300})
  console.log(files.length-failed.length+' / '+files.length+' đạt');process.exitCode=failed.length?1:0
 })()
}
