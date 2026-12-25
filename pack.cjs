const fs=require('fs'),path=require('path')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const data=(f,type)=>'data:'+type+';base64,'+fs.readFileSync(f).toString('base64')
const dir='./print-assets/'
const assets=Object.fromEntries(fs.readdirSync(dir).filter(f=>/^(sit|emo|ref|care)(?:\d+_front|01_back)\.webp$/.test(f)).map(f=>[dir+f,data(dir+f,'image/webp')]))
const shots=theme=>{const at='./guide-assets/'+theme+'/';return fs.existsSync(at)?Object.fromEntries(fs.readdirSync(at).map(f=>[path.basename(f,'.webp'),data(at+f,'image/webp')])):{}}
const inline=(html,game=read('game.js'),theme='board')=>html.replace('Quicksand-Bold.woff2',data('Quicksand-Bold.woff2','font/woff2'))
.replace('avatars.webp',data('avatars.webp','image/webp'))
.replace('<script src="./rules.js"></script>',()=>'<script>'+read('./rules.js')+'</script>')
.replace('<script src="game.js"></script>',()=>'<script>window.printCards='+JSON.stringify(assets)+';window.guideShots='+JSON.stringify(shots(theme))+';</script><script>if(!window.emcoinShell){'+game.replaceAll('</script','<\\/script')+'\n}</script><!--'+read('node_modules/three/LICENSE')+'\n'+read('OFL.txt')+'-->')
const html=inline(read('template.html'))
fs.writeFileSync('EmCoin.html',html)
fs.writeFileSync('Choose.html',html.replace('<canvas>',"<script>if(!location.hash)location.hash='choose'</script><canvas>"))


exports.inline=inline
