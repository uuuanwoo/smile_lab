import test from 'node:test';
import assert from 'node:assert/strict';
import {POP_DEFAULTS,normalizePop,popAngle,popOutline} from '../dist/pop-config.mjs';
import {SparkSystem} from '../dist/physics.mjs';
test('imported Pop settings reject non-finite values and bound expensive dimensions',()=>{
 const c=normalizePop({points:500,rounding:NaN,size:Infinity,spread:-10,hitLife:99,bounce:-2,unknown:100});
 assert.equal(c.points,10);assert.equal(c.rounding,POP_DEFAULTS.rounding);assert.equal(c.size,POP_DEFAULTS.size);assert.equal(c.spread,120);assert.equal(c.hitLife,.45);assert.equal(c.bounce,.3);assert.equal(c.unknown,undefined);
 assert.deepEqual(normalizePop(null),POP_DEFAULTS);
 for(const points of [4,10])for(const inner of [.2,.8])for(const rounding of [0,.85])assert.ok(!/NaN|Infinity/.test(popOutline({points,inner,rounding})));
});
test('Pop burst gives every particle a separate angular stratum instead of repeated lanes',()=>{
 const s=new SparkSystem();s.setStyle('pop');s.burst(360,640,null,60,()=>.5,{x:180,y:200});
 const angles=s.pool.filter(p=>p.alive).map(p=>Math.atan2(p.vy+18,p.vx)).sort((a,b)=>a-b);
 assert.equal(angles.length,60);for(let i=1;i<angles.length;i++)assert.ok(angles[i]-angles[i-1]>.08);
 const c=normalizePop({spread:120,direction:-90});
 for(let i=0;i<60;i++){const angle=popAngle(i,60,c,()=>.5)*180/Math.PI;assert.ok(angle>-150&&angle<-30);}
});
test('fixed seed replay produces repeatable Pop positions for parameter comparisons',()=>{
 const run=()=>{let seed=19;const s=new SparkSystem();s.setStyle('pop');s.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};s.launch(360,640,null,150);for(let i=0;i<260;i++)s.advance(1/120,360,640,null);return s.pool.filter(p=>p.alive).map(p=>[p.x,p.y,p.radius]);};
 const first=run();assert.ok(first.length>0);assert.deepEqual(first,run());
});
test('extreme Pop controls retain finite collisions, bounded pools, and expiry',()=>{
 const head={cx:180,cy:350,rx:67,ry:103,angle:0};
 for(const config of [{size:1.6,speed:1.4,gravity:1.6,contrast:1,bounce:.95,hitLife:.45},{size:.6,speed:.6,gravity:.4,spread:120,direction:90,duration:1,gap:.55,bounce:.3}]){
  const s=new SparkSystem();s.setPopConfig(config);s.setStyle('pop');s.launch(360,640,head,180);
  for(let i=0;i<600;i++){s.advance(1/60,360,640,{from:head,to:head,continuous:true},{restitution:s.popConfig.bounce});assert.ok(s.active<=180);assert.ok(s.pool.filter(p=>p.alive).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));}
  assert.equal(s.active,0);assert.equal(s.pool.length,360);assert.equal(s.flashes.length,32);assert.ok(s.rockets.every(r=>!r.alive));
 }
});
