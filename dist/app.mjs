import {loadWealthAtlas} from './wealth-art.mjs';
import {ExpressionEngine,normalizeConfig} from './engine.mjs';
import {APP_DEFAULTS} from './default-settings.mjs';
import {normalizePhysics,mapVideoPoint,headFromLandmarks,HeadTracker,SparkSystem} from './physics.mjs';
import {ParticleArt,RenderBudget} from './particle-art.mjs';
import {loadPop,POP_KEY,popParticleLimit,popBurstTargets} from './pop-config.mjs';
import {EffectInspector,previewDuration,inspectionTime} from './effect-inspector.mjs';
import {mountParameterPanel,normalizeEditablePop,readSavedLooks,selectEditableLook} from './parameter-panel.mjs';
import {mountThresholdTrack} from './threshold-controls.mjs';

const $=id=>document.getElementById(id);
const video=$('video'),stage=$('stage'),overlay=$('overlay'),ctx=overlay.getContext('2d');
const visualStyle='pop';
try{localStorage.setItem('smile-lab-visual-style-v1',visualStyle);}catch{}
await loadWealthAtlas();
const particleArt=new ParticleArt(visualStyle),vfxBudget=new RenderBudget();
const savedLooks=readSavedLooks(),lastPop=normalizeEditablePop(loadPop(),savedLooks);
let popConfig=selectEditableLook(lastPop,'wealth',savedLooks);particleArt.setPopConfig(popConfig);
const vfxReadout=document.createElement("div");vfxReadout.className="stage-note";vfxReadout.id="vfxPerf";vfxReadout.textContent="VFX 运行后显示开销统计";$('vfxSlot').append(vfxReadout);
const chart=$('signalChart'),chartCtx=chart.getContext('2d');
let config=normalizeConfig(APP_DEFAULTS.expression);
try {
  config=normalizeConfig({...APP_DEFAULTS.expression,...JSON.parse(localStorage.getItem('smile-lab-config-v1')||'{}')});
} catch {}
const engine=new ExpressionEngine(config);
let detector=null,stream=null,running=false,starting=false,runId=0,lastVideoTime=-1,lastInference=0;
let current={state:'unknown',signals:null,armed:true,candidate:null},landmarks=null;
let history=[];
let lastInferCost=0,inferTicks=[],renderTicks=[],lastUI=0,lastCanvasWidth=0,lastCanvasHeight=0;
let delegate='GPU',lastFrameTime=null;
let parameterPanel=null;
const headTracker=new HeadTracker(),sparks=new SparkSystem();
const inspector=new EffectInspector(sparks);
let previewPlaying=false;
let previewDirty=true,pausedAt=0,pendingSeek=null,seekFrame=null;
sparks.setStyle(visualStyle);
sparks.setPopConfig(popConfig);
window.addEventListener('storage',event=>{if(event.key===POP_KEY){applyPopChange(normalizeEditablePop(loadPop(),readSavedLooks()));syncParameterPanel();}});

