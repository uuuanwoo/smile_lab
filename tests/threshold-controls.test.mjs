import test from 'node:test';
import assert from 'node:assert/strict';
import {adjustThreshold,thresholdBounds} from '../dist/threshold-controls.mjs';

const config={smile:.06,laugh:.65,jaw:.15,hold:220,smoothing:100,cooldown:1400};
test('dragging smile up cannot cross laugh or move the laugh threshold',()=>{
 const next=adjustThreshold(config,'smile',1);
 assert.equal(next.smile,.55);assert.equal(next.laugh,.65);
 assert.deepEqual({...next,smile:config.smile},config);
});
test('laugh has its own bounds and preserves smile while dragging left',()=>{
 const raised={...config,smile:.5,laugh:.65};
 assert.deepEqual(thresholdBounds(raised,'laugh'),[.6,.9]);
 const next=adjustThreshold(raised,'laugh',0);
 assert.equal(next.laugh,.6);assert.equal(next.smile,.5);
 assert.equal(adjustThreshold(config,'laugh',2).laugh,.9);
});
test('precision and end stops preserve existing sensitivity and advanced settings',()=>{
 assert.equal(adjustThreshold(config,'smile',0).smile,.01);
 assert.equal(adjustThreshold(config,'jaw',0).jaw,.02);
 assert.equal(adjustThreshold(config,'jaw',1).jaw,.6);
 assert.equal(adjustThreshold(config,'jaw',.174).jaw,.17);
 assert.deepEqual(adjustThreshold(config,'jaw',NaN),config);
 assert.equal(adjustThreshold(config,'smile',.06).hold,220);
});
