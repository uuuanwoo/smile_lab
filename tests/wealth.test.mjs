import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePop,POP_LOOKS,popParticleLimit} from '../dist/pop-config.mjs';
import {WEALTH_TOKENS,wealthKind} from '../dist/wealth-art.mjs';
import {SparkSystem} from '../dist/physics.mjs';
import {rainTouchesHead} from '../dist/particle-art.mjs';
const head={cx:180,cy:350,rx:67,ry:103,angle:.15};
function rng(){let n=20261128;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
test('wealth configuration round-trips token choices and rejects unrecognized look/asset values',()=>{
 const c=normalizePop({look:'wealth',rainToken:'pig',burstToken:'bill',gap:.19});
 assert.deepEqual(normalizePop(JSON.parse(JSON.stringify(c))),c);assert.equal(c.look,'wealth');assert.equal(c.rainToken,'pig');assert.equal(c.burstToken,'bill');assert.equal(c.gap,.19);
 const invalid=normalizePop({look:'toString',rainToken:'constructor',burstToken:'<img>'});assert.equal(invalid.look,'graphic');assert.equal(invalid.rainToken,'mix');assert.equal(invalid.burstToken,'mix');
});
test('both channels contain all four illustrations and support an individual selection',()=>{
 for(const channel of ['rain','burst']){
  assert.deepEqual(new Set(Array.from({length:72},(_,i)=>wealthKind(i,channel))),new Set(Object.keys(WEALTH_TOKENS)));
  for(const token of Object.keys(WEALTH_TOKENS))for(let i=0;i<72;i++)assert.equal(wealthKind(i,channel,token),token);
 }
});
test('switching to wealth changes only artwork: every simulation frame matches the geometric version',()=>{
 assert.deepEqual(POP_LOOKS.wealth.config,{look:'wealth'});
 for(const token of ['mix',...Object.keys(WEALTH_TOKENS)]){
  const make=look=>{const s=new SparkSystem();s.setPopConfig({...POP_LOOKS.graphic.config,look,burstToken:token,gap:.19});s.setStyle('pop');s.random=rng();s.launch(360,640,head,72);return s;};
  const original=make('graphic'),wealth=make('wealth');let peak=0;
  assert.equal(popParticleLimit(wealth.popConfig),popParticleLimit(original.popConfig));
  for(let i=0;i<480;i++){
   const to={...head,cx:180+Math.sin(i/30)*35},motion={from:head,to,continuous:true};
   for(const s of [original,wealth])s.advance(1/60,360,640,motion,{enabled:true,restitution:.68});
   assert.deepEqual(wealth.pool,original.pool);assert.deepEqual(wealth.rockets,original.rockets);assert.deepEqual(wealth.flashes,original.flashes);assert.equal(wealth.hits,original.hits);peak=Math.max(peak,wealth.active);
  }
  assert.ok(peak>0&&peak<=72);assert.ok(wealth.hits>0);assert.equal(wealth.active,0);assert.equal(wealth.pool.length,360);
 }
});
test('rain protection includes the full wider illustrated token',()=>{
 const radius=36*.5;
 assert.equal(rainTouchesHead(head.cx+head.rx+12,head.cy,36,radius,0,{...head,angle:0}),true);
 assert.equal(rainTouchesHead(30,head.cy,36,radius,0,head),false);
});

test('bag appearance controls migrate safely, clamp imports and leave motion settings independent',()=>{
 const old=normalizePop({look:'wealth',duration:.6,gap:.2,outlineWidth:1.6});
 assert.equal(old.bagSize,1);assert.equal(old.bagOutline,0);
 const changed=normalizePop({...old,bagSize:2,bagOutline:2.5});
 assert.deepEqual(normalizePop(JSON.parse(JSON.stringify(changed))),changed);
 for(const key of Object.keys(old))if(!['bagSize','bagOutline'].includes(key))assert.deepEqual(changed[key],old[key]);
 const invalid=normalizePop({bagSize:Infinity,bagOutline:50});
 assert.equal(invalid.bagSize,1);assert.equal(invalid.bagOutline,3);
});

test('shared multiselect defaults to all, filters invalid IDs, supports none and binds both channels',()=>{
 const ids=Object.keys(WEALTH_TOKENS);
 assert.deepEqual(normalizePop({rainToken:'pig',burstToken:'bill'}).wealthTokens,ids);
 const selected=normalizePop({wealthTokens:['pig','coin','coin','constructor','bag']}).wealthTokens;
 assert.deepEqual(selected,['coin','pig']);
 assert.deepEqual(normalizePop({wealthTokens:[]}).wealthTokens,[]);
 for(const channel of ['rain','burst']){
  const observed=new Set();
  for(let i=0;i<72;i++){const token=wealthKind(i,channel,selected);assert.ok(selected.includes(token));observed.add(token);assert.equal(wealthKind(i,channel,[]),null);}
  assert.deepEqual(observed,new Set(selected));
 }
});
