// Short, deterministic firecracker glints. Fixed sprite and loop budgets; uses
// only the most recent history samples, with no trail paths or new simulation.
let sprite;
function glint(){
 if(sprite)return sprite;
 const c=document.createElement('canvas');c.width=c.height=32;
 const g=c.getContext('2d'),gradient=g.createRadialGradient(16,16,0,16,16,16);
 gradient.addColorStop(0,'#fff8d9bb');gradient.addColorStop(.22,'#ffb84c55');gradient.addColorStop(1,'#ffae3300');
 g.fillStyle=gradient;g.fillRect(0,0,32,32);g.fillStyle='#fff5c8';
 g.beginPath();g.moveTo(16,4);g.quadraticCurveTo(17,14,28,16);g.quadraticCurveTo(17,18,16,28);g.quadraticCurveTo(15,18,4,16);g.quadraticCurveTo(15,14,16,4);g.fill();
 return sprite=c;
}
export function drawFortuneTrail(ctx,r,scale,detail=1,bagSize=1){
 const age=r.age-r.delay;
 if(age<.02)return;
 const tail=(r.trailHead-Math.min(3,r.trailCount-1)+18)%18;
 const dx=r.trailX[tail]-r.x,dy=r.trailY[tail]-r.y;
 const direction=Math.hypot(dx,dy)>scale?Math.atan2(dy,dx):Math.PI/2;
 const apex=r.phase==='apex'?Math.max(0,Math.min(1,(age-(r.gather||.18)-r.duration)/(r.hold||.14))):0;
 const fade=1-apex*.9,count=detail?8:5;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 for(let i=0;i<count;i++){
  const seed=(i*1.618+(r.variant||0)*.37)%1;
  const t=((age+i*.047)%.2)/.2;
  const pulse=Math.sin(t*Math.PI),angle=direction+(seed-.5)*3.5;
  // A short halo around the bag and just behind it, never a long wake.
  const radius=(10*bagSize+17*t)*scale;
  const px=r.x+Math.cos(angle)*radius,py=r.y+Math.sin(angle)*radius;
  ctx.globalAlpha=pulse*fade*(i%3===0?.9:.7);
  if(i%3===0){const size=(8+3*pulse)*scale;ctx.drawImage(glint(),px-size/2,py-size/2,size,size);}
  else{
   const length=(1.5+3*(1-t))*scale;
   ctx.strokeStyle=i%2?'#ffe3a0':'#ffb84f';ctx.lineWidth=(i%2?1.25:1.7)*scale;
   ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(angle)*length,py+Math.sin(angle)*length);ctx.stroke();
  }
 }
 ctx.restore();
}
