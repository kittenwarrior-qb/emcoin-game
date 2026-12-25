// The cards drawn this turn float over the board, so anyone who closed one can open it again.

const glow={sit:'#ffc93d',ref:'#58c8ff',care:'#ff8fb4'}

export function drawnCards(s,hues){
 if(!['situation','emotion','story','connector','reflection','responses','care','deposit'].includes(s.phase))return []
 const list=[]
 const add=(type,n,color=glow[type])=>list.push({id:type+n,type,n,color})
 if(s.situation)add('sit',s.situation)
 for(const n of s.emotions)add('emo',n,`hsl(${hues[n-1]},90%,60%)`)
 if(s.reflection)add('ref',s.reflection)
 if(s.care&&s.carePicked)add('care',s.care)
 return list
}
