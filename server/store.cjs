// Rooms on disk, one small file each. A file is written next to the old one and swapped in, so a crash never leaves half a room.
const fs=require('node:fs'),path=require('node:path')
module.exports=function createStore(dir,{delay=150,onError=console.error}={}){
 if(!dir)return {load:()=>[],save(){},remove(){},flush(){}}
 fs.mkdirSync(dir,{recursive:true})
 const waiting=new Map(),file=code=>path.join(dir,'room-'+code+'.json')
 function write(code){
  const job=waiting.get(code)
  if(!job)return
  clearTimeout(job.timer);waiting.delete(code)
  try{const f=file(code);fs.writeFileSync(f+'.tmp',JSON.stringify(job.read()));fs.renameSync(f+'.tmp',f)}catch(e){onError(e)}
 }
 return {
  load(){
   const rooms=[]
   for(const name of fs.readdirSync(dir)){
    if(!/^room-[A-Z0-9_-]{4,32}\.json$/.test(name))continue
    try{const data=JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));if(data.v===1)rooms.push(data)}catch(e){onError(e)}
   }
   return rooms
  },
  // Bursts of moves become one write.
  save(code,read){if(!waiting.has(code))waiting.set(code,{read,timer:setTimeout(()=>write(code),delay)})},
  remove(code){clearTimeout(waiting.get(code)?.timer);waiting.delete(code);fs.rmSync(file(code),{force:true})},
  flush(){for(const code of [...waiting.keys()])write(code)}
 }
}
