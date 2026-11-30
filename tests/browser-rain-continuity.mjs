import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.SMILE_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.SMILE_THREE_URL||'http://localhost:4175';
const browser=await chromium.launch({headless:true,executablePath:process.env.SMILE_CHROME_PATH||chromium.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1100,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/three-preview.html?paused&t=6.35&scene=rain');await page.locator('body[data-ready=true]').waitFor();assert.equal(await page.locator('#rainPalette').inputValue(),'matrix');
 await page.evaluate(async()=>{const {ThreeParticleView}=await import('./three-particles.mjs');const render=ThreeParticleView.prototype.render;window.rainAudit=[];ThreeParticleView.prototype.render=function(system,options){const result=render.call(this,system,options);if(this.kind==='rain')window.rainAudit.push({fire:system.time,rain:this.rain.material.uniforms.uTime.value});return result;};});
 await page.locator('#pause').click();await page.waitForFunction(()=>window.rainAudit.some((v,i,a)=>i&&v.fire<a[i-1].fire-1));await page.locator('#pause').click();await page.waitForTimeout(60);
 const audit=await page.evaluate(()=>window.rainAudit);assert.ok(audit.length>2);assert.ok(audit.every((v,i)=>v.rain>=6.35&&(!i||v.rain>=audit[i-1].rain)),'Rain time must not rewind when fireworks loop');
 const before=audit.at(-1).rain;await page.locator('#freezeBurst').click();await page.waitForTimeout(80);const after=await page.evaluate(()=>window.rainAudit.at(-1).rain);assert.equal(after,before,'Scrubbing fireworks must leave the rain clock fixed');
 const wrap=await page.evaluate(async()=>{
  const {ThreeParticleView}=await import('./three-particles.mjs'),canvas=document.createElement('canvas'),view=new ThreeParticleView(canvas,'rain');
  const g=view.rain.geometry;g.instanceCount=1;g.attributes.aColumn.array.set([180,0,100,9.2],0);g.attributes.aDetail.array.set([30,40,0,0],0);g.attributes.aColumn.needsUpdate=true;g.attributes.aDetail.needsUpdate=true;
  function snapshot(time){view.render({time:0},{head:null,portrait:false,rainTime:time,rainPalette:'matrix',bloom:false});const copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;const ctx=copy.getContext('2d');ctx.drawImage(canvas,0,0);const pixels=ctx.getImageData(0,0,copy.width,copy.height).data;let total=0,sumY=0;for(let i=0;i<pixels.length;i+=4){const energy=pixels[i+1];if(energy>15){total+=energy;sumY+=Math.floor(i/4/copy.width)*energy;}}return {total,y:sumY/(total||1)};}
  const before=snapshot(11.199),after=snapshot(11.201);view.dispose();return {before,after};
 });
 assert.ok(wrap.before.total>0&&wrap.after.total>0,'Visible trailing glyph must survive its column head wrapping');assert.ok(Math.abs(wrap.after.y-wrap.before.y)<3,'Trailing glyph must continue downward without teleporting');assert.deepEqual(errors,[]);
 console.log(JSON.stringify({passed:true,default:'matrix green',fireworkLoop:'rain clock stays monotonic',fireworkSeek:'rain clock unchanged',visibleTailWrap:wrap,errors}));
}finally{await browser.close();}
