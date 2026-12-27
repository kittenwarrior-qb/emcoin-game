// Serves the built client, opens rooms, and carries messages between phones and rooms.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {randomInt,createHash}=require('node:crypto')
const {WebSocketServer}=require('ws')
const {createRoom,COUNTS}=require('./room.cjs')
const createStore=require('./store.cjs')
const LETTERS='ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const TYPES={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',webp:'image/webp',woff2:'font/woff2',txt:'text/plain; charset=utf-8'}
const codeOf=v=>{const code=String(v||'').toUpperCase();return /^[A-Z0-9_-]{4,32}$/.test(code)?code:null}

// Everything in dist is read once; only names that exist there can be asked for.
function readSite(dir){
 const files=new Map()
 if(!fs.existsSync(dir))return files
 for(const entry of fs.readdirSync(dir,{recursive:true,withFileTypes:true})){
  if(!entry.isFile()||entry.name.endsWith('.br'))continue
  const full=path.join(entry.parentPath,entry.name),url='/'+path.relative(dir,full).split(path.sep).join('/')
  const body=fs.readFileSync(full),br=fs.existsSync(full+'.br')?fs.readFileSync(full+'.br'):null
  files.set(url,{body,br,type:TYPES[path.extname(full).slice(1)]||'application/octet-stream',
   cache:url.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache',
   etag:'"'+createHash('sha1').update(body).digest('hex').slice(0,16)+'"'})
 }
 if(files.has('/index.html'))files.set('/',files.get('/index.html'))
 return files
}
function limiter(max,every){
 const seen=new Map()
 return key=>{
  const now=Date.now(),hit=seen.get(key)
  if(seen.size>5000)for(const [k,v] of seen)if(now>v.until)seen.delete(k)
  if(!hit||now>hit.until){seen.set(key,{n:1,until:now+every});return true}
  return ++hit.n<=max
 }
}

