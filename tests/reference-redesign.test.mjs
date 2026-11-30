import test from 'node:test';
import assert from 'node:assert/strict';
import {SparkSystem} from '../dist/physics.mjs';
import {rainTouchesHead} from '../dist/particle-art.mjs';
import {POP_DEFAULTS,POP_LOOKS} from '../dist/pop-config.mjs';
const head={cx:180,cy:350,rx:67,ry:103,angle:0};
test('rain exclusion catches whole streaks crossing the face, including rotated heads',()=>{
 assert.equal(rainTouchesHead(180,150,390,3,0,head),true);
 assert.equal(rainTouchesHead(180,260,20,3,0,head),true);
 assert.equal(rainTouchesHead(40,130,350,3,0,head),false);
 assert.equal(rainTouchesHead(180,150,390,3,.2,{...head,angle:.45}),true);
 assert.equal(rainTouchesHead(40,130,350,3,0,null),true);
});
test('Pop visibly gathers, rises, and holds at apex before admitting explosion particles',()=>{
 const s=new SparkSystem();s.setStyle('pop');s.launch(360,640,head,180);
 const advanceTo=t=>{while(s.time+1/120<t)s.advance(1/120,360,640,null);};
 advanceTo(.12);assert.equal(s.rockets[0].phase,'gather');assert.equal(s.active,0);
 advanceTo(.7);assert.equal(s.rockets[0].phase,'rise');assert.equal(s.active,0);assert.ok(s.rockets[0].y<640*.79);
 advanceTo(1.34);assert.equal(s.rockets[0].phase,'apex');assert.equal(s.active,0);
 advanceTo(1.5);assert.ok(s.active>0);assert.equal(s.rockets[0].alive,false);assert.equal(s.rockets[1].alive,true);
});
for(const [look,budget] of [['graphic',72],['petal',112]]){
 test(look+' reference uses a bounded total, matching shapes, and working collisions',()=>{
  const s=new SparkSystem();s.setPopConfig({...POP_DEFAULTS,...POP_LOOKS[look].config});s.setStyle('pop');assert.equal(s.launch(360,640,head,180),2);
  let peak=0;for(let i=0;i<600;i++){s.advance(1/60,360,640,{from:head,to:head,continuous:true});peak=Math.max(peak,s.active);}
  assert.ok(peak>0&&peak<=budget);assert.ok(s.hits>0);assert.equal(s.active,0);assert.equal(s.pool.length,360);
  assert.ok(s.pool.filter(p=>p.life>0).every(p=>[0,1,2].includes(p.shape)));
 });
}
