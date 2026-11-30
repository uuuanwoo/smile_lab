import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.SMILE_PLAYWRIGHT_MODULE||'playwright');
const base=process.env.SMILE_THREE_URL||'http://localhost:4175';
const out=process.env.SMILE_THREE_OUT||'/private/tmp/three-particle-preview';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SMILE_CHROME_PATH||chromium.executablePath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:1040},deviceScaleFactor:1.5}),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('data:'))external.push(r.url());});
 await page.addInitScript(()=>{window.__contextKinds=[];const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){window.__contextKinds.push(type);return original.call(this,type,...args);};});
 await page.goto(base+'/three-preview.html?paused&t=2.15',{waitUntil:'networkidle'});await page.locator('body[data-ready=true]').waitFor();
 assert.equal(await page.locator('body').getAttribute('data-engine'),'three.js');assert.equal(await page.locator('body').getAttribute('data-three-revision'),'180');
 assert.ok((await page.evaluate(()=>window.__contextKinds.filter(t=>t==='webgl2').length))>=2);
 await page.screenshot({path:out+'/three-desktop.png',fullPage:true});
 const bloomOn=await page.locator('#fireCanvas').screenshot();await page.locator('#bloomToggle').uncheck();await page.waitForTimeout(80);const bloomOff=await page.locator('#fireCanvas').screenshot();assert.notDeepEqual(bloomOn,bloomOff,'Bloom toggle must change actual pixels');await page.locator('#bloomToggle').check();
 await page.locator('#replay').click();await page.waitForTimeout(250);const first=await page.locator('#timeValue').textContent();await page.waitForTimeout(300);assert.notEqual(await page.locator('#timeValue').textContent(),first);await page.locator('#pause').click();await page.waitForTimeout(100);const paused=await page.locator('#timeValue').textContent();await page.waitForTimeout(150);assert.equal(await page.locator('#timeValue').textContent(),paused);
 const physics=await page.evaluate(async()=>{
  const {SpatialBurst}=await import('./three-particles.mjs');const s=new SpatialBurst(),head={cx:180,cy:335,rx:65,ry:90,angle:0};for(let i=0;i<540;i++)s.advance(1/120,head);
  const values=s.pool.map(p=>p.depthVelocity);return {pool:s.pool.length,hits:s.hits,minDepthVelocity:Math.min(...values),maxDepthVelocity:Math.max(...values),finite:s.pool.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))};
 });
 assert.equal(physics.pool,960);assert.ok(physics.hits>0&&physics.finite&&physics.minDepthVelocity<0&&physics.maxDepthVelocity>0);
 const codeFire=await page.evaluate(async()=>{
  const {ThreeParticleView,SpatialBurst}=await import('./three-particles.mjs');const view=new ThreeParticleView(document.createElement('canvas'),'fire'),s=new SpatialBurst();for(let i=0;i<258;i++)s.advance(1/120);
  view.render(s,{portrait:false});const count=view.core.geometry.drawRange.count,kind=Array.from(view.core.arrays.aKind.slice(0,count)),glyphs=Array.from(view.core.arrays.aGlyph.slice(0,count)),trails=Array.from(view.trails.arrays.aKind.slice(0,view.trails.geometry.drawRange.count));s.advance(.02);view.render(s,{portrait:false});const stable=glyphs.every((v,i)=>v===view.core.arrays.aGlyph[i]);view.dispose();return {count,codeOnly:kind.every(v=>v===3),distinctGlyphs:new Set(glyphs).size,codeTrails:trails.length>0&&trails.every(v=>v===3),stable};
 });
 assert.equal(codeFire.count,960);assert.ok(codeFire.codeOnly&&codeFire.codeTrails&&codeFire.stable&&codeFire.distinctGlyphs>10);

 await page.setViewportSize({width:390,height:844});await page.locator('#freezeBurst').click();await page.waitForTimeout(80);await page.screenshot({path:out+'/three-mobile-fire.png',fullPage:true});await page.locator('button[data-scene=rain]').click();await page.waitForTimeout(80);await page.screenshot({path:out+'/three-mobile-rain.png',fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.locator('#rainPalette').selectOption('matrix');assert.equal(await page.locator('#rainPalette').inputValue(),'matrix');await page.locator('#rainPalette').selectOption('spectral');
 await page.locator('#rainToggle').click();assert.equal(await page.locator('#rainToggle').getAttribute('aria-pressed'),'false');await page.locator('#rainToggle').click();
 const matrix=await page.evaluate(async()=>{
  const {ThreeParticleView}=await import('./three-particles.mjs');const canvas=document.createElement('canvas'),v=new ThreeParticleView(canvas,'rain');
  const check=(bloom,palette='matrix')=>{v.render({time:2.15},{head:null,portrait:false,rain:1,bloom,rainPalette:palette});const copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;const ctx=copy.getContext('2d');ctx.drawImage(canvas,0,0);const data=ctx.getImageData(0,0,copy.width,copy.height).data;let green=0,pink=0,cyan=0,highlights=0,energy=0;for(let i=0;i<data.length;i+=4){energy+=data[i+1];if(data[i]>90&&data[i]>data[i+1]*1.4&&data[i+2]>data[i+1]*1.4)pink++;if(data[i+2]>90&&data[i+2]>data[i]*1.4&&data[i+1]>data[i]*1.3)cyan++;if(data[i+1]>90&&data[i+1]>data[i]*1.4&&data[i+1]>data[i+2]*1.4)green++;if(data[i+1]>225&&data[i]>130&&data[i+2]>130)highlights++;}return {green,pink,cyan,highlights,energy};};
  const off=check(false),on=check(true),spectral=check(true,'spectral'),instances=v.rain.geometry.instanceCount;v.dispose();return {off,on,spectral,instances};
 });
 assert.ok(matrix.on.green>1000&&matrix.on.highlights>10,'Matrix rain must render green code and bright leading glyphs');assert.ok(matrix.on.energy>matrix.off.energy,'Rain bloom must add visible light');assert.ok(matrix.instances>900);assert.ok(matrix.spectral.pink>100&&matrix.spectral.cyan>100,'Spectral rain must contain both magenta and cyan light');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 const report={passed:true,engine:'Three.js r180',contexts:'WebGL2',externalRequests:external,errors,bloomToggle:'changes rendered pixels',playPause:'passed',mobileOverflow:false,matrix,codeFire,physics,scope:'Headless browser visual and interaction validation; no mobile FPS or live-camera claim'};
 await writeFile(out+'/three-validation.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser.close();}
