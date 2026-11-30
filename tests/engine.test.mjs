import test from 'node:test';
import assert from 'node:assert/strict';
import {ExpressionEngine,normalizeConfig,summarizeTrial} from '../dist/engine.mjs';
const feed=(engine,raw,start,duration)=>{const out=[];for(let t=start;t<=start+duration;t+=50)out.push(engine.update(raw,t));return out;};
test('talking/open mouth without a smile does not trigger laughter',()=>{
 const e=new ExpressionEngine();const out=feed(e,{smile:.08,jaw:.8},0,1500);
 assert.equal(out.at(-1).state,'neutral');assert.equal(out.filter(r=>r.burst).length,0);
});
test('mild smile is sustained rain state; hysteresis prevents boundary flicker',()=>{
 const e=new ExpressionEngine();feed(e,{smile:.5,jaw:.06},0,500);
 assert.equal(e.state,'smile');const out=feed(e,{smile:.34,jaw:.06},550,700);assert.ok(out.every(r=>r.state==='smile'));
});
test('sustained laugh triggers once; sustained release rearms a later laugh',()=>{
 const e=new ExpressionEngine();const first=feed(e,{smile:.85,jaw:.5},0,3000);
 assert.equal(first.filter(r=>r.burst).length,1);
 feed(e,{smile:.05,jaw:.02},3050,1000);
 const again=feed(e,{smile:.85,jaw:.5},4100,1000);assert.equal(again.filter(r=>r.burst).length,1);
});
test('very strong closed mouth smile can count as visual laughter',()=>{
 const e=new ExpressionEngine();const out=feed(e,{smile:.96,jaw:.01},0,1000);assert.equal(out.at(-1).state,'laugh');assert.equal(out.filter(r=>r.burst).length,1);
});
test('missing face cancels candidate and cannot rearm repeated laughter',()=>{
 const e=new ExpressionEngine();feed(e,{smile:.9,jaw:.4},0,1000);
 const missing=feed(e,null,1050,2000);assert.ok(missing.every(r=>r.state==='unknown'&&!r.burst));
 const returned=feed(e,{smile:.9,jaw:.4},3100,800);assert.equal(returned.filter(r=>r.burst).length,0);
});
test('a long input gap requires a fresh dwell',()=>{
 const e=new ExpressionEngine();e.update({smile:.9,jaw:.4},0);
 const result=e.update({smile:.9,jaw:.4},2000);assert.equal(result.state,'unknown');assert.equal(result.burst,false);
});
test('a brief expression spike is ignored',()=>{
 const e=new ExpressionEngine({smoothing:0});feed(e,{smile:.05,jaw:.01},0,500);
 feed(e,{smile:.9,jaw:.5},550,100);const out=feed(e,{smile:.05,jaw:.01},700,500);assert.ok(out.every(r=>!r.burst));assert.equal(e.state,'neutral');
});
test('reports include missing frames and handle ties/empty samples honestly',()=>{
 const s=summarizeTrial([{state:'smile'},{state:'smile'},{state:'unknown'},{state:'neutral'}],'smile');
 assert.equal(s.agreement,.5);assert.equal(s.validFraction,.75);assert.equal(s.majority,'smile');
 assert.equal(summarizeTrial([],'smile').majority,'unknown');assert.equal(summarizeTrial([{state:'smile'},{state:'laugh'}],'smile').majority,'unknown');
});
test('config rejects malformed and overlapping thresholds',()=>{
 const c=normalizeConfig({smile:.7,laugh:.3,hold:'bad'});assert.ok(c.laugh>=c.smile+.1);assert.equal(c.hold,220);
});
test('gentle smile below 0.10 triggers, stays stable, and releases when relaxed',()=>{
 const e=new ExpressionEngine({smile:.06,smoothing:0});
 assert.equal(e.config.smile,.06);
 feed(e,{smile:.08,jaw:.02},0,500);assert.equal(e.state,'smile');
 const held=feed(e,{smile:.045,jaw:.02},550,500);assert.ok(held.every(r=>r.state==='smile'));
 feed(e,{smile:.02,jaw:.02},1100,500);assert.equal(e.state,'neutral');
});
test('minimum smile threshold does not get stuck or classify zero as a smile',()=>{
 const e=new ExpressionEngine({smile:.01,smoothing:0});
 feed(e,{smile:.015,jaw:0},0,500);assert.equal(e.state,'smile');
 feed(e,{smile:0,jaw:0},550,500);assert.equal(e.state,'neutral');
 assert.equal(normalizeConfig({smile:0}).smile,.01);
 assert.equal(normalizeConfig({smile:.11}).smile,.11);
});
