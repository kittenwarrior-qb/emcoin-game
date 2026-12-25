// Keeps motion smooth on slow devices: when frames drawn back to back take too long, draw fewer pixels.
const SLOW=24,SAMPLES=36,LAST=2
export function createPace(setLevel){
 let level=0,previous=0,times=[],before=Infinity,settled=false,gap=12
 return {
  // Shortest time between two drawn frames, in milliseconds.
  get gap(){return gap},
  get level(){return level},
  // A frame was left out on purpose, so the next interval says nothing about speed.
  skip(){previous=0},
  drawn(now){
   const time=now-previous,known=previous
   previous=now
   if(settled||!known||time>400)return
   times.push(time)
   if(times.length<SAMPLES)return
   const typical=times.sort((a,b)=>a-b)[SAMPLES>>1];times=[]
   if(typical<=SLOW)return
   if(typical>before*.92){
    // Fewer pixels did not help (a 30 Hz screen, or a busy processor): undo it and keep a steady 30.
    setLevel(--level);settled=true;gap=31
   }else if(level<LAST){before=typical;setLevel(++level)}
   else{settled=true;gap=31}
  }
 }
}