function createServer({dice,dataDir=null,site=path.join(__dirname,'../client/dist'),anyCode=false,keep=24*3600e3,maxRooms=500,trustProxy=false,perMinute={create:20,look:120}}={}){
 const files=readSite(site),store=createStore(dataDir),rooms=new Map()
 function open(code,options){
  const room=createRoom({code,dice,...options,onChange:()=>store.save(code,room.save)})
  rooms.set(code,room);return room
 }
 for(const saved of store.load()){
  if(Date.now()-saved.touched>keep)store.remove(saved.code)
  else try{open(saved.code,{saved})}catch(e){console.error('Bỏ qua phòng hỏng',saved.code,e.message)}
 }
 const sweep=setInterval(()=>{
  for(const [code,room] of rooms)if(!room.online&&Date.now()-room.touched>keep){room.dispose();rooms.delete(code);store.remove(code)}
 },60e3).unref()
 const mayCreate=limiter(perMinute.create,60e3),mayLook=limiter(perMinute.look,60e3)
 const ip=req=>trustProxy&&String(req.headers['x-forwarded-for']||'').split(',').at(-1).trim()||req.socket.remoteAddress

 function json(res,status,data){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))
 }
 async function readJson(req){
  let text=''
  for await(const part of req){text+=part;if(text.length>1024)throw Error('too big')}
  return JSON.parse(text)
 }
 async function api(req,res,url){
  if(url==='/healthz')return json(res,200,{ok:true,rooms:rooms.size})
  if(url==='/api/rooms'&&req.method==='POST'){
   if(!mayCreate(ip(req)))return json(res,429,{error:'slow'})
   let body;try{body=await readJson(req)}catch{return json(res,400,{error:'bad'})}
   if(!COUNTS.includes(body?.seats))return json(res,400,{error:'seats'})
   if(rooms.size>=maxRooms)return json(res,503,{error:'busy'})
   let code
   do code=Array.from({length:5},()=>LETTERS[randomInt(LETTERS.length)]).join('');while(rooms.has(code))
   const room=open(code,{count:body.seats});store.save(code,room.save)
   return json(res,201,room.info())
  }
  const code=url.startsWith('/api/rooms/')&&req.method==='GET'&&codeOf(url.slice(11))
  if(!code)return json(res,404,{error:'missing'})
  if(!mayLook(ip(req)))return json(res,429,{error:'slow'})
  const room=rooms.get(code)
  return room?json(res,200,room.info()):json(res,404,{error:'missing'})
 }
 const server=http.createServer((req,res)=>{
  const url=req.url.split('?')[0]
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','same-origin')
  res.setHeader('Content-Security-Policy',"frame-ancestors 'self'")
  if(url.startsWith('/api/')||url==='/healthz')return void api(req,res,url).catch(e=>{console.error(e);if(!res.headersSent)json(res,500,{error:'server'})})
  const file=files.get(url)
  if(!file||!['GET','HEAD'].includes(req.method)){
   res.writeHead(file?405:404,{'Content-Type':'text/plain; charset=utf-8'})
   return res.end(files.size?'Không tìm thấy trang':'Chưa có client. Chạy: npm run build:client')
  }
  const headers={'Content-Type':file.type,'Cache-Control':file.cache,ETag:file.etag,Vary:'Accept-Encoding'}
  if(req.headers['if-none-match']===file.etag){res.writeHead(304,headers);return res.end()}
  const body=file.br&&/\bbr\b/.test(req.headers['accept-encoding']||'')?file.br:file.body
  if(body===file.br)headers['Content-Encoding']='br'
  headers['Content-Length']=body.length
  res.writeHead(200,headers);res.end(req.method==='HEAD'?undefined:body)
 })

 const sockets=new WebSocketServer({server,path:'/room',maxPayload:4096,verifyClient:({req,origin})=>origin==='http://'+req.headers.host||origin==='https://'+req.headers.host})
 sockets.on('error',()=>{})
 sockets.on('connection',(c,req)=>{
  c.fresh=true;c.on('error',()=>{});c.on('pong',()=>c.fresh=true)
  const params=new URL(req.url,'http://localhost').searchParams,code=codeOf(params.get('room'))
  if(!code)return c.close(4002,'room')
  if(!rooms.has(code)){
   if(!anyCode)return c.close(4004,'missing')
   const count=Number(params.get('seats'));open(code,{count:COUNTS.includes(count)?count:5})
  }
  const timer=setTimeout(()=>c.close(),8000)
  c.once('message',raw=>{
   clearTimeout(timer)
   let hello;try{hello=JSON.parse(raw)}catch{return c.close()}
   if(hello?.type!=='join')return c.close()
   const room=rooms.get(code)
   if(room)room.join(c,hello).catch(e=>{console.error(e);c.close(1011)})
   else c.close(4004,'missing')
  })
 })
 // A phone that lost its signal does not say so. Ask everyone now and then.
 const beat=setInterval(()=>{for(const c of sockets.clients){if(!c.fresh){c.terminate();continue}c.fresh=false;c.ping()}},10e3).unref()

 const stop=server.close.bind(server)
 server.close=done=>{
  clearInterval(sweep);clearInterval(beat);store.flush()
  for(const room of rooms.values())room.dispose()
  for(const c of sockets.clients)c.terminate()
  sockets.close();stop(done);server.closeAllConnections();return server
 }
 return server
}
module.exports=createServer

if(require.main===module){
 const port=Number(process.env.PORT)||4190,lan=process.argv.includes('--lan')||process.env.HOST==='0.0.0.0'
 const server=createServer({dataDir:process.env.DATA_DIR||path.join(__dirname,'data'),trustProxy:process.env.TRUST_PROXY==='1'})
 server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Cổng '+port+' đang bận. Đặt PORT khác.':e.message);process.exit(1)})
 server.listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
  console.log('EmCoin: http://127.0.0.1:'+port)
  if(lan)for(const a of Object.values(os.networkInterfaces()).flat())if(a.family==='IPv4'&&!a.internal)console.log('Máy khác cùng Wi-Fi: http://'+a.address+':'+port)
 })
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),2000).unref()})
}
