import test from 'node:test';
import assert from 'node:assert/strict';
import {SparkSystem} from '../dist/physics.mjs';
import {VISUAL_STYLES} from '../dist/visual-styles.mjs';
const head={cx:180,cy:350,rx:67,ry:103,angle:0};
for(const style of Object.values(VISUAL_STYLES)){
 test(style.id+' choreography retains collisions, fixed capacity, and complete cleanup',()=>{
  const system=new SparkSystem();system.setStyle(style.id);
  assert.equal(system.launch(360,640,head,150),style.count);
  let max=0,hits=0;
  for(let frame=0;frame<420;frame++){
   system.advance(1/60,360,640,{from:head,to:head,continuous:true});max=Math.max(max,system.active);hits=system.hits;
   assert.ok(system.pool.filter(p=>p.alive).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
  }
  assert.ok(max>0&&max<=150);assert.ok(hits>0);assert.equal(system.active,0);
  assert.equal(system.pool.length,360);assert.equal(system.rockets.length,4);
  system.launch(360,640,head,120);system.setStyle('candy');
  assert.equal(system.active,0);assert.ok(system.rockets.every(r=>!r.alive));
 });
}
