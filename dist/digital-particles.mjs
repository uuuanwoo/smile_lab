import {collideParticle,interpolateHead} from './physics.mjs';
const TAU=Math.PI*2;
export const DIGITAL_TIMING=Object.freeze({rise:1.12,hold:.08,burst:1.2,delay:.58,end:6.4});
export const DIGITAL_CAPACITY=960;
const PER_BURST=DIGITAL_CAPACITY/2;
const COLORS=['#e7fff7','#61ddff','#b49aff','#ff9bd4','#ffd89a'];
const RGB=['231,255,247','97,221,255','180,154,255','255,155,212','255,216,154'];
const CHARS='01<>/{}[]:=+;*abcdefXYZ';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function burstTarget(index,head=null){
 const y=head?clamp(head.cy-head.ry-166,115,205):165;
 return {x:index?244:118,y:y+(index?30:0)};
}
export function rocketAt(time,index=0,target=burstTarget(index)){
 const end=DIGITAL_TIMING.burst+index*DIGITAL_TIMING.delay,start=index*.38,duration=end-start;
 const t=clamp((time-start)/duration,0,1),e=1-Math.pow(1-t,1.6),sx=index?309:48;
 return {x:sx+(target.x-sx)*e+Math.sin(t*Math.PI)*(index?-13:13),y:535+(target.y-535)*e,t,visible:time>=start&&time<end};
}
export class DigitalBurst{
 constructor(){
  this.pool=Array.from({length:DIGITAL_CAPACITY},()=>({alive:false,x:0,y:0,vx:0,vy:0,radius:1,life:0,age:0,color:0,kind:0,seed:0,glyph:0,trailX:new Float32Array(24),trailY:new Float32Array(24),trailCount:0,trailHead:0,trailClock:0,hit:false}));
  this.start={x:0,y:0};this.end={x:0,y:0};this.targets=[burstTarget(0),burstTarget(1)];this.fired=[false,false];this.reset();
 }
 reset(){this.time=0;this.active=0;this.hits=0;this.fired.fill(false);for(const p of this.pool)p.alive=false;}
 emit(index=0,head=null){
  if(this.fired[index])return;
  const random=rng(61129+index*571),origin=this.targets[index]=burstTarget(index,head);
  // Three depths: long outer filaments, a middle spray, and a dense inner cloud.
  for(let i=0;i<PER_BURST;i++){
   const p=this.pool[index*PER_BURST+i],ray=Math.floor(i/8),lane=i%8;
   const angle=ray/(PER_BURST/8)*TAU+Math.sin(ray*7.13)*.035+(random()-.5)*(lane<2?.025:.3);
   const raySpeed=182+Math.sin(ray*13.17+1.2)*37;
   const speed=raySpeed*(lane===0?1.12:lane===1?.84:lane<4?.35+random()*.45:.13+Math.sqrt(random())*.84);
   const kind=i%53===0?3:lane===0?0:lane===1?1:i%31===0?4:2;
   const color=i%11===0?0:i%19===0?4:index?([2,2,3,2,1,3][ray%6]):([1,1,0,1,2,3][ray%6]);
   Object.assign(p,{alive:true,x:origin.x,y:origin.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-14,radius:kind===3?2.6:kind===0?1.5:.8,life:kind===0?2.8+random()*.6:1.9+random()*1.55,age:-random()*.075,color,kind,seed:random()*TAU,glyph:Math.floor(random()*CHARS.length),trailCount:1,trailHead:0,trailClock:0,hit:false});
   p.trailX[0]=p.x;p.trailY[0]=p.y;
  }
  this.fired[index]=true;this.active=this.pool.reduce((sum,p)=>sum+Number(p.alive),0);
 }
 advance(dt,head=null,previousHead=head){
  const total=clamp(dt,0,.05),steps=Math.max(1,Math.ceil(total*120)),step=total/steps;
  for(let n=0;n<steps;n++){
   this.time+=step;
   for(let i=0;i<2;i++){
    if(!this.fired[i])this.targets[i]=burstTarget(i,head);
    if(!this.fired[i]&&this.time>=DIGITAL_TIMING.burst+i*DIGITAL_TIMING.delay-1e-8)this.emit(i,head);
   }
   const continuous=head&&previousHead&&Math.hypot(head.cx-previousHead.cx,head.cy-previousHead.cy)<80;
   const from=continuous?interpolateHead(previousHead,head,n/steps):head,to=continuous?interpolateHead(previousHead,head,(n+1)/steps):head;
   for(const p of this.pool){
    if(!p.alive)continue;p.age+=step;if(p.age<0)continue;
    if(p.age>=p.life||p.y>700){p.alive=false;continue;}
    this.start.x=p.x;this.start.y=p.y;
    const drag=Math.exp(-(.7+(p.age<.28?.75:0))*step);p.vx*=drag;p.vy=p.vy*drag+72*step;
    this.end.x=p.x+p.vx*step;this.end.y=p.y+p.vy*step;p.x=this.end.x;p.y=this.end.y;
    if(head&&p.x>head.cx-head.rx-35&&p.x<head.cx+head.rx+35&&p.y>head.cy-head.ry-35&&p.y<head.cy+head.ry+35){
     const hit=collideParticle(p,this.start,this.end,from,to,step,.64,Boolean(continuous));
     if(hit){p.hit=true;p.trailCount=1;p.trailHead=0;p.trailX[0]=p.x;p.trailY[0]=p.y;if(hit.impact)this.hits++;}
    }
    p.trailClock+=step;
    if(p.trailClock>=1/40){p.trailClock=0;p.trailHead=(p.trailHead+1)%24;p.trailCount=Math.min(24,p.trailCount+1);p.trailX[p.trailHead]=p.x;p.trailY[p.trailHead]=p.y;}
   }
  }
  this.active=this.pool.reduce((sum,p)=>sum+Number(p.alive),0);
 }
}
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function glowSprite(rgb){
 const c=makeCanvas(64,64),g=c.getContext('2d'),fill=g.createRadialGradient(32,32,0,32,32,32);
 fill.addColorStop(0,'rgba(250,255,255,.98)');fill.addColorStop(.06,`rgba(${rgb},.8)`);fill.addColorStop(.2,`rgba(${rgb},.18)`);fill.addColorStop(.5,`rgba(${rgb},.035)`);fill.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=fill;g.fillRect(0,0,64,64);return c;
}
let atlas;
function getAtlas(){
 if(atlas)return atlas;
 const glyphs=RGB.map(rgb=>{
  const c=makeCanvas(CHARS.length*24,36),g=c.getContext('2d');g.fillStyle=`rgb(${rgb})`;g.font='500 24px ui-monospace,Menlo,monospace';g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<CHARS.length;i++)g.fillText(CHARS[i],i*24+12,18);return c;
 });
 atlas={glyphs,glows:RGB.map(glowSprite),rain:[]};
 const random=rng(539);for(let i=0;i<36;i++)atlas.rain.push({x:6+i*10,phase:random()*900,speed:65+random()*95,tail:8+Math.floor(random()*9),size:i%6===0?11:8.5,alpha:i%6===0?1:.48+random()*.3,seed:Math.floor(random()*1000)});
 return atlas;
}
function glyph(ctx,a,index,color,x,y,size){ctx.drawImage(a.glyphs[color%COLORS.length],(index%CHARS.length)*24,0,24,36,x-size*.5,y-size*.75,size,size*1.5);}
export function characterOverlapsHead(x,y,size,head){
 if(!head)return false;const c=Math.cos(head.angle||0),s=Math.sin(head.angle||0),dx=x-head.cx,dy=y-head.cy;
 return ((dx*c+dy*s)/(head.rx+size*.7))**2+((-dx*s+dy*c)/(head.ry+size))**2<1;
}
export class DigitalArt{
 constructor(){this.atlas=getAtlas();this.ready=Promise.resolve();this.detail=1;}
 rain(ctx,time,head=null,level=1){
  const a=this.atlas;ctx.save();
  for(const column of a.rain){
   const y=(time*column.speed+column.phase)%940-160;
   for(let j=0;j<column.tail;j++){
    if(!this.detail&&j%2&&j>3)continue;
    const yy=y-j*column.size*1.55;if(yy<-20||yy>665||characterOverlapsHead(column.x,yy,column.size,head))continue;
    const index=(column.seed+j*17+Math.floor(time*(j<2?8:2)))%CHARS.length;
    ctx.globalAlpha=level*column.alpha*Math.pow(1-j/column.tail,1.5);glyph(ctx,a,index,j===0?1:0,column.x,yy,column.size);
    if(j===0){ctx.globalAlpha=level*.25;ctx.globalCompositeOperation='lighter';ctx.drawImage(a.glows[0],column.x-9,yy-9,18,18);ctx.globalCompositeOperation='source-over';}
   }
  }
  ctx.restore();
 }
 fire(ctx,system){
  const time=system.time,a=this.atlas;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='round';
  // Launch trails consist of sampled positions on the same rising trajectory.
  for(let index=0;index<2;index++){
   const target=system.targets[index],rocket=rocketAt(time,index,target);if(!rocket.visible)continue;
   const color=index?2:1;
   for(let i=12;i>0;i--){
    const before=rocketAt(time-i*.018,index,target),after=rocketAt(time-(i-1)*.018,index,target);if(!before.visible)continue;
    const t=1-i/13;ctx.globalAlpha=t*.65;ctx.strokeStyle=COLORS[color];ctx.lineWidth=.4+1.2*t;ctx.beginPath();ctx.moveTo(before.x,before.y);ctx.lineTo(after.x,after.y);ctx.stroke();
   }
   ctx.globalAlpha=.9;ctx.drawImage(a.glows[color],rocket.x-15,rocket.y-15,30,30);ctx.fillStyle='#f1ffff';ctx.globalAlpha=1;ctx.beginPath();ctx.ellipse(rocket.x,rocket.y,1.1,2.2,.05,0,TAU);ctx.fill();
  }
  // A brief light pulse at each real burst center, with no solid decorative ring.
  for(let index=0;index<2;index++){
   const age=time-DIGITAL_TIMING.burst-index*DIGITAL_TIMING.delay;if(age<0||age>.7)continue;
   const p=system.targets[index],fade=Math.pow(1-age/.7,2),radius=24+age*75;
   ctx.globalAlpha=fade*.85;ctx.drawImage(a.glows[index?2:1],p.x-radius,p.y-radius,radius*2,radius*2);
  }
  let glows=0;
  for(const p of system.pool){
   if(!p.alive||p.age<0)continue;
   const fade=clamp(p.age/.035,0,1)*Math.pow(clamp((p.life-p.age)/.85,0,1),1.3);
   const pulse=.48+.52*Math.pow(.5+.5*Math.sin(time*15+p.seed*17),3);
   const length=Math.min(p.trailCount,this.detail?24:12),old=(p.trailHead-length+1+24)%24;
   if(p.kind<2&&length>1){
    const stride=this.detail?4:5;
    for(let j=0;j<length-1;j+=stride){
     const end=Math.min(length-1,j+stride),weight=(j+end)/(2*length),from=(old+j)%24;
     ctx.globalAlpha=fade*(.08+.65*weight)*(p.kind===0?1:.55);ctx.strokeStyle=COLORS[p.color];ctx.lineWidth=(.3+(p.kind===0?1.5:.6)*weight);
     ctx.beginPath();ctx.moveTo(p.trailX[from],p.trailY[from]);for(let k=j+1;k<=end;k++){const at=(old+k)%24;ctx.lineTo(p.trailX[at],p.trailY[at]);}ctx.stroke();
    }
   }
   ctx.globalAlpha=fade*(p.kind<2?.75+.25*pulse:pulse);
   if(p.kind===3)glyph(ctx,a,p.glyph,p.color,p.x,p.y,5.5+p.seed*.35);
   else if(p.kind===4){
    ctx.strokeStyle=COLORS[p.color];ctx.lineWidth=.5;const r=2.5+pulse*3;ctx.beginPath();ctx.moveTo(p.x-r,p.y);ctx.lineTo(p.x+r,p.y);ctx.moveTo(p.x,p.y-r);ctx.lineTo(p.x,p.y+r);ctx.stroke();
   }
   else{
    ctx.fillStyle=p.kind===0?'#f1ffff':COLORS[p.color];const r=p.kind===0?1.3:p.kind===1?.85:.55+p.seed*.1;ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.fill();
    if(p.kind===0&&pulse>.93){ctx.strokeStyle=COLORS[p.color];ctx.lineWidth=.4;const r=3+pulse*2;ctx.beginPath();ctx.moveTo(p.x-r,p.y);ctx.lineTo(p.x+r,p.y);ctx.moveTo(p.x,p.y-r);ctx.lineTo(p.x,p.y+r);ctx.stroke();}
   }
   const glowEligible=p.kind===0||p.kind===1&&p.seed>5.6||p.kind===4&&pulse>.8;
   if(glowEligible&&(this.detail||p.seed>3.8)&&glows++<(this.detail?152:56)){const r=p.kind===0?11:7;ctx.globalAlpha=fade*.75;ctx.drawImage(a.glows[p.color],p.x-r,p.y-r,r*2,r*2);}
  }
  ctx.restore();
 }
}
