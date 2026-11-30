import {styleFor} from './visual-styles.mjs';
import {normalizePop,popProfile,popAngle,popBurstTargets} from './pop-config.mjs';
const TAU=Math.PI*2;
const midRandom=()=>.5;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const lerp=(a,b,t)=>a+(b-a)*t;
export const PHYSICS_DEFAULTS=Object.freeze({restitution:0.68,amount:120});
export function normalizePhysics(input={}){
  return {restitution:Number.isFinite(Number(input.restitution))?clamp(Number(input.restitution),.3,.95):PHYSICS_DEFAULTS.restitution,amount:Number.isFinite(Number(input.amount))?Math.round(clamp(Number(input.amount),60,180)):PHYSICS_DEFAULTS.amount};
}
export function mapVideoPoint(point,{width,height,videoWidth,videoHeight,mirror=true}){
  const vw=videoWidth||width,vh=videoHeight||height,scale=Math.max(width/vw,height/vh);
  const x=point.x*vw*scale-(vw*scale-width)/2;
  return {x:mirror?width-x:x,y:point.y*vh*scale-(vh*scale-height)/2};
}
export function headFromLandmarks(points,viewport){
  if(!points?.[454])return null;
  const top=mapVideoPoint(points[10],viewport),chin=mapVideoPoint(points[152],viewport);
  const left=mapVideoPoint(points[234],viewport),right=mapVideoPoint(points[454],viewport);
  const dx=chin.x-top.x,dy=chin.y-top.y,length=Math.hypot(dx,dy);
  const width=Math.hypot(left.x-right.x,left.y-right.y);
  if(![top.x,top.y,chin.x,chin.y,width,length].every(Number.isFinite)||length<viewport.height*.055||width<viewport.width*.055)return null;
  return {cx:top.x+dx*.44,cy:top.y+dy*.44,rx:width*.57,ry:length*.64,angle:Math.atan2(dy,dx)-Math.PI/2};
}
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function interpolateHead(a,b,t){
  return {cx:lerp(a.cx,b.cx,t),cy:lerp(a.cy,b.cy,t),rx:lerp(a.rx,b.rx,t),ry:lerp(a.ry,b.ry,t),angle:a.angle+angleDelta(a.angle,b.angle)*t};
}
export class HeadTracker{
  constructor(){this.reset();}
  reset(){this.pose=null;this.target=null;this.observedAt=-Infinity;this.newObservation=true;}
  observe(head,now){
    if(!head){this.reset();return;}
    const old=this.target;
    const jump=old&&(Math.hypot(head.cx-old.cx,head.cy-old.cy)>Math.max(old.rx,old.ry)*1.3||head.rx/old.rx>1.8||head.rx/old.rx<.55);
    if(!this.pose||jump||now-this.observedAt>300){this.pose={...head};this.newObservation=true;}
    this.target={...head};this.observedAt=now;
  }
  advance(now,dt){
    if(!this.pose||!this.target||now-this.observedAt>300){this.reset();return {from:null,to:null,continuous:false};}
    const from={...this.pose};const amount=1-Math.exp(-dt/.035);
    this.pose=interpolateHead(this.pose,this.target,amount);
    const continuous=!this.newObservation;this.newObservation=false;
    return {from,to:{...this.pose},continuous};
  }
}
function local(point,head,radius=0){
  const c=Math.cos(head.angle),s=Math.sin(head.angle),dx=point.x-head.cx,dy=point.y-head.cy;
  return {x:(c*dx+s*dy)/(head.rx+radius),y:(-s*dx+c*dy)/(head.ry+radius)};
}
function surface(q,head,radius){
  const c=Math.cos(head.angle),s=Math.sin(head.angle),rx=head.rx+radius,ry=head.ry+radius;
  const lx=q.x*rx,ly=q.y*ry;
  let nx=c*q.x/rx-s*q.y/ry,ny=s*q.x/rx+c*q.y/ry;
  const length=Math.hypot(nx,ny)||1;nx/=length;ny/=length;
  return {x:head.cx+c*lx-s*ly,y:head.cy+s*lx+c*ly,nx,ny};
}
export function containsParticle(point,head,radius=0){const q=local(point,head,radius);return q.x*q.x+q.y*q.y<1-1e-6;}

