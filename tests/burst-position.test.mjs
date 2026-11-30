import test from 'node:test';
import assert from 'node:assert/strict';
import {POP_DEFAULTS,normalizePop,popBurstTargets,popOutline,popProfile,popStrokeWidth} from '../dist/pop-config.mjs';
import {SparkSystem} from '../dist/physics.mjs';
const head={cx:180,cy:350,rx:67,ry:103,angle:0};
test('burst settings clamp imported coordinates and preserve the automatic height default',()=>{
 const c=normalizePop({burst1X:-20,burst1Y:50,burst2X:NaN,burst2Y:Infinity,positionMode:'invalid',outlineWidth:100});
 assert.equal(c.burst1X,.05);assert.equal(c.burst1Y,.7);assert.equal(c.burst2X,POP_DEFAULTS.burst2X);assert.equal(c.burst2Y,POP_DEFAULTS.burst2Y);assert.equal(c.positionMode,'head');assert.equal(c.outlineWidth,3);
 const a=popBurstTargets(normalizePop(),360,640,head),b=popBurstTargets(normalizePop(),360,640,{...head,cy:head.cy+20});
 assert.ok(Math.abs(a[0].x-129.6)<1e-8);assert.equal(a[0].y,183);assert.equal(b[0].y-a[0].y,20);assert.equal(b[1].y-a[1].y,20);
});
test('independent screen targets scale with the 9:16 canvas and are actual explosion centers',()=>{
 const c=normalizePop({positionMode:'screen',burst1X:.25,burst1Y:.22,burst2X:.8,burst2Y:.33});
 const small=popBurstTargets(c,360,640,head),large=popBurstTargets(c,720,1280,null);
 for(let i=0;i<2;i++){assert.equal(large[i].x,small[i].x*2);assert.equal(large[i].y,small[i].y*2);}
 const s=new SparkSystem();s.setPopConfig(c);s.setStyle('pop');s.launch(360,640,head,150);
 for(let i=0;i<2;i++){assert.equal(s.rockets[i].tx,small[i].x);assert.equal(s.rockets[i].ty,small[i].y);}
 for(let i=0;i<310;i++)s.advance(1/120,360,640,null);
 const blooms=s.blooms.filter(b=>b.life>0&&b.age<b.life);assert.ok(blooms.some(b=>b.x===small[1].x&&b.y===small[1].y));
 assert.equal(s.pool.length,360);
});
test('Pop print material leaves the selected outline and motion profile unchanged',()=>{
 const flat=normalizePop({points:4,inner:.3,rounding:.2,ink:0,outlineWidth:0}),printed=normalizePop({...flat,ink:1,outlineWidth:3});
 assert.equal(popOutline(flat),popOutline(printed));assert.equal(popOutline(flat,true),popOutline(printed,true));assert.deepEqual(popProfile(flat),popProfile(printed));
});

test('white contour keeps the same stage width for differently sized particles',()=>{
 for(const size of [5,12,24,40])for(const scale of [.5,1,1.5]){const width=popStrokeWidth(1.2,scale,size);assert.ok(Math.abs(width*size/64-1.2*scale)<1e-9);}
 assert.equal(popStrokeWidth(0,1,20),0);assert.equal(normalizePop({print:1}).print,undefined);
});