let physicsConfig=normalizePhysics(APP_DEFAULTS.physics),manualBursts=0,expressionBursts=0;
try{physicsConfig=normalizePhysics({...APP_DEFAULTS.physics,...JSON.parse(localStorage.getItem('smile-lab-physics-v1')||'{}')});}catch{}
for(const key of ['restitution','amount']){
  $('physics-'+key).value=physicsConfig[key];
  $('physics-'+key).oninput=event=>{
    if(key==='restitution'&&visualStyle==='pop'){popConfig={...popConfig,bounce:Number(event.target.value)};sparks.setPopConfig(popConfig);particleArt.setPopConfig(popConfig);try{localStorage.setItem(POP_KEY,JSON.stringify(popConfig));}catch{}syncPhysics();syncParameterPanel();refreshInspection();return;}
    physicsConfig=normalizePhysics({...physicsConfig,[key]:Number(event.target.value)});
    try{localStorage.setItem('smile-lab-physics-v1',JSON.stringify(physicsConfig));}catch{}
    syncPhysics();refreshInspection();
  };
}
function syncPhysics(){
  const bounce=visualStyle==='pop'?popConfig.bounce:physicsConfig.restitution;
  $('physics-restitution').value=bounce;$('physics-restitution-value').value=bounce.toFixed(2);
  $('physics-amount').min=60;
  $('physics-amount').max=visualStyle==='pop'?popParticleLimit(popConfig):180;
  $('physics-amount').step=visualStyle==='pop'?1:10;
  $('physics-amount').value=effectiveAmount();$('physics-amount-value').value=effectiveAmount()+' 颗';
}
function effectiveAmount(){return visualStyle==='pop'?Math.min(physicsConfig.amount,popConfig.look==='petal'?112:72):physicsConfig.amount;}
function clearPhysics(){previewPlaying=false;sparks.clear();headTracker.reset();particleArt.reset();inspector.reset();if(seekFrame!==null){cancelAnimationFrame(seekFrame);seekFrame=null;}pendingSeek=null;previewDirty=true;manualBursts=0;expressionBursts=0;lastFrameTime=null;}
function resetHead(){headTracker.reset();sparks.clear();}
function testBurst(){
  if(document.hidden)return;
  if(inspector.paused){inspectScene('burst');return;}
  if(!running||!headTracker.pose)return;
  spawnBurst('manual');renderUI(performance.now(),true);
}
$('testBurst').onclick=testBurst;
$('clearSparks').onclick=()=>{previewPlaying=false;sparks.clear();inspector.hasBurst=false;previewDirty=true;renderUI(performance.now(),true);};
$('collisionEnabled').checked=true;
$('collisionEnabled').onchange=()=>{refreshInspection();renderUI(performance.now(),true);};
syncPhysics();
const sliderSpecs=[
  {key:'hold',label:'持续确认时间',min:80,max:600,step:20,unit:' ms',ends:['响应更快','更稳定']},
  {key:'smoothing',label:'信号平滑时间',min:0,max:300,step:10,unit:' ms',ends:['更灵敏','更平稳']},
  {key:'cooldown',label:'烟花触发冷却',min:500,max:3000,step:100,unit:' ms',ends:['更密集','更克制']}
];
for(const spec of sliderSpecs){
  const field=document.createElement('div');field.className='slider-field';
  field.innerHTML=`<div class="slider-label"><label for="param-${spec.key}"><i class="${spec.color||''}"></i>${spec.label}</label><output id="value-${spec.key}" for="param-${spec.key}"></output></div><input type="range" id="param-${spec.key}" min="${spec.min}" max="${spec.max}" step="${spec.step}" value="${config[spec.key]}"><div class="slider-extents"><span>${spec.ends[0]}</span><span>${spec.ends[1]}</span></div>`;
  $('advancedSliders').append(field);
  $(`param-${spec.key}`).addEventListener('input',event=>{
    config=normalizeConfig({...config,[spec.key]:Number(event.target.value)});
    applyConfig();
  });
}
const thresholdTracks=[['smileThresholdTrack',['smile','laugh']],['jawThresholdTrack',['jaw']]].map(([id,keys])=>mountThresholdTrack({track:$(id),keys,getConfig:()=>config,onChange:next=>{config=next;applyConfig();}}));

function applyConfig(){
  engine.configure(config);current={state:'unknown',signals:current.signals,armed:true};
  try{localStorage.setItem('smile-lab-config-v1',JSON.stringify(config));}catch{}
  syncConfig();renderUI(performance.now(),true);
}
function syncConfig(){
  for(const spec of sliderSpecs){
    $(`param-${spec.key}`).value=config[spec.key];
    $(`value-${spec.key}`).value=spec.unit?config[spec.key]+spec.unit:config[spec.key].toFixed(2);
  }
  thresholdTracks.forEach(track=>track.sync(config));
  $('formula').textContent=`大笑：笑容 ≥ ${config.laugh.toFixed(2)}，且张嘴 ≥ ${config.jaw.toFixed(2)}；闭嘴强笑容可在笑容 ≥ ${Math.min(.98,config.laugh+.14).toFixed(2)} 时触发。`;
  updateControls();
}
function updateControls(){
  $('cameraToggle').setAttribute('aria-pressed',String(running));
  $('cameraToggle').setAttribute('aria-busy',String(starting));
  $('cameraToggle').dataset.running=String(running||starting);
  $('cameraToggle').querySelector('span').textContent=starting?'取消启动':running?'关闭镜头':'开启摄像头';
  $('testBurst').disabled=(!inspector.paused&&(!running||!headTracker.pose))||document.hidden;
  $('pausePreview').textContent=previewPlaying&&!inspector.paused?'暂停':'播放';
  $('pausePreview').setAttribute('aria-pressed',String(previewPlaying&&!inspector.paused));
  $('inspectTargets').setAttribute('aria-pressed',String(inspector.paused&&inspector.editing));
  $('burstTargets').hidden=!inspector.paused||!inspector.editing;
  $('previewTimeline').max=previewDuration(popConfig);
  const time=Math.min(previewDuration(popConfig),pendingSeek??inspector.time);
  $('previewTimeline').value=time;$('previewTime').value=time.toFixed(2)+' s';
  updateBurstHandles();
  $('clearSparks').disabled=!sparks.active&&!sparks.rockets.some(r=>r.alive);
}
$('resetConfig').onclick=()=>{config=normalizeConfig(APP_DEFAULTS.expression);applyConfig();};
$('mirror').onchange=()=>{video.style.transform=$('mirror').checked?'scaleX(-1)':'none';if(inspector.paused)refreshInspection();else resetHead();};
for(const id of ['showLandmarks','showCollider'])$(id).onchange=()=>{previewDirty=true;};

