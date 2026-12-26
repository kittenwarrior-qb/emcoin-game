// What this browser remembers. Storage can be switched off, so every call may quietly do nothing.
const get=(box,key)=>{try{return box()?.getItem(key)}catch{return null}}
const set=(box,key,value)=>{try{value===null?box().removeItem(key):box().setItem(key,value)}catch{}}
const kept=()=>localStorage,tab=()=>sessionStorage
export const TABLES={GocHocTap:'Góc Học Tập',AnhSao:'Góc Nhỏ Ánh Sao',EmCoin:'Đảo Trao Gửi'}
export const cleanCode=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,32)
export const me={get name(){return get(kept,'emcoin:name')||''},set name(v){set(kept,'emcoin:name',v)}}
export const table={get last(){const t=get(kept,'emcoin:table');return Object.hasOwn(TABLES,t)?t:'GocHocTap'},set last(v){set(kept,'emcoin:table',v)}}
// The tab's own key says "this is me". The browser's copy only helps after the tab was closed.
export const seat={
 read(code){
  const own=get(tab,'emcoin:seat:'+code)
  if(own)return {token:own,weak:false}
  const old=get(kept,'emcoin:seat:'+code)
  return old?{token:old,weak:true}:{}
 },
 write(code,token){set(tab,'emcoin:seat:'+code,token);set(kept,'emcoin:seat:'+code,token)},
 // After leaving, the browser's copy stays, so typing the code again gives the same seat back if it is still free.
 close(code){set(tab,'emcoin:seat:'+code,null)}
}
export const recent={
 get(){try{const r=JSON.parse(get(kept,'emcoin:room'));return r&&cleanCode(r.code)===r.code&&Object.hasOwn(TABLES,r.table)?r:null}catch{return null}},
 set(value){set(kept,'emcoin:room',value&&JSON.stringify(value))}
}
export const roomUrl=(code,name)=>'/'+name+'.html?room='+encodeURIComponent(code)
export const inviteUrl=(code,name)=>location.origin+'/?room='+encodeURIComponent(code)+'&ban='+name
