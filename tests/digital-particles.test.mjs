import test from 'node:test';
import assert from 'node:assert/strict';
import {DigitalBurst,DIGITAL_TIMING,DIGITAL_CAPACITY,rocketAt,burstTarget,characterOverlapsHead} from '../dist/digital-particles.mjs';
function until(system,time,head=null){while(system.time+1/120<time)system.advance(1/120,head);if(time>system.time)system.advance(time-system.time,head);}
test('two launches burst once each at staggered times and share a bounded pool',()=>{
 const s=new DigitalBurst();until(s,DIGITAL_TIMING.burst-.01);assert.equal(s.active,0);assert.deepEqual(s.fired,[false,false]);
 until(s,DIGITAL_TIMING.burst+.01);assert.equal(s.active,DIGITAL_CAPACITY/2);assert.deepEqual(s.fired,[true,false]);
 until(s,DIGITAL_TIMING.burst+DIGITAL_TIMING.delay+.02);assert.equal(s.active,DIGITAL_CAPACITY);assert.deepEqual(s.fired,[true,true]);
 const pool=s.pool;until(s,DIGITAL_TIMING.end);assert.equal(s.active,0);assert.equal(s.pool,pool);assert.equal(s.pool.length,DIGITAL_CAPACITY);
 s.reset();assert.deepEqual(s.fired,[false,false]);assert.equal(s.active,0);
});
test('launch positions meet the real burst centers without a visual jump',()=>{
 for(let i=0;i<2;i++){
  const target=burstTarget(i),end=DIGITAL_TIMING.burst+i*DIGITAL_TIMING.delay,p=rocketAt(end,i,target);
  assert.ok(Math.abs(p.x-target.x)<1e-8);assert.ok(Math.abs(p.y-target.y)<1e-8);assert.equal(p.visible,false);
  assert.ok(rocketAt(i*.38,i,target).y>target.y+300);
 }
 const h={cy:410,ry:79};assert.ok(burstTarget(0,h).y<h.cy-h.ry-100);
});
test('replays are deterministic and all particles expire under repeated reuse',()=>{
 const s=new DigitalBurst();until(s,2.4);const first=s.pool.map(p=>[p.x,p.y,p.kind]);
 s.reset();until(s,2.4);assert.deepEqual(s.pool.map(p=>[p.x,p.y,p.kind]),first);
 for(let i=0;i<20;i++){s.reset();until(s,6.4);assert.equal(s.active,0);assert.ok(s.pool.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));}
 assert.equal(s.pool.length,DIGITAL_CAPACITY);
});
test('head contacts bounce particles and keep trail history bounded',()=>{
 const h={cx:180,cy:335,rx:65,ry:90,angle:0},s=new DigitalBurst();until(s,4.5,h);
 assert.ok(s.hits>0);assert.ok(s.pool.some(p=>p.hit));assert.ok(s.pool.every(p=>p.trailCount<=24));
});
test('code rain excludes whole characters near rotated head boundaries',()=>{
 const h={cx:180,cy:410,rx:55,ry:79,angle:.3};
 assert.equal(characterOverlapsHead(180,410,12,h),true);
 assert.equal(characterOverlapsHead(180,330,12,{...h,angle:0}),true);
 assert.equal(characterOverlapsHead(35,410,12,h),false);
 assert.equal(characterOverlapsHead(180,410,12,null),false);
});