function syncParameterPanel(){
  $('popControls').hidden=visualStyle!=='pop';
  $('popCollisionControls').hidden=visualStyle!=='pop';
  parameterPanel?.sync(popConfig);
}
parameterPanel=mountParameterPanel({
  root:$('popControls'),collisionRoot:$('popCollisionControls'),initial:popConfig,
  getHead:()=>inspector.paused?inspectionHead():headTracker.pose||headTracker.target,
  onInspect:inspectScene,
  onChange:applyPopChange
});
syncParameterPanel();

function inspectionHead(){
  if(landmarks)return headFromLandmarks(landmarks,viewport());
  return inspector.headAt(stage.clientWidth,stage.clientHeight);
}
function pausePreview(){
  previewPlaying=false;
  if(inspector.paused){updateControls();return;}
  inspector.pause(headTracker.pose||headTracker.target,stage.clientWidth,stage.clientHeight);
  pausedAt=lastInference||performance.now();if(running)video.pause();
  previewDirty=true;updateControls();
}
function resumePreview(){
  inspector.resume();headTracker.reset();engine.reset();current={state:'unknown',signals:null,armed:true};
  lastFrameTime=null;lastInference=0;lastVideoTime=-1;pendingSeek=null;
  if(seekFrame!==null){cancelAnimationFrame(seekFrame);seekFrame=null;}
  if(running)video.play().catch(error=>{stopCamera();showError(cameraError(error));});
  previewDirty=true;updateControls();
}
function seekInspection(time){
  pausePreview();
  inspector.seek(time,popConfig,{width:stage.clientWidth,height:stage.clientHeight,head:inspectionHead(),amount:effectiveAmount(),enabled:$('collisionEnabled').checked});
  previewDirty=true;updateControls();
}
function refreshInspection(){
  previewDirty=true;if(!inspector.paused||!inspector.hasBurst&&pendingSeek===null)return;
  pendingSeek=Math.min(previewDuration(popConfig),pendingSeek??inspector.time);
  if(seekFrame!==null)return;
  seekFrame=requestAnimationFrame(()=>{seekFrame=null;const time=pendingSeek;pendingSeek=null;if(inspector.paused)seekInspection(time);});
}
function inspectScene(mode){
  if(mode==='targets'&&inspector.paused&&inspector.editing)return;
  pausePreview();inspector.editing=mode==='targets';
  seekInspection(inspectionTime(popConfig,mode));
}
function applyPopChange(next,change={}){
  popConfig=next;particleArt.setPopConfig(popConfig);sparks.setPopConfig(popConfig);syncPhysics();
  // Surface-only edits redraw the same frozen particles without changing time.
  if(['points','inner','rounding','ink','outlineWidth','rainToken','burstToken','wealthTokens','hitSize','hitLife','trail'].includes(change.key))previewDirty=true;
  else refreshInspection();
}
function updateBurstHandles(){
  if(!inspector.paused||!inspector.editing)return;
  const targets=popBurstTargets(popConfig,stage.clientWidth,stage.clientHeight,inspectionHead());
  for(const button of $('burstTargets').children){const target=targets[Number(button.dataset.burst)-1];button.style.left=target.x/stage.clientWidth*100+'%';button.style.top=target.y/stage.clientHeight*100+'%';}
}
function launchPreviewBurst(){
  sparks.clear();sparks.launch(stage.clientWidth,stage.clientHeight,headTracker.pose||inspectionHead(),effectiveAmount());inspector.noteLaunch();previewDirty=true;
}
$('pausePreview').onclick=()=>{
  if(previewPlaying&&!inspector.paused){pausePreview();return;}
  const replay=!inspector.paused||!inspector.hasBurst||inspector.time>=previewDuration(popConfig);
  resumePreview();previewPlaying=true;if(replay)launchPreviewBurst();updateControls();
};
$('inspectTargets').onclick=()=>inspectScene('targets');
$('inspectMaterial').onclick=()=>{inspectScene('burst');const detail=$('pop-outlineWidth');detail.closest('details').open=true;detail.scrollIntoView({block:'nearest'});};
$('previewTimeline').oninput=()=>{const time=Number($('previewTimeline').value);pausePreview();pendingSeek=time;refreshInspection();};
$('clearScreen').onchange=()=>{
  $('liveInterface').src=$('clearScreen').checked?'./assets/live-ui-clear.svg':'./assets/live-ui.svg';
};
for(const handle of $('burstTargets').children){
  let drag=null;
  handle.onpointerdown=event=>{event.preventDefault();const rect=stage.getBoundingClientRect(),index=Number(handle.dataset.burst),target=popBurstTargets(popConfig,rect.width,rect.height,inspectionHead())[index-1];drag={id:event.pointerId,dx:(event.clientX-rect.left-target.x)/rect.width,dy:(event.clientY-rect.top-target.y)/rect.height};handle.setPointerCapture(event.pointerId);};
  handle.onpointermove=event=>{if(!drag||drag.id!==event.pointerId)return;const rect=stage.getBoundingClientRect();parameterPanel.moveBurst(Number(handle.dataset.burst),(event.clientX-rect.left)/rect.width-drag.dx,(event.clientY-rect.top)/rect.height-drag.dy);};
  const end=event=>{if(drag?.id===event.pointerId)drag=null;};handle.onpointerup=end;handle.onpointercancel=end;
  handle.onkeydown=event=>{const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},direction=directions[event.key];if(!direction)return;event.preventDefault();const index=Number(handle.dataset.burst),step=event.shiftKey?.025:.005,target=popBurstTargets(popConfig,stage.clientWidth,stage.clientHeight,inspectionHead())[index-1];parameterPanel.moveBurst(index,target.x/stage.clientWidth+direction[0]*step,target.y/stage.clientHeight+direction[1]*step);};
}

