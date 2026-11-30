// Historical browser fixture for the early calibration UI; excluded from npm test.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,readFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.SMILE_PLAYWRIGHT_MODULE||'playwright');
const out='/private/tmp/smile-lab-physics-qa';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:chromium.executablePath(),args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const context=await browser.newContext({viewport:{width:1440,height:1100},permissions:['camera'],acceptDownloads:true});
 // Synthetic detector data exercises UI/physics wiring only. The separate
 // browser-smoke test loads the real model; no mock is shipped in the app.
 await context.route('**/vendor/vision_bundle.mjs',route=>route.fulfill({contentType:'text/javascript',body:`
 export class FilesetResolver {static async forVisionTasks(){return {};}}
 export class FaceLandmarker {
  static async createFromOptions(){return new FaceLandmarker();}
  close(){}
  detectForVideo(){
   const f=globalThis.__smileFixture||{face:false};if(!f.face)return {faceLandmarks:[],faceBlendshapes:[]};
   const x=f.x??.5,angle=f.angle??0,c=Math.cos(angle),s=Math.sin(angle);
   const point=(dx,dy)=>({x:x+dx*c-dy*s,y:.48+dx*s+dy*c,z:0});
   const points=Array.from({length:478},()=>point(0,0));
   points[10]=point(0,-.15);points[152]=point(0,.15);points[234]=point(-.13,0);points[454]=point(.13,0);points[1]=point(0,0);
   return {faceLandmarks:[points],faceBlendshapes:[{categories:[{categoryName:'mouthSmileLeft',score:f.smile??.05},{categoryName:'mouthSmileRight',score:f.smile??.05},{categoryName:'jawOpen',score:f.jaw??.02}]}]};
  }
 }`}));
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.SMILE_TEST_URL||'http://localhost:4173';await page.goto(base,{waitUntil:'networkidle'});
 await page.locator('#param-smile').fill('0.43');await page.reload();assert.equal(await page.locator('#param-smile').inputValue(),'0.43');
 await page.locator('#startCamera').click();await page.waitForFunction(()=>document.getElementById('emptyStage').hidden);
 assert.ok(await page.locator('#testBurst').isDisabled());
 await page.evaluate(()=>globalThis.__smileFixture={face:true,smile:.05,jaw:.02});
 await page.waitForFunction(()=>!document.getElementById('testBurst').disabled);
 assert.ok(await page.locator('#testBurstOnStage').isEnabled());
 await page.locator('#testBurstOnStage').click();
 await page.waitForFunction(()=>Number(document.getElementById('collisionCount').textContent)>0,null,{timeout:10000});
 const firstHits=Number(await page.locator('#collisionCount').textContent());assert.ok(firstHits>0);
 await page.locator('#stage').screenshot({path:out+'/synthetic-head-collision.png'});
 // Lose the face: no stale head remains to generate more contacts.
 await page.evaluate(()=>globalThis.__smileFixture.face=false);
 await page.waitForFunction(()=>document.getElementById('headStatus').textContent==='等待清晰人脸');
 const hitsBeforeLoss=await page.locator('#collisionCount').textContent();
 await page.waitForTimeout(400);assert.equal(await page.locator('#collisionCount').textContent(),hitsBeforeLoss);assert.ok(await page.locator('#testBurst').isDisabled());
 await page.evaluate(()=>globalThis.__smileFixture={face:true,smile:.05,jaw:.02});await page.waitForFunction(()=>!document.getElementById('testBurst').disabled);
 await page.locator('#clearSparks').click();await page.locator('#collisionEnabled').uncheck();
 await page.locator('#testBurst').click();await page.waitForTimeout(1800);assert.equal(await page.locator('#collisionCount').textContent(),'0');
 await page.locator('#clearSparks').click();await page.locator('#collisionEnabled').check();
 await page.locator('#showCollider').uncheck();assert.equal(await page.locator('#param-smile').inputValue(),'0.43');
 // The real expression state machine now drives the actual particle simulation.
 await page.evaluate(()=>globalThis.__smileFixture={face:true,smile:.93,jaw:.42});
 await page.waitForFunction(()=>document.getElementById('burstIndicator').classList.contains('active'));
 await page.waitForFunction(()=>Number(document.getElementById('particleCount').textContent)>0);
 await page.locator('[data-expected="laugh"]').click();await page.locator('#recordTrial').click();
 await page.waitForFunction(()=>document.getElementById('sampleCount').textContent==='01',null,{timeout:10000});
 const downloading=page.waitForEvent('download');await page.locator('#exportReport').click();const download=await downloading;await download.saveAs(out+'/report.json');
 const report=JSON.parse(await readFile(out+'/report.json','utf8'));
 assert.equal(report.physics.expressionBursts,1);assert.equal(report.physics.manualBursts,2);
 assert.equal(report.currentConfig.smile,.43);assert.equal(report.trials[0].majority,'laugh');assert.equal(report.trials[0].physicsConfig.amount,120);
 await page.setViewportSize({width:390,height:844});await page.locator('#showCollider').check();
 await page.evaluate(()=>globalThis.__smileFixture={face:true,smile:.05,jaw:.02,angle:.12});
 await page.waitForFunction(()=>!document.getElementById('testBurst').disabled);
 await page.locator('#testBurst').click();
 await page.waitForFunction(()=>Number(document.getElementById('collisionCount').textContent)>0,null,{timeout:10000});
 const size=await page.locator('#stage').boundingBox();assert.ok(Math.abs(size.width/size.height-9/16)<.002);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:out+'/mobile.png',fullPage:true});
 await page.locator('#mirror').uncheck();await page.waitForTimeout(200);assert.equal(await page.locator('#particleCount').textContent(),'0');
 await page.locator('#stopCamera').click();assert.ok(await page.locator('#testBurst').isDisabled());
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({passed:true,detector:'synthetic landmarks only; no camera accuracy claim',firstHits,checks:['manual contact','no ghost head after loss','collision off','expression-triggered burst only once','recognition parameters preserved','mobile 9:16','mirror reset'],screenshots:out},null,2));
 await context.close();
}finally{await browser.close();}
