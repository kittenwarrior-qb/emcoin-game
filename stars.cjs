const fs=require('fs'),path=require('path')
process.chdir(__dirname)
// Swap only the 3D scene's paint at build time. Printed card images stay original.
const palette={
 'ffe7aa':'ffc5ce','fff0c6':'ffdfc8','ffd58f':'ffb6c8','efbc87':'ed91b8',
 '9af4df':'ffdbef','83e8d4':'fad5f5','a2f2dc':'edc3fd','91eed8':'ecc3fa',
 '51d9d6':'b7acff','209fd2':'729cef','1979bd':'6258bd','167bbf':'5854b7','83e8ed':'d1eaff',
 '328998':'7355a4','ffd481':'ffdfbd','d48845':'df7fa5','ffda92':'ffb2c8','f0b76e':'ffb8cd',
 'fff4d6':'fff4f3','efba6e':'ffe4ce','42b2b6':'a07ad0','b89362':'bb92bc',
 '68d7ed':'75c7ff','aba0fa':'bb9af5','ff95aa':'ff8bb3','ffc15b':'ffbd80','b9e872':'82dbce',
 '8296eb':'889afa','ff8279':'ff7c99','ff9660':'ff98a0','69d9d1':'c498eb','117c99':'624993',
 'ff795e':'ff568c','aed7da':'c0b3ed','326699':'794893','3787a7':'99568e','102244':'461c61',
 'f6d592':'ffdede','edb970':'ffb9cd','d69251':'f19abb','ffdc99':'ffdee8',
 'ff6750':'ff739b','edeba0':'f4d5dd','d9e98b':'e4d4ee','a5df70':'b4cbe8','66c776':'8db6de','48b785':'899ace','32a687':'837dbf'
}
async function build(theme){
 const study=theme==='study'
 const name=study?'Góc Học Tập':'Góc Nhỏ Ánh Sao',file=study?'GocHocTap.html':'AnhSao.html'
 if(study)Object.assign(palette,{'328998':'427d91','d48845':'b57249','ffda92':'ffbc79','f0b76e':'ffd198','42b2b6':'46a8b5','b89362':'ce9974','69d9d1':'77c3d8','117c99':'314f72'})
 const result=await require('esbuild').build({entryPoints:['app.js'],define:{STUDY:String(study)},bundle:true,minify:true,write:false,plugins:[{
 name:'theme',setup(build){
  build.onLoad({filter:/(world|shore|textures|app)\.js$/},args=>{
   if(args.path.endsWith('app.js'))return {contents:fs.readFileSync(args.path,'utf8').replaceAll('ĐẢO TRAO GỬI',name.toUpperCase()).replaceAll('Đảo Trao Gửi',name)}
   let contents=fs.readFileSync(args.path,'utf8').replace(/#([0-9a-f]{6})/gi,(v,c)=>palette[c]?'#'+palette[c]:v)
   if(args.path.endsWith('textures.js'))contents=contents.replace("0,0,28,154),['#48c0da','#85dfd7','#cfedbf']","0,120,250,18),['#ff9ab3','#fa9eca','#c89df6','#9caaf9','#72dafa']")
   if(study&&args.path.endsWith('textures.js'))contents=contents.replace("0,120,250,18),['#ff9ab3','#fa9eca','#c89df6','#9caaf9','#72dafa']","20,10,190,165),['#63c5d5','#85dcd4','#ade5c6']")
   if(args.path.endsWith('shore.js'))contents=fs.readFileSync('starlight.js','utf8')
   return {contents,loader:'js'}
  })
 }
 }]})
 const css=`
 .brand,.brand small{color:white;text-shadow:0 2px 3px #62418b,0 0 10px #81538f}
 .health,.player,.wallet,.roster,.round{color:#57417e;background:#fff9fcf5;box-shadow:0 .13rem #bc90c6,0 .25rem .52rem #7d44852b}
 #openChat{background:#78539e}
 .cta{background:linear-gradient(#ff92b8,#ed548c);color:white;border:.16rem solid #fff3e7;box-shadow:0 .26rem #b8447e,0 .5rem .75rem #8b396444,inset 0 .15rem #ffb2cb;text-shadow:0 .09rem #b64677}
 `
 const extra=study?'.cta{background:linear-gradient(#ffad63,#fb7657);box-shadow:0 .24rem #ca5e40,0 .48rem .72rem #75375244}.brand,.brand small{text-shadow:0 2px 4px #684335,0 0 .45rem #553726}.health,.player,.wallet,.roster,.round{color:#285472;box-shadow:0 .13rem #87b4bf,0 .25rem .52rem #583b2930}#openChat{background:#397995}':''
 const html=require('./pack.cjs').inline(fs.readFileSync('template.html','utf8').replace('</style>',css+extra+'</style>').replace('Đảo Trao Gửi',name),result.outputFiles[0].text,study?'study':'stars')
 fs.writeFileSync(file,html)
}
module.exports=build