// Native disclosure state uses the same + / − icon in both sidebars.
for(const details of document.querySelectorAll('details.advanced,details.param-group')){
  const icon=details.querySelector(':scope > summary > span');
  if(!icon)continue;
  icon.className='disclosure-icon';icon.setAttribute('aria-hidden','true');
  const sync=()=>{icon.textContent=details.open?'−':'+';};
  details.addEventListener('toggle',sync);sync();
}

function cameraError(error){
  const messages={NotAllowedError:'摄像头权限未开启。请在浏览器地址栏的网站设置中允许摄像头，再点击重试。',NotFoundError:'没有找到摄像头。请连接摄像头后重试。',NotReadableError:'摄像头暂时不可用，可能正被其他应用占用。关闭占用后重试。',SecurityError:'浏览器限制了摄像头访问。请在 HTTPS 页面或电脑 localhost 打开。'};
  return messages[error.name]||`启动失败：${error.message||'无法加载识别模型'}。请检查连接并重试。`;
}
async function startCamera(){
  if(starting||running)return;
  const id=++runId;starting=true;$('cameraError').hidden=true;
  updateControls();
  let acquired=null;
  try{
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){const e=new Error('请通过 HTTPS 或 localhost 访问');e.name='SecurityError';throw e;}
    acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:720},height:{ideal:1280}},audio:false});
    if(id!==runId){acquired.getTracks().forEach(t=>t.stop());return;}
    stream=acquired;video.srcObject=stream;await video.play();
    if(!detector){
      const {FaceLandmarker,FilesetResolver}=await import('./vendor/vision_bundle.mjs');
      const files=await FilesetResolver.forVisionTasks(new URL('./vendor/wasm',import.meta.url).href);
      const options={baseOptions:{modelAssetPath:new URL('./vendor/face_landmarker.task',import.meta.url).href,delegate:'GPU'},runningMode:'VIDEO',numFaces:1,outputFaceBlendshapes:true,minFaceDetectionConfidence:.6,minFacePresenceConfidence:.6,minTrackingConfidence:.6};
      try{detector=await FaceLandmarker.createFromOptions(files,options);delegate='GPU';}
      catch(gpuError){console.warn('GPU delegate unavailable; trying CPU.',gpuError);options.baseOptions.delegate='CPU';detector=await FaceLandmarker.createFromOptions(files,options);delegate='CPU';}
    }
    if(id!==runId){acquired.getTracks().forEach(t=>t.stop());return;}
    starting=false;running=true;lastVideoTime=-1;lastInference=0;
    engine.reset();current={state:'unknown',signals:null,armed:true};history=[];inferTicks=[];
    clearPhysics();
    const track=stream.getVideoTracks()[0];track.addEventListener('ended',()=>{if(id===runId){stopCamera();showError('摄像头连接已中断，请重新开启。');}},{once:true});
    updateControls();
  }catch(error){
    acquired?.getTracks().forEach(t=>t.stop());
    if(id!==runId)return;
    stopCamera();showError(cameraError(error));
  }finally{if(id===runId){starting=false;updateControls();}}
}
function showError(message){$('cameraError').textContent=message;$('cameraError').hidden=false;}
function stopCamera(){
  ++runId;running=false;starting=false;
  stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
  engine.reset();current={state:'unknown',signals:null,armed:true};landmarks=null;history=[];inferTicks=[];clearPhysics();
  updateControls();renderUI(performance.now(),true);
}
$('cameraToggle').onclick=()=>{if(running||starting)stopCamera();else startCamera();};

