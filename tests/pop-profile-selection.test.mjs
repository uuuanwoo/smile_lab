import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePop,POP_LOOKS} from '../dist/pop-config.mjs';
import {normalizeEditablePop,selectEditableLook,readSavedLooks,DRAFT_KEY} from '../dist/parameter-panel.mjs';

test('removing a legacy look restores the saved geometric material instead of inheriting zero ink',()=>{
 const petal=normalizePop({...POP_LOOKS.petal.config,duration:1,gap:.2,burst1X:.305});
 const graphic=normalizePop({look:'graphic',ink:.93,outlineWidth:1.4,points:7,rounding:.64,duration:1.32,gap:.43});
 assert.equal(petal.ink,0);
 assert.deepEqual(normalizeEditablePop(petal,{graphic}),graphic);
 const fallback=normalizeEditablePop(petal);
 assert.equal(fallback.look,'graphic');assert.equal(fallback.ink,POP_LOOKS.graphic.config.ink);
});

test('each supported look recalls its own complete profile and repeated selection keeps current edits',()=>{
 const graphic=normalizePop({look:'graphic',ink:.91,points:6,duration:1.3,gap:.39,burst1X:.305});
 const wealth=normalizePop({look:'wealth',ink:.18,size:1.4,gap:.52,bounce:.9,burst2Y:.39});
 assert.deepEqual(selectEditableLook(wealth,'graphic',{graphic,wealth}),graphic);
 assert.deepEqual(selectEditableLook(graphic,'wealth',{graphic,wealth}),wealth);
 assert.deepEqual(selectEditableLook({...graphic,ink:.83},'graphic',{graphic}),{...graphic,ink:.83});
});

test('zero ink remains a valid deliberate setting for supported looks',()=>{
 const graphic=normalizePop({look:'graphic',ink:0});
 assert.deepEqual(normalizeEditablePop(graphic,{graphic:{ink:.9}}),graphic);
});

test('saved profile reading rejects invalid banks without altering stored values',()=>{
 const raw=JSON.stringify({graphic:{look:'graphic',ink:.88},wealth:{look:'wealth',size:1.4}});
 const store={getItem:key=>{assert.equal(key,DRAFT_KEY);return raw;}};
 assert.equal(readSavedLooks(store).graphic.ink,.88);
 for(const value of ['{','null','[]','42'])assert.deepEqual(readSavedLooks({getItem:()=>value}),{});
 assert.equal(store.getItem(DRAFT_KEY),raw);
});
