import {DIGITAL_TIMING,DIGITAL_CAPACITY} from './digital-particles.mjs';
import {ThreeParticleView,SpatialBurst,THREE_REVISION} from './three-particles.mjs';
import {RenderBudget} from './particle-art.mjs';
function startPreview(){
const $=id=>document.getElementById(id),system=new SpatialBurst(),budget=new RenderBudget();
const width=360,height=640,scenes=['rain','fire'].map(kind=>({kind,canvas:$(kind+'Canvas'),view:new ThreeParticleView($(kind+'Canvas'),kind)}));
const params=new URLSearchParams(location.search);
let paused=params.has('paused')||matchMedia('(prefers-reduced-motion: reduce)').matches,last=null,dirty=true,raining=true,rainLevel=1,manual=null;
let previousHead=null,lastHits=0,impactUntil=0,inspecting=false,rainTime=0;
function headAt(t){return $('portraitToggle').checked?{cx:manual?.x??180+Math.sin(t*.7)*9,cy:manual?.y??410,rx:55,ry:79,angle:manual?0:Math.sin(t*.8)*.04}:null;}
function advance(dt){const head=headAt(rainTime);system.advance(dt,head,previousHead);previousHead=head;}
function reset(){system.reset();previousHead=headAt(rainTime);lastHits=0;impactUntil=0;last=null;dirty=true;}
function seek(t){reset();const target=Math.max(0,Math.min(DIGITAL_TIMING.end,t));while(system.time+1/120<target)advance(1/120);if(target>system.time)advance(target-system.time);dirty=true;}
function transport(){$('pause').textContent=paused?'播放':'暂停';$('status').textContent=inspecting?'纯粒子预览 · 查看升空、绽放和散落':paused?'已定格 · 拖动时间轴查看过程':'自动预览 · 移动鼠标或手指可推动示意头部';}
function freeze(t){inspecting=false;$('inspectToggle').setAttribute('aria-pressed','false');paused=true;seek(t);transport();}
$('pause').onclick=()=>{paused=!paused;last=null;transport();};
$('replay').onclick=()=>{inspecting=false;$('inspectToggle').setAttribute('aria-pressed','false');reset();paused=false;transport();};
$('inspectToggle').onclick=()=>{inspecting=!inspecting;$('inspectToggle').setAttribute('aria-pressed',String(inspecting));reset();paused=false;focus('fire');transport();};
$('freezeFlight').onclick=()=>freeze(.65);$('freezeBurst').onclick=()=>freeze(2.15);
$('timeline').oninput=()=>freeze(Number($('timeline').value));
$('rainPalette').onchange=()=>{dirty=true;const matrix=$('rainPalette').value==='matrix';document.querySelector('[data-kind=rain] .scene-title>span:last-child').textContent=matrix?'MATRIX CODE RAIN':'IRIDESCENT CODE RAIN';document.querySelector('[data-kind=rain] .stage-bottom small').textContent=matrix?'荧光绿 · 高亮字符 · 纵向数据流':'粉紫 · 冰蓝 · 白色亮芯';document.querySelector('[data-kind=rain] .scene-caption p').textContent=matrix?'白绿亮头、荧光长尾，数字与符号从头部周围落下。':'细密代码在粉紫与冰蓝之间流动，留下柔光与白色闪点。';};
$('rainToggle').onclick=()=>{raining=!raining;$('rainToggle').textContent=raining?'停止下雨':'模拟微笑';$('rainToggle').setAttribute('aria-pressed',String(raining));if(paused){rainLevel=raining?1:0;dirty=true;}};
for(const id of ['portraitToggle','colliderToggle','bloomToggle'])$(id).onchange=()=>{seek(system.time);dirty=true;};
function focus(kind){document.body.dataset.scene=kind;document.querySelectorAll('[data-scene]').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.dataset.scene===kind));});dirty=true;}
document.querySelectorAll('button[data-scene]').forEach(b=>b.onclick=()=>focus(b.dataset.scene));
for(const scene of scenes){scene.canvas.onpointermove=e=>{if(!$('portraitToggle').checked||e.pointerType==='touch'&&!e.buttons)return;const box=scene.canvas.getBoundingClientRect();manual={x:Math.max(70,Math.min(290,(e.clientX-box.left)/box.width*360)),y:Math.max(310,Math.min(465,(e.clientY-box.top)/box.height*640))};if(paused)previousHead=headAt(rainTime);dirty=true;};}
function draw(now){
  const dt=last===null?1/60:Math.min(.05,(now-last)/1000);last=now;
  if(!document.hidden&&(!paused||dirty)){
    const before=performance.now();if(!paused){rainTime+=dt;rainLevel+=((raining?1:0)-rainLevel)*(1-Math.exp(-dt/.28));advance(dt);if(system.time>=DIGITAL_TIMING.end){if($('loopToggle').checked)reset();else{paused=true;transport();}}}
    const head=headAt(rainTime);
    for(const scene of scenes){
      if(!scene.canvas.clientWidth)continue;
      scene.view.render(system,{head,portrait:!(inspecting&&scene.kind==='fire'),outline:$('colliderToggle').checked,rain:rainLevel,bloom:$('bloomToggle').checked,low:budget.low,rainPalette:$('rainPalette').value,rainTime});
    }
    if(system.hits>lastHits){impactUntil=now+240;lastHits=system.hits;}$('contactCue').textContent=!inspecting&&now<impactUntil?'✧ 头部反弹':'';
    const t=system.time;$('phaseBadge').textContent=t<DIGITAL_TIMING.burst?'星火升空':t<DIGITAL_TIMING.burst+DIGITAL_TIMING.delay?'第一束绽放':t<2.65?'双束绽放':system.active?'星火散落':'等待下一次大笑';
    $('timeline').value=t;$('timeValue').value=t.toFixed(2)+' s';
    if(!paused)budget.record(performance.now()-before);
    $('perf').textContent=(budget.frames>=60?`Three.js CPU P95 ${budget.stats.p95.toFixed(1)} ms · ${budget.low?'节能':'标准'}档`:'VFX 采样中')+` · ${system.active} / ${DIGITAL_CAPACITY} 粒子 · 不含人脸推理`;dirty=false;
  }
  requestAnimationFrame(draw);
}
document.addEventListener('visibilitychange',()=>{last=null;});
document.body.dataset.engine='three.js';document.body.dataset.threeRevision=THREE_REVISION;
if(params.get('scene')==='rain'||params.get('scene')==='fire')focus(params.get('scene'));
rainTime=params.has('t')?Math.max(0,Math.min(DIGITAL_TIMING.end,Number(params.get('t'))||0)):paused?2.15:0;
seek(rainTime);transport();document.body.dataset.ready='true';requestAnimationFrame(draw);
window.addEventListener('pagehide',event=>{if(!event.persisted)for(const scene of scenes)scene.view.dispose();});

}
try{startPreview();}catch(error){document.getElementById('status').textContent='Three.js 初始化失败：'+error.message+'。可点上方链接打开 Canvas 2D 版。';document.getElementById('pause').disabled=true;document.body.dataset.ready='error';console.error(error);}
