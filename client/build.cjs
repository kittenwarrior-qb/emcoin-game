// Builds client/dist. The table itself — 3D, effects, sound, rules, every panel — is bundled straight from the prototype's own
// modules in the folder above, so the two can never drift apart. Only the home page and the connection are written here.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),{createHash}=require('node:crypto')
const esbuild=require('esbuild'),themes=require('../themes.cjs')
const root=path.join(__dirname,'..'),out=path.join(__dirname,'dist')
const read=f=>fs.readFileSync(path.join(root,f)),text=f=>read(f).toString('utf8')
const TABLES={study:'GocHocTap',stars:'AnhSao',board:'EmCoin'}

module.exports=async function build(){
 fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(path.join(out,'assets'),{recursive:true})
 // Names carry a hash of the content, so browsers can keep them for good.
 const asset=(name,body)=>{
  const ext=path.extname(name),file=path.basename(name,ext)+'-'+createHash('sha1').update(body).digest('hex').slice(0,10)+ext
  fs.writeFileSync(path.join(out,'assets',file),body);return '/assets/'+file
 }
 const once=(html,from,to)=>{if(html.split(from).length!==2)throw Error('template.html: không thấy đúng một chỗ '+from.slice(0,60));return html.replace(from,()=>to)}
 const bundle=async options=>(await esbuild.build({bundle:true,minify:true,write:false,target:'es2022',...options})).outputFiles[0].text
 const own=name=>fs.readFileSync(path.join(__dirname,name),'utf8')

 const font=asset('Quicksand-Bold.woff2',read('Quicksand-Bold.woff2')),faces=asset('avatars.webp',read('avatars.webp'))
 const icon=asset('icon.svg',own('icon.svg'))
 const cards=Object.fromEntries(fs.readdirSync(path.join(root,'print-assets')).filter(f=>f.endsWith('.webp')).map(f=>['./print-assets/'+f,asset(f,read('print-assets/'+f))]))
 const head='<link rel="icon" href="'+icon+'"><link rel="preload" href="'+font+'" as="font" type="font/woff2" crossorigin>'
 // The outer page on a phone only holds the frame; the game runs inside it.
 const unlessShell=code=>'if(!window.emcoinShell){'+code+'\n}'
 const rules=asset('rules.js',(await esbuild.transform(text('rules.js'),{minify:true})).code)
 const link=asset('link.js',unlessShell(await bundle({entryPoints:[path.join(__dirname,'link.js')],loader:{'.css':'text'}})))

 await Promise.all(Object.entries(TABLES).map(async([theme,file])=>{
  const {name,css,define,plugins}=themes(theme)
  const game=asset(theme+'.js',unlessShell(await bundle({entryPoints:[path.join(root,'app.js')],define,plugins})))
  const dir=path.join(root,'guide-assets',theme)
  const shots=Object.fromEntries(fs.readdirSync(dir).map(f=>[path.basename(f,'.webp'),asset(theme+'-'+f,fs.readFileSync(path.join(dir,f)))]))
  let html=text('template.html')
  html=once(html,'Quicksand-Bold.woff2',font)
  html=once(html,'avatars.webp',faces)
  html=once(html,'</style>',css+'</style>'+head)
  html=once(html,'<title>EmCoin · Đảo Trao Gửi</title>','<title>EmCoin · '+name+'</title>')
  html=once(html,'<script src="./rules.js"></script>','<script src="'+rules+'"></script>')
  html=once(html,'<script src="game.js"></script>','<script>window.printCards='+JSON.stringify(cards)+';window.guideShots='+JSON.stringify(shots)+'</script><script src="'+link+'"></script><script src="'+game+'"></script>')
  fs.writeFileSync(path.join(out,file+'.html'),html)
 }))

 let home=own('home.html')
 home=once(home,'<!--head-->',head)
 home=once(home,'/*font*/','@font-face{font-family:Q;src:url('+font+');font-display:swap}')
 home=once(home,'home.css',asset('home.css',(await esbuild.transform(own('home.css'),{loader:'css',minify:true})).code))
 home=once(home,'home.js',asset('home.js',await bundle({entryPoints:[path.join(__dirname,'home.js')]})))
 for(const theme of Object.keys(TABLES))home=once(home,theme+'-preview.webp',asset(theme+'-preview.webp',read(theme+'-preview.webp')))
 fs.writeFileSync(path.join(out,'index.html'),home)
 fs.writeFileSync(path.join(out,'licenses.txt'),['node_modules/three/LICENSE','OFL.txt','node_modules/qrcode-generator/LICENSE'].filter(f=>fs.existsSync(path.join(root,f))).map(f=>f+'\n\n'+text(f)).join('\n\n----\n\n'))

 await Promise.all(fs.readdirSync(out,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()&&/\.(js|css|html|svg|txt)$/.test(e.name)).map(e=>{
  const f=path.join(e.parentPath,e.name)
  return new Promise((ok,no)=>zlib.brotliCompress(fs.readFileSync(f),{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:10}},(err,body)=>err?no(err):(fs.writeFileSync(f+'.br',body),ok())))
 }))
}
if(require.main===module)module.exports().then(()=>console.log('client/dist đã sẵn sàng'),e=>{console.error(e);process.exitCode=1})
