import test from 'node:test';
import assert from 'node:assert/strict';
import {ParticleArt} from '../dist/particle-art.mjs';
import {makeWealthAtlas} from '../dist/wealth-art.mjs';
import {normalizePop,loadPop,POP_KEY} from '../dist/pop-config.mjs';

function context(){
 return {images:[],outlines:[],save(){},restore(){},translate(){},rotate(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){},
  drawImage(...args){this.images.push(args);},roundRect(){this.outlines.push(this.lineWidth);}};
}
test('rain shares outline controls in both looks without moving or resizing the drops',()=>{
 const previous=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>context()})};
 try{
  const sprites=makeWealthAtlas();
  for(const look of ['wealth','graphic']){
   let base;
   for(const outlineWidth of [0,1,3]){
    const art={style:{id:'pop',rainLength:1,rainSpeed:1,rainWidth:1,rainTilt:0,colors:['#fff']},popConfig:normalizePop({look,outlineWidth}),rainLevel:1,time:0,
     drops:[{rank:0,length:32,width:3,phase:.2,speed:80,x:.1,drift:0,alpha:1,layer:0}],dropSprites:[{}]};
    const ctx=context();ParticleArt.prototype.drawRain.call(art,ctx,360,640,.8,{cx:1000,cy:1000,rx:20,ry:20,angle:0});
    assert.equal(ctx.images.length,1);
    if(base)assert.deepEqual(ctx.images[0].slice(1),base);else base=ctx.images[0].slice(1);
    if(look==='graphic')assert.deepEqual(ctx.outlines,outlineWidth?[outlineWidth*.8]:[]);
    else assert.equal(ctx.images[0][0]===sprites.coin,outlineWidth===0);
   }
  }
 }finally{globalThis.document=previous;}
});
test('fresh or malformed storage opens wealth; saved profile values remain readable',()=>{
 const previous=globalThis.localStorage;
 try{
  for(const value of [null,'{']){globalThis.localStorage={getItem:key=>{assert.equal(key,POP_KEY);return value;}};assert.equal(loadPop().look,'wealth');}
  const saved=normalizePop({look:'graphic',ink:.86,outlineWidth:2.1});
  globalThis.localStorage={getItem:()=>JSON.stringify(saved)};assert.deepEqual(loadPop(),saved);
 }finally{globalThis.localStorage=previous;}
});