// Sweep in the moving ellipse's local coordinates. At 120 Hz, rotation and
// scale changes are interpolated over each step; translation is swept exactly.
export function collideParticle(p,start,end,headStart,headEnd,dt,restitution=.68,continuous=true){
  if(!headStart||!headEnd)return null;
  const a=local(start,headStart,p.radius),b=local(end,headEnd,p.radius);
  const a2=a.x*a.x+a.y*a.y,b2=b.x*b.x+b.y*b.y;
  let t=null,overlap=false;
  if(a2<1-1e-6){if(b2>=1)return null;t=1;overlap=true;}
  else{
    const dx=b.x-a.x,dy=b.y-a.y,A=dx*dx+dy*dy,B=2*(a.x*dx+a.y*dy),C=a2-1;
    const discriminant=B*B-4*A*C;
    if(A>1e-12&&discriminant>=0){const root=(-B-Math.sqrt(discriminant))/(2*A);if(root>=0&&root<=1)t=root;}
    if(t===null&&b2<1){t=1;overlap=true;}
  }
  if(t===null)return null;
  const head=interpolateHead(headStart,headEnd,t);
  let q={x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)};
  let qLength=Math.hypot(q.x,q.y);
  if(qLength<1e-8){q={x:0,y:-1};qLength=1;}
  q.x/=qLength;q.y/=qLength;
  const hit=surface(q,head,p.radius);
  let vx=0,vy=0;
  if(continuous&&dt>0){
    const omega=clamp(angleDelta(headStart.angle,headEnd.angle)/dt,-6,6);
    const localScaleX=q.x*(headEnd.rx-headStart.rx)/dt,localScaleY=q.y*(headEnd.ry-headStart.ry)/dt;
    const c=Math.cos(head.angle),s=Math.sin(head.angle);
    vx=(headEnd.cx-headStart.cx)/dt-omega*(hit.y-head.cy)+c*localScaleX-s*localScaleY;
    vy=(headEnd.cy-headStart.cy)/dt+omega*(hit.x-head.cx)+s*localScaleX+c*localScaleY;
    const speed=Math.hypot(vx,vy),max=Math.max(500,head.rx*7);
    if(speed>max){vx*=max/speed;vy*=max/speed;}
  }
  const rvx=p.vx-vx,rvy=p.vy-vy,approach=rvx*hit.nx+rvy*hit.ny;
  if(approach<0){
    const tangentX=rvx-approach*hit.nx,tangentY=rvy-approach*hit.ny;
    p.vx=vx+tangentX*.91-approach*restitution*hit.nx;
    p.vy=vy+tangentY*.91-approach*restitution*hit.ny;
    const speed=Math.hypot(p.vx,p.vy),limit=Math.max(950,head.rx*12);
    if(speed>limit){p.vx*=limit/speed;p.vy*=limit/speed;}
  }
  p.x=hit.x+hit.nx*.8+p.vx*dt*(1-t);p.y=hit.y+hit.ny*.8+p.vy*dt*(1-t);
  // Prevent residual overlap after a fast change in pose/scale.
  if(containsParticle(p,headEnd,p.radius)){
    const qEnd=local(p,headEnd,p.radius),length=Math.hypot(qEnd.x,qEnd.y)||1;
    const edge=surface({x:qEnd.x/length,y:qEnd.y/length},headEnd,p.radius);
    p.x=edge.x+edge.nx*.8;p.y=edge.y+edge.ny*.8;
  }
  return {x:hit.x-hit.nx*p.radius,y:hit.y-hit.ny*p.radius,nx:hit.nx,ny:hit.ny,impact:continuous&&!overlap&&approach<-6};
}

