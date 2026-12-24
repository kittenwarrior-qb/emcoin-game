const fs=require('fs')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const data=(f,type)=>'data:'+type+';base64,'+fs.readFileSync(f).toString('base64')
const dir='./print-assets/'
const assets=Object.fromEntries(fs.readdirSync(dir).filter(f=>/^(sit|emo|ref|care)(?:\d+_front|01_back)\.webp$/.test(f)).map(f=>[dir+f,data(dir+f,'image/webp')]))
const inline=(html,game=read('game.js'))=>html.replace('Quicksand-Bold.woff2',data('Quicksand-Bold.woff2','font/woff2'))
.replace('avatars.webp',data('avatars.webp','image/webp'))
.replace('<script src="./rules.js"></script>',()=>'<script>'+read('./rules.js')+'</script>')
.replace('<script src="game.js"></script>',()=>'<script>window.printCards='+JSON.stringify(assets)+';</script><script>'+game.replaceAll('</script','<\\/script')+'</script><!--'+read('node_modules/three/LICENSE')+'\n'+read('OFL.txt')+'-->')
const html=inline(read('template.html'))
fs.writeFileSync('EmCoin.html',html)
fs.writeFileSync('Choose.html',html.replace('<canvas>',"<script>if(!location.hash)location.hash='choose'</script><canvas>"))


exports.inline=inline
