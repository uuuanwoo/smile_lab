import test from 'node:test';
import assert from 'node:assert/strict';
import {drawFortuneTrail} from '../dist/fortune-trail.mjs';

function context(){
 const calls=[];
 const numeric=(name)=>(...args)=>{assert.ok(args.every(Number.isFinite),name+' has finite coordinates');calls.push([name,...args]);};
 const gradient={addColorStop(){}};
 return {calls,save(){},restore(){},beginPath(){},closePath(){},fill(){},stroke(){},
  lineTo:numeric('lineTo'),moveTo:numeric('moveTo'),quadraticCurveTo:numeric('quadraticCurveTo'),fillRect:numeric('fillRect'),
  drawImage(image,...args){numeric('drawImage')(...args);},
  createLinearGradient(...args){numeric('gradient')(...args);return gradient;},createRadialGradient(){return gradient;}};
}
test('short glints are bounded, deterministic and leave rocket history and timing untouched',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>context()})};
 try{
  const r={age:.6,delay:.2,gather:.18,duration:.6,hold:.14,phase:'rise',variant:1,x:170,y:190,trailCount:18,trailHead:17,trailX:Float32Array.from({length:18},(_,i)=>120+i*50/17),trailY:Float32Array.from({length:18},(_,i)=>430-i*240/17)};
  const original=structuredClone(r);
  for(const phase of ['rise','apex']){
   r.phase=phase;r.age=phase==='apex'?1.03:.6;
   const a=context(),b=context();drawFortuneTrail(a,r,.7);drawFortuneTrail(b,r,.7);
   assert.deepEqual(a.calls,b.calls);assert.ok(a.calls.filter(([name])=>name==='drawImage').length<=15);
   assert.ok(a.calls.length<800);assert.deepEqual(r.trailX,original.trailX);assert.deepEqual(r.trailY,original.trailY);
   assert.equal(r.x,170);assert.equal(r.y,190);assert.equal(r.duration,.6);
  }
  // The gather phase can contain an entire ring of identical samples.
  r.trailX.fill(r.x);r.trailY.fill(r.y);const still=context();drawFortuneTrail(still,r,.7);assert.ok(still.calls.filter(([name])=>name==='drawImage').length<=3);
  for(const [name,px,py] of still.calls)if(name==='moveTo'||name==='lineTo')assert.ok(Math.hypot(px-r.x,py-r.y)<32*.7);
 }finally{globalThis.document=previous;}
});