export class SparkSystem{
  constructor(capacity=360){
    this.popConfig=normalizePop();
    this.random=Math.random;
    this.style=styleFor('candy');
    this.pool=Array.from({length:capacity},()=>({alive:false,x:0,y:0,px:0,py:0,vx:0,vy:0,life:0,age:0,radius:1,lastHit:-Infinity,color:0,seed:0,tier:0,trailX:new Float32Array(18),trailY:new Float32Array(18),trailHead:0,trailCount:0,lastTrail:0}));
    this.flashes=Array.from({length:32},()=>({life:0,x:0,y:0,nx:0,ny:0}));
    this.blooms=Array.from({length:8},()=>({x:0,y:0,age:1,life:.48,scale:1}));this.bloomCursor=0;
    this.rockets=Array.from({length:4},()=>({alive:false,age:0,duration:.62,delay:0,x:0,y:0,sx:0,sy:0,tx:0,ty:0,amount:60,width:360,height:640,trailX:new Float32Array(18),trailY:new Float32Array(18),trailHead:0,trailCount:0}));
    this.droppedLaunches=0;
    this.scratchStart={x:0,y:0};this.scratchEnd={x:0,y:0};
    this.cursor=0;this.flashCursor=0;this.hits=0;this.time=0;this.active=0;this.bursts=0;
  }
  clear(){for(const p of this.pool)p.alive=false;for(const r of this.rockets)r.alive=false;for(const f of this.flashes)f.life=0;for(const b of this.blooms)b.age=b.life;this.active=0;this.hits=0;this.bursts=0;this.time=0;}
  setStyle(id){this.style=id==='pop'?popProfile(this.popConfig):styleFor(id);this.clear();}
  setPopConfig(config){this.popConfig=normalizePop(config);if(this.style.id==='pop')this.style=popProfile(this.popConfig);}
  launch(width,height,head,amount=120){
    const top=head?head.cy-Math.hypot(head.rx*Math.sin(head.angle),head.ry*Math.cos(head.angle)):height*.34;
    const targetY=clamp(top-height*.1,height*.17,height*.44);
    let admitted=0;
    const profile=this.style;
    const targets=profile.id==='pop'?popBurstTargets(this.popConfig,width,height,head):null;
    for(let side=0;side<profile.count;side++){
      const r=this.rockets.find(r=>!r.alive);if(!r){this.droppedLaunches++;continue;}
      const pop=profile.id==='pop',right=side%2===1,x=pop?targets[side].x:width*(side===2?.45:right?.76:.24);
      const budget=pop?Math.min(amount,this.popConfig.look==='petal'?112:72):amount,sx=width*(pop?(right?.88:.12):(right?.94:.06));
      Object.assign(r,{alive:true,variant:side,age:0,delay:side*profile.delay,gather:pop?.18:0,hold:pop?.14:0,phase:'gather',duration:profile.duration+side*.055,sx,sy:height*.79,tx:x,ty:pop?targets[side].y:targetY+side*height*.045,x:sx,y:height*.79,amount:Math.floor(budget/profile.count)+(side<budget%profile.count?1:0),width,height,trailHead:0,trailCount:1,lastTrail:0});
      r.trailX[0]=r.x;r.trailY[0]=r.y;admitted++;
    }
    return admitted;
  }
  burst(width,height,head,amount=120,random=Math.random,origin=null){
    const scale=width/360;
    const headTop=head?head.cy-Math.hypot(head.rx*Math.sin(head.angle),head.ry*Math.cos(head.angle)):height*.34;
    const y=clamp(headTop-height*.085,height*.12,height*.55);
    const centers=origin?[origin.x]:head?[clamp(head.cx-head.rx*.8,width*.15,width*.85),clamp(head.cx+head.rx*.8,width*.15,width*.85)]:[width*.31,width*.73];
    const pop=this.style.id==='pop',petal=pop&&this.popConfig.look==='petal';
    const perSide=Math.round(amount/centers.length);let emitted=0;
    for(let side=0;side<centers.length;side++){
      const cx=centers[side],cy=origin?origin.y:y+(side?height*.045:0),delay=side?.16:0;
      const bloom=this.blooms[this.bloomCursor];this.bloomCursor=(this.bloomCursor+1)%this.blooms.length;
      Object.assign(bloom,{x:cx,y:cy,age:-delay,life:petal?1.4:pop?.8:.48,scale,variant:origin?.variant??side});
      for(let i=0;i<perSide;i++){
      const p=this.pool[this.cursor];this.cursor=(this.cursor+1)%this.pool.length;
      const outer=petal?Math.round(perSide*.62):0,inner=petal?Math.round(perSide*.25):0;
      const tier=petal?(i>=outer+inner?2:i>=outer?1:0):i%6===0?2:i%6===1?1:0;
      const profile=this.style;
      const ringIndex=petal?(tier===0?i:tier===1?i-outer:i-outer-inner):i,ringCount=petal?(tier===0?outer:tier===1?inner:perSide-outer-inner):perSide;
      const angle=pop?popAngle(ringIndex,ringCount,this.popConfig,petal?midRandom:random)+(petal&&tier===1?Math.PI/outer:0):i/perSide*TAU+(random()-.5)*.035;
      const speed=(profile.speed+random()*(petal?7:50))*scale*(tier===1?.52:tier===2?.72:1)*(profile.id==='candy'&&i%3===0?.7:1)*(side?.88:1);
      Object.assign(p,{alive:true,x:cx,y:cy,px:cx,py:cy,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-18*scale,age:-delay-random()*.025,life:tier===1?1.4+random()*.5:3+random()*1.15,radius:(tier===2?1.3:2.1+random()*1.4)*scale*profile.size,lastHit:-Infinity,color:i%5,seed:random()*TAU,tier,trailHead:0,trailCount:1,lastTrail:this.time});
      if(profile.id==='pop')p.radius*=tier===2?1-this.popConfig.contrast*.45:tier===1?1-this.popConfig.contrast*.18:1+this.popConfig.contrast*.22;
      p.hit=false;p.originX=cx;p.originY=cy;p.emissionAngle=angle;p.variant=origin?.variant??side;
      if(pop){p.color=(p.variant*2+(tier===1?1:i%7===0?2:0))%5;p.shape=petal?(tier===0?0:tier===1?1:2):(i%5===0||i%5===2?1:i%5===3?2:0);p.life=tier===2?2.1:(petal?2.65:2.4)+random()*.15;}
      if(head&&containsParticle(p,head,p.radius)){
        const q=local(p,head,p.radius),length=Math.hypot(q.x,q.y)||1,edge=surface({x:q.x/length,y:q.y/length},head,p.radius);
        p.x=edge.x+edge.nx*3;p.y=edge.y+edge.ny*3;p.px=p.x;p.py=p.y;
      }
      p.trailX[0]=p.x;p.trailY[0]=p.y;
      emitted++;
      }
    }
    this.active=this.pool.reduce((n,p)=>n+Number(p.alive),0);this.bursts++;return emitted;
  }
  advance(dt,width,height,motion,{enabled=true,restitution=.68}={}){
    dt=clamp(dt,0,.05);if(!dt)return;
    const steps=Math.max(1,Math.ceil(dt/(1/120))),step=dt/steps,scale=width/360;
    for(const r of this.rockets){
      if(!r.alive)continue;r.age+=dt;if(r.age<r.delay)continue;
      const t=clamp((r.age-r.delay-r.gather)/r.duration,0,1),pop=this.style.id==='pop';
      const ease=pop?1-Math.pow(1-t,1.65):1-Math.pow(1-t,this.style.ease);
      r.phase=r.age<r.delay+r.gather?'gather':t<1?'rise':'apex';
      r.x=lerp(r.sx,r.tx,ease)+(pop?Math.sin(t*Math.PI)*width*.045*(r.variant?-1:1):0);r.y=lerp(r.sy,r.ty,ease);
      if(r.age-r.lastTrail>=1/60-1e-7){r.lastTrail=r.age;r.trailHead=(r.trailHead+1)%18;r.trailCount=Math.min(18,r.trailCount+1);r.trailX[r.trailHead]=r.x;r.trailY[r.trailHead]=r.y;}
      if(r.age>=r.delay+r.gather+r.duration+r.hold){r.alive=false;this.burst(width,height,motion?.to||null,r.amount,this.random,{x:r.tx,y:r.ty,variant:r.variant});}
    }
    for(const p of this.pool)if(p.alive){p.px=p.x;p.py=p.y;}
    for(let i=0;i<steps;i++){
      this.time+=step;
      const headStart=motion?.from&&motion?.to?interpolateHead(motion.from,motion.to,i/steps):null;
      const headEnd=headStart?interpolateHead(motion.from,motion.to,(i+1)/steps):null;
      const reach=headStart?Math.max(headStart.rx,headStart.ry,headEnd.rx,headEnd.ry):0;
      const minX=headStart?Math.min(headStart.cx,headEnd.cx)-reach:0,maxX=headStart?Math.max(headStart.cx,headEnd.cx)+reach:0;
      const minY=headStart?Math.min(headStart.cy,headEnd.cy)-reach:0,maxY=headStart?Math.max(headStart.cy,headEnd.cy)+reach:0;
      for(const p of this.pool){
        if(!p.alive)continue;p.age+=step;if(p.age<0)continue;
        if(p.age>=p.life||p.y>height+30||p.x<-width*.25||p.x>width*1.25){p.alive=false;continue;}
        const start=this.scratchStart;start.x=p.x;start.y=p.y;p.vy+=this.style.gravity*scale*step;
        const drag=Math.exp(-(p.age<.55?1.2:this.style.drag)*step);p.vx*=drag;p.vy*=drag;
        const end=this.scratchEnd;end.x=p.x+p.vx*step;end.y=p.y+p.vy*step;p.x=end.x;p.y=end.y;
        const nearHead=headStart&&Math.max(start.x,end.x)+p.radius>=minX&&Math.min(start.x,end.x)-p.radius<=maxX&&Math.max(start.y,end.y)+p.radius>=minY&&Math.min(start.y,end.y)-p.radius<=maxY;
        const hit=enabled&&nearHead?collideParticle(p,start,end,headStart,headEnd,step,restitution,motion.continuous):null;
        if(hit?.impact&&this.time-p.lastHit>.09){
          p.hit=true;
          p.lastHit=this.time;this.hits++;
          const flash=this.flashes[this.flashCursor];this.flashCursor=(this.flashCursor+1)%this.flashes.length;
          const life=this.style.id==='pop'?this.popConfig.hitLife:.22;
          Object.assign(flash,{...hit,life,maxLife:life});
          // Start the outgoing trail at the contact, so it never draws through the head.
          p.trailHead=0;p.trailCount=1;p.trailX[0]=hit.x;p.trailY[0]=hit.y;
        }
        if(this.time-p.lastTrail>=1/60){p.lastTrail=this.time;p.trailHead=(p.trailHead+1)%18;p.trailCount=Math.min(18,p.trailCount+1);p.trailX[p.trailHead]=p.x;p.trailY[p.trailHead]=p.y;}
      }
      for(const f of this.flashes)f.life=Math.max(0,f.life-step);
      for(const b of this.blooms)if(b.age<b.life)b.age+=step;
    }
    this.active=this.pool.reduce((n,p)=>n+Number(p.alive),0);
  }
}
