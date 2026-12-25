const fs=require('fs')
process.chdir(__dirname)
module.exports=async function build(theme){
 const {name,css,define,plugins}=require('./themes.cjs')(theme)
 const result=await require('esbuild').build({entryPoints:['app.js'],define,bundle:true,minify:true,write:false,plugins})
 const html=require('./pack.cjs').inline(fs.readFileSync('template.html','utf8').replace('</style>',css+'</style>').replace('Đảo Trao Gửi',name),result.outputFiles[0].text,theme)
 fs.writeFileSync(theme==='study'?'GocHocTap.html':'AnhSao.html',html)
}
