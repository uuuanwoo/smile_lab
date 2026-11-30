import test from 'node:test';
import assert from 'node:assert/strict';
import {mapVideoPoint,headFromLandmarks,HeadTracker,collideParticle,containsParticle,SparkSystem} from '../dist/physics.mjs';
const head={cx:180,cy:340,rx:76,ry:110,angle:0};
const particle=(x,y,vx,vy)=>({x,y,vx,vy,radius:2});
test('video cover crop and mirroring share the same coordinates',()=>{
 const v={width:360,height:640,videoWidth:640,videoHeight:480,mirror:false};
 const center=mapVideoPoint({x:.5,y:.5},v);assert.equal(center.x,180);assert.equal(center.y,320);
 const normal=mapVideoPoint({x:.6,y:.4},v),mirrored=mapVideoPoint({x:.6,y:.4},{...v,mirror:true});
 assert.ok(Math.abs(normal.x+mirrored.x-360)<1e-8);assert.equal(normal.y,mirrored.y);
 assert.ok(mapVideoPoint({x:0,y:.5},v).x<0);
});
test('head proxy extends above the forehead, follows roll and mirrored roll',()=>{
 const points=Array.from({length:478},()=>({x:.5,y:.5}));
 Object.assign(points,{10:{x:.45,y:.3},152:{x:.55,y:.7},234:{x:.35,y:.5},454:{x:.65,y:.5}});
 const view={width:360,height:640,videoWidth:360,videoHeight:640,mirror:false};
 const a=headFromLandmarks(points,view),b=headFromLandmarks(points,{...view,mirror:true});
 assert.ok(a.ry>128);assert.ok(a.cy-a.ry<.3*640);assert.ok(Math.abs(a.angle+b.angle)<1e-9);assert.ok(Math.abs(a.cx+b.cx-360)<1e-9);
});
test('falling spark bounces upward off the head top',()=>{
 const p=particle(180,150,0,1100);const hit=collideParticle(p,{x:180,y:150},{x:180,y:260},head,head,.1,.68);
 assert.ok(hit.impact);assert.ok(hit.ny<-.99);assert.ok(p.vy<0);assert.ok(!containsParticle(p,head,p.radius));
});
test('side collision changes normal velocity and damps tangential velocity',()=>{
 const p=particle(60,340,600,90);const hit=collideParticle(p,{x:60,y:340},{x:130,y:340},head,head,.1,.5);
 assert.ok(hit.impact);assert.ok(p.vx<0);assert.ok(Math.abs(p.vy)<90);assert.ok(!containsParticle(p,head,p.radius));
});
test('sweep catches a fast spark even when both endpoints are outside',()=>{
 const p=particle(0,340,3600,0);const hit=collideParticle(p,{x:0,y:340},{x:360,y:340},head,head,.1,.68);
 assert.ok(hit.impact);assert.ok(p.vx<0);assert.ok(Number.isFinite(p.x));
});
test('moving head pushes a stationary spark using relative velocity',()=>{
 const from={cx:100,cy:100,rx:30,ry:40,angle:0},to={...from,cx:110};
 const p=particle(140,100,0,0);const hit=collideParticle(p,{x:140,y:100},{x:140,y:100},from,to,1/60,.68);
 assert.ok(hit.impact);assert.ok(p.vx>0);assert.ok(!containsParticle(p,to,p.radius));
});
test('rotation and existing overlap remain finite and do not leave sparks inside',()=>{
 const to={...head,angle:Math.PI/2};const p=particle(head.cx+90,head.cy,0,0);
 collideParticle(p,{x:p.x,y:p.y},{x:p.x,y:p.y},head,to,.05,.68);
 assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));assert.ok(!containsParticle(p,to,p.radius));
 const center=particle(head.cx,head.cy,0,0),hit=collideParticle(center,{x:center.x,y:center.y},{x:center.x,y:center.y},head,head,1/120);
 assert.equal(hit.impact,false);assert.ok(!containsParticle(center,head,center.radius));
});
test('no false contact flash or motion kick when a head first appears',()=>{
 const p=particle(180,150,0,800);const hit=collideParticle(p,{x:180,y:150},{x:180,y:250},head,head,.1,.68,false);
 assert.equal(hit.impact,false);assert.ok(p.vy<0);
});
test('head loss and stale input remove the collider immediately',()=>{
 const t=new HeadTracker();t.observe(head,0);assert.ok(t.advance(10,.016).to);
 t.observe(null,20);assert.equal(t.advance(20,.016).to,null);
 t.observe(head,40);assert.equal(t.advance(50,.016).continuous,false);assert.equal(t.advance(400,.016).to,null);
 t.observe({...head,cx:700},500);assert.equal(t.advance(510,.016).continuous,false);
});
test('real particle simulation produces contacts and supports an off switch',()=>{
 const on=new SparkSystem(),off=new SparkSystem();on.burst(360,640,head,120,()=>.5);off.burst(360,640,head,120,()=>.5);
 const motion={from:head,to:head,continuous:true};
 for(let i=0;i<240;i++){on.advance(1/120,360,640,motion);off.advance(1/120,360,640,motion,{enabled:false});}
 assert.ok(on.hits>0);assert.equal(off.hits,0);
 assert.ok(on.pool.filter(p=>p.alive).every(p=>!containsParticle(p,head,p.radius)));
});
test('particle pool is bounded and all sparks expire without garbage accumulation',()=>{
 const system=new SparkSystem(360);for(let i=0;i<10;i++)system.burst(360,640,head,180,()=>.5);
 assert.equal(system.active,360);assert.equal(system.pool.length,360);
 for(let i=0;i<600;i++)system.advance(1/120,360,640,{from:head,to:head,continuous:true});
 assert.equal(system.active,0);assert.ok(system.pool.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
 system.clear();assert.equal(system.hits,0);assert.equal(system.bursts,0);
});
