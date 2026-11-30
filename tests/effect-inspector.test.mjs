import test from 'node:test';
import assert from 'node:assert/strict';
import {SparkSystem} from '../dist/physics.mjs';
import {normalizePop,popBurstTargets} from '../dist/pop-config.mjs';
import {EffectInspector,inspectionTime,previewDuration} from '../dist/effect-inspector.mjs';
const config=normalizePop({look:'graphic',duration:1,gap:.2,positionMode:'screen',burst1X:.305,burst1Y:.265,burst2X:.785,burst2Y:.39});
const head={cx:160,cy:360,rx:55,ry:85,angle:.1};
const view={width:320,height:635.5,head,amount:72};
const state=system=>system.pool.filter(p=>p.alive).map(p=>[p.x,p.y,p.age,p.radius,p.color,p.shape]);
function setup(){const system=new SparkSystem();system.setStyle('pop');system.setPopConfig(config);return {system,editor:new EffectInspector(system)};}

test('pausing freezes the editor clock and retains the original particle pool and random source',()=>{
 const {system,editor}=setup(),pool=system.pool,random=system.random;
 system.launch(view.width,view.height,head,72);system.advance(.05,view.width,view.height,null);editor.noteLaunch();editor.tick(.05);
 const before=state(system),time=editor.time;editor.pause(head,view.width,view.height);editor.tick(2);
 assert.deepEqual(state(system),before);assert.equal(editor.time,time);assert.equal(editor.system.pool,pool);
 editor.resume();assert.equal(system.random,random);assert.equal(editor.paused,false);
});

test('target inspection holds the first rocket at its actual apex and uses both configured targets',()=>{
 const {system,editor}=setup();editor.seek(inspectionTime(config,'targets'),config,view);
 const targets=popBurstTargets(config,view.width,view.height,head);
 const first=system.rockets.find(r=>r.alive&&r.variant===0);
 assert.equal(editor.paused,true);assert.equal(first.phase,'apex');assert.equal(system.active,0);
 for(const rocket of system.rockets.filter(r=>r.alive)){assert.equal(rocket.tx,targets[rocket.variant].x);assert.equal(rocket.ty,targets[rocket.variant].y);}
});

test('timeline seeking is repeatable and rebuilding uses changed positions without changing other settings',()=>{
 const {system,editor}=setup(),pool=system.pool,t=inspectionTime(config,'burst');editor.seek(t,config,view);
 const original=state(system);assert.ok(original.length>0);assert.equal(system.bursts,2);
 editor.seek(t,config,view);assert.deepEqual(state(system),original);
 const shifted={...config,burst1X:.5};editor.seek(t,shifted,view);
 assert.notDeepEqual(state(system),original);assert.equal(editor.time,t);assert.equal(system.popConfig.duration,config.duration);assert.equal(system.pool,pool);assert.ok(system.active<=72);
 editor.seek(t,config,view);assert.deepEqual(state(system),original);
});

test('extreme seeks remain bounded and frozen head coordinates rescale with the authored frame',()=>{
 const {system,editor}=setup();editor.pause(head,view.width,view.height);
 const resized=editor.headAt(view.width/2,view.height/2);assert.equal(resized.cx,head.cx/2);assert.equal(resized.ry,head.ry/2);
 editor.seek(Infinity,config,view);assert.equal(editor.time,previewDuration(config));assert.equal(system.pool.length,360);assert.equal(system.active,0);
});