function validLandmarks(points){
  if(!points||points.length<455)return false;
  const nose=mapPoint(points[1]);const w=stage.clientWidth,h=stage.clientHeight;
  // A tracked face outside the visible portrait crop must not trigger effects.
  return Number.isFinite(nose.x)&&Number.isFinite(nose.y)&&nose.x>w*.03&&nose.x<w*.97&&nose.y>h*.06&&nose.y<h*.88;
}
function infer(now){
  if(!running||inspector.paused||document.hidden||video.readyState<2||video.currentTime===lastVideoTime||now-lastInference<50)return;
  lastInference=now;lastVideoTime=video.currentTime;
  try{
    const before=performance.now();const result=detector.detectForVideo(video,now);lastInferCost=performance.now()-before;
    landmarks=result.faceLandmarks?.[0]||null;
    let raw=null;
    if(validLandmarks(landmarks)){
      const shapes=Object.fromEntries((result.faceBlendshapes?.[0]?.categories||[]).map(x=>[x.categoryName,x.score]));
      if(['mouthSmileLeft','mouthSmileRight','jawOpen'].every(k=>Number.isFinite(shapes[k])))raw={smile:(shapes.mouthSmileLeft+shapes.mouthSmileRight)/2,jaw:shapes.jawOpen};
    }
    current=engine.update(raw,now);inferTicks.push(now);
    headTracker.observe(raw?headFromLandmarks(landmarks,viewport()):null,now);
    if(current.burst)spawnBurst('expression');
    history.push({t:now,...(current.signals||{smile:null,jaw:null})});
    while(history.length&&history[0].t<now-8000)history.shift();
  }catch(error){console.error('Face inference failed',error);stopCamera();showError('识别运行中断。请重新开启摄像头；仍失败时尝试更新浏览器。');}
}
function mapPoint(point){
  return mapVideoPoint(point,viewport());
}
function viewport(){
  return {width:stage.clientWidth,height:stage.clientHeight,videoWidth:video.videoWidth,videoHeight:video.videoHeight,mirror:$('mirror').checked};
}
function spawnBurst(source){
  const head=headTracker.pose||headTracker.target;
  if(!head)return;
  previewPlaying=false;
  sparks.launch(stage.clientWidth,stage.clientHeight,head,effectiveAmount());inspector.noteLaunch();
  if(source==='manual')manualBursts++;else expressionBursts++;
}
function fitCanvas(canvas,context,w,h){
  const dpr=Math.min(window.devicePixelRatio||1,vfxBudget.dpr);
  const px=Math.max(1,Math.round(w*dpr)),py=Math.max(1,Math.round(h*dpr));
  if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
  context.setTransform(dpr,0,0,dpr,0,0);
}
function drawStage(now,dt){
  const vfxStart=performance.now();particleArt.detail=vfxBudget.low?0:1;
  const w=stage.clientWidth,h=stage.clientHeight;
  const resized=w!==lastCanvasWidth||h!==lastCanvasHeight;
  if(resized){
    if(inspector.paused&&inspector.hasBurst)seekInspection(inspector.time);else if(!inspector.paused){resetHead();if(previewPlaying)launchPreviewBurst();}
    lastCanvasWidth=w;lastCanvasHeight=h;previewDirty=true;
  }
  if(document.hidden||inspector.paused&&!previewDirty)return;
  fitCanvas(overlay,ctx,w,h);ctx.clearRect(0,0,w,h);
  // Manual playback runs once, then leaves the live camera and recognition active.
  if(previewPlaying&&!inspector.paused&&inspector.time>=previewDuration(popConfig)){
    previewPlaying=false;inspector.time=previewDuration(popConfig);updateControls();
  }
  if(!running&&!inspector.paused&&!previewPlaying)return;
  const head=inspector.paused?inspectionHead():null;
  const motion=inspector.paused?{from:head,to:head,continuous:true}:headTracker.advance(now,dt);
  if(!inspector.paused){sparks.advance(dt,w,h,motion,{enabled:$('collisionEnabled').checked,restitution:visualStyle==='pop'?popConfig.bounce:physicsConfig.restitution});inspector.tick(dt);}
  const rain=current.state==='smile'?.64+.36*Math.min(1,Math.max(0,((current.signals?.smile||0)-config.smile)/Math.max(.01,config.laugh-config.smile))):0;
  particleArt.draw(ctx,w,h,inspector.paused?0:dt,sparks,{rain,head:motion.to});
  if($('showCollider').checked&&motion.to){
    const head=motion.to;ctx.save();ctx.translate(head.cx,head.cy);ctx.rotate(head.angle);
    ctx.strokeStyle=$('collisionEnabled').checked?'#c7f685b0':'#ffffff66';ctx.fillStyle='#c7f68506';ctx.lineWidth=1;ctx.setLineDash([5,5]);
    ctx.beginPath();ctx.ellipse(0,0,head.rx,head.ry,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.moveTo(-5,-head.ry);ctx.lineTo(5,-head.ry);ctx.moveTo(0,-head.ry-5);ctx.lineTo(0,-head.ry+5);ctx.stroke();ctx.restore();
  }
  if($('showLandmarks').checked&&landmarks){
    const oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
    ctx.lineWidth=1;ctx.strokeStyle='#c7f685aa';ctx.beginPath();
    oval.forEach((index,i)=>{const p=mapPoint(landmarks[index]);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);});ctx.closePath();ctx.stroke();
    ctx.fillStyle='#d6ffae';for(const index of [1,33,263,61,291,13,14,152,10]){const p=mapPoint(landmarks[index]);ctx.beginPath();ctx.arc(p.x,p.y,2,0,Math.PI*2);ctx.fill();}
  }
  previewDirty=false;if(running&&!inspector.paused)vfxBudget.record(performance.now()-vfxStart);
}
function drawChart(now){
  const w=chart.clientWidth,h=chart.clientHeight;fitCanvas(chart,chartCtx,w,h);chartCtx.clearRect(0,0,w,h);
  chartCtx.lineWidth=.5;chartCtx.strokeStyle='#ffffff12';for(const f of [.25,.5,.75]){chartCtx.beginPath();chartCtx.moveTo(0,h*f);chartCtx.lineTo(w,h*f);chartCtx.stroke();}
  chartCtx.setLineDash([2,4]);chartCtx.strokeStyle='#f5c5ec66';chartCtx.beginPath();chartCtx.moveTo(0,h*(1-config.smile));chartCtx.lineTo(w,h*(1-config.smile));chartCtx.stroke();chartCtx.setLineDash([]);
  for(const [key,color] of [['smile','#f5c5ec'],['jaw','#bdbbff']]){
    chartCtx.strokeStyle=color;chartCtx.lineWidth=1.5;chartCtx.beginPath();let pen=false;
    for(const row of history){const v=row[key];if(v===null){pen=false;continue;}const x=w-(now-row.t)/8000*w,y=h-v*(h-3)-1;pen?chartCtx.lineTo(x,y):chartCtx.moveTo(x,y);pen=true;}
    chartCtx.stroke();
  }
}
function renderUI(now,force=false){
  if(!force&&now-lastUI<100)return;lastUI=now;
  stage.dataset.state=current.state;
  document.querySelectorAll('[data-label]').forEach(el=>el.classList.toggle('active',el.dataset.label===current.state));
  const hasSignals=running&&Boolean(current.signals);
  for(const key of ['smile','jaw']){$(`${key}Value`).value=hasSignals?current.signals[key].toFixed(2):'—';$(`${key}Bar`).style.width=hasSignals?current.signals[key]*100+'%':'0%';}
  let hint='开启镜头后，在这里观察识别结果。';
  if(inspector.paused)hint='预览已暂停，可调整参数或拖动时间轴；点击播放继续演示。';
  else if(running){
    if(document.hidden)hint='页面已暂停，返回后继续识别。';
    else if(current.state==='unknown')hint=current.signals?'正在确认表情，请稍作保持。':'请正面入镜，让面部位于竖屏中央。';
    else if(current.state==='neutral')hint='尚未检测到明确笑容，试着自然微笑。';
    else if(current.state==='smile')hint='微笑已识别，雨的触发反馈正在播放。';
    else hint=current.armed?'大笑已识别。':'大笑已识别；放松后可重新触发。';
  }
  $('stateHint').textContent=hint;
  inferTicks=inferTicks.filter(t=>now-t<1000);renderTicks=renderTicks.filter(t=>now-t<1000);
  $('inferRate').textContent=running&&!inspector.paused?inferTicks.length:'—';$('inferTime').textContent=running&&!inspector.paused&&inferTicks.length?lastInferCost.toFixed(0):'—';$('renderRate').textContent=running&&!inspector.paused?renderTicks.length:'—';
  const tracked=running&&headTracker.pose&&!document.hidden;
  $('headStatus').textContent=tracked?($('collisionEnabled').checked?'头部已跟随 · 碰撞开启':'头部已跟随 · 碰撞关闭'):'等待清晰人脸';
  $('headStatus').classList.toggle('tracked',Boolean(tracked));
  $('particleCount').textContent=sparks.active;vfxReadout.textContent=vfxBudget.frames>=60?vfxBudget.label():'VFX 采样中 · 不含人脸推理耗时';
  $('collisionCount').textContent=sparks.hits;
  $('collisionHint').textContent=!tracked?'开启镜头并正面入镜后，可发射测试烟花。':sparks.rockets.some(r=>r.alive)?'烟花正在从两侧升空…':sparks.active?'轻轻移动头部，观察星火的反弹与偏转。':'点击「测试烟花」，或用一次大笑点亮星火。';
  updateControls();
  drawChart(inspector.paused?pausedAt:now);
}
document.addEventListener('visibilitychange',()=>{
  if(inspector.paused){lastFrameTime=null;updateControls();return;}
  engine.reset();current={state:'unknown',signals:null,armed:true};landmarks=null;resetHead();lastFrameTime=null;lastVideoTime=-1;
  updateControls();renderUI(performance.now(),true);
});
window.addEventListener('pagehide',()=>{stopCamera();detector?.close();detector=null;});
function frame(now){
  const dt=lastFrameTime===null?1/60:Math.min(.05,Math.max(0,(now-lastFrameTime)/1000));lastFrameTime=now;
  infer(now);
  if(running&&!inspector.paused&&now-lastInference>350&&!document.hidden){current=engine.update(null,now);landmarks=null;headTracker.reset();}
  if(running&&!inspector.paused)renderTicks.push(now);
  drawStage(now,dt);renderUI(now);
  requestAnimationFrame(frame);
}
syncConfig();renderUI(performance.now(),true);requestAnimationFrame(frame);
