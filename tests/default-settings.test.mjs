import test from 'node:test';
import assert from 'node:assert/strict';
import {APP_DEFAULTS} from '../dist/default-settings.mjs';
import {loadPop,defaultPopForLook,normalizePop} from '../dist/pop-config.mjs';
import {normalizeConfig} from '../dist/engine.mjs';
import {normalizePhysics} from '../dist/physics.mjs';
import {selectEditableLook} from '../dist/parameter-panel.mjs';

test('fresh or unavailable storage loads the captured wealth defaults',()=>{
 const defaults=defaultPopForLook();
 assert.equal(defaults.look,'wealth');
 for(const [key,value] of Object.entries(APP_DEFAULTS.pop))assert.deepEqual(defaults[key],value);
 assert.deepEqual(loadPop({getItem:()=>null}),defaults);
 assert.deepEqual(loadPop({getItem:()=>{throw new Error('unavailable');}}),defaults);
 assert.deepEqual(loadPop({getItem:()=>'{'}),defaults);
});
test('saved edits survive reload and returning to wealth prefers its own profile',()=>{
 const edit=normalizePop({...APP_DEFAULTS.pop,size:1.25,outlineWidth:.7});
 assert.deepEqual(loadPop({getItem:()=>JSON.stringify(edit)}),edit);
 const graphic=normalizePop({look:'graphic',ink:.9});
 assert.deepEqual(selectEditableLook(graphic,'wealth'),defaultPopForLook());
 assert.deepEqual(selectEditableLook(graphic,'wealth',{wealth:edit}),edit);
});
test('expression and physics defaults retain the captured values within valid bounds',()=>{
 assert.deepEqual(normalizeConfig(APP_DEFAULTS.expression),APP_DEFAULTS.expression);
 assert.deepEqual(normalizePhysics(APP_DEFAULTS.physics),APP_DEFAULTS.physics);
 assert.equal(APP_DEFAULTS.expression.smile,.05);
 assert.equal(APP_DEFAULTS.physics.amount,72);
 assert.equal(defaultPopForLook('graphic').look,'graphic');
 assert.notEqual(defaultPopForLook('graphic').ink,APP_DEFAULTS.pop.ink);
});
