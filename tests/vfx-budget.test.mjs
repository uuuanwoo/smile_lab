import test from 'node:test';
import assert from 'node:assert/strict';
import {SparkSystem} from '../dist/physics.mjs';
import {RenderBudget} from '../dist/particle-art.mjs';
const head={cx:180,cy:350,rx:67,ry:103,angle:0},motion={from:head,to:head,continuous:true};
test('launch rises before spawning a bounded explosion with trails and collisions',()=>{
 const s=new SparkSystem();assert.equal(s.launch(360,640,head,120),2);assert.equal(s.active,0);
 for(let i=0;i<20;i++)s.advance(1/60,360,640,motion);
 assert.equal(s.active,0);assert.ok(s.rockets.some(r=>r.alive&&r.y<640*.7));
 for(let i=0;i<100;i++)s.advance(1/60,360,640,motion);
 assert.ok(s.active>0&&s.active<=120);assert.ok(s.hits>0);assert.ok(s.pool.some(p=>p.trailCount>1));
 for(let i=0;i<400;i++)s.advance(1/60,360,640,motion);
 assert.equal(s.active,0);assert.ok(s.rockets.every(r=>!r.alive));
});
test('repeated input cannot allocate unbounded launch or explosion objects',()=>{
 const s=new SparkSystem();for(let i=0;i<1000;i++)s.launch(360,640,head,180);
 assert.equal(s.rockets.length,4);assert.equal(s.rockets.filter(r=>r.alive).length,4);assert.ok(s.droppedLaunches>0);
 for(let i=0;i<70;i++)s.advance(1/60,360,640,motion);assert.ok(s.active<=360);
 s.clear();assert.ok(s.rockets.every(r=>!r.alive));assert.equal(s.active,0);
});
test('render budget degrades after sustained cost, recovers slowly, and retains fixed samples',()=>{
 const b=new RenderBudget();for(let i=0;i<180;i++)b.record(12);assert.equal(b.low,true);assert.equal(b.dpr,1);
 for(let i=0;i<500;i++)b.record(1);assert.equal(b.low,false);assert.equal(b.dpr,1.5);assert.equal(b.samples.length,180);assert.ok(b.stats.p95<=1);
});
