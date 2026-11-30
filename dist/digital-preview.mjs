import {DigitalArt,DigitalBurst,DIGITAL_TIMING,DIGITAL_CAPACITY} from './digital-particles.mjs';
import {RenderBudget} from './particle-art.mjs';
const $=id=>document.getElementById(id),art=new DigitalArt(),system=new DigitalBurst(),budget=new RenderBudget();
const width=360,height=640,scenes=['rain','fire'].map(kind=>({kind,canvas:$(kind+'Canvas'),ctx:$(kind+'Canvas').getContext('2d')}));
const params=new URLSearchParams(location.search);
let paused=params.has('paused')||matchMedia('(prefers-reduced-motion: reduce)').matches,last=null,dirty=true,raining=true,rainLevel=1,manual=null;
let previousHead=null,lastHits=0,impactUntil=0,inspecting=false;
function headAt(t){return $('portraitToggle').checked?{cx:manual?.x??180+Math.sin(t*.7)*9,cy:manual?.y??410,rx:55,ry:79,angle:manual?0:Math.sin(t*.8)*.04}:null;}
function advance(dt){const head=headAt(system.time+dt);system.advance(dt,head,previousHead);previousHead=head;rainLevel+=((raining?1:0)-rainLevel)*(1-Math.exp(-dt/.28));}
function reset(){system.reset();previousHead=headAt(0);lastHits=0;impactUntil=0;last=null;dirty=true;}
function seek(t){reset();const target=Math.max(0,Math.min(DIGITAL_TIMING.end,t));while(system.time+1/120<target)advance(1/120);if(target>system.time)advance(target-system.time);dirty=true;}
function transport(){$('pause').textContent=paused?'播放':'暂停';$('status').textContent=inspecting?'纯粒子预览 · 查看升空、绽放和散落':paused?'已定格 · 拖动时间轴查看过程':'自动预览 · 移动鼠标或手指可推动示意头部';}
function freeze(t){inspecting=false;$('inspectToggle').setAttribute('aria-pressed','false');paused=true;seek(t);transport();}
$('pause').onclick=()=>{paused=!paused;last=null;transport();};
$('replay').onclick=()=>{inspecting=false;$('inspectToggle').setAttribute('aria-pressed','false');reset();paused=false;transport();};
$('inspectToggle').onclick=()=>{inspecting=!inspecting;$('inspectToggle').setAttribute('aria-pressed',String(inspecting));reset();paused=false;focus('fire');transport();};
$('freezeFlight').onclick=()=>freeze(.65);$('freezeBurst').onclick=()=>freeze(2.15);
$('timeline').oninput=()=>freeze(Number($('timeline').value));
$('rainToggle').onclick=()=>{raining=!raining;$('rainToggle').textContent=raining?'停止下雨':'模拟微笑';$('rainToggle').setAttribute('aria-pressed',String(raining));if(paused){rainLevel=raining?1:0;dirty=true;}};
for(const id of ['portraitToggle','colliderToggle'])$(id).onchange=()=>{seek(system.time);dirty=true;};
function focus(kind){document.body.dataset.scene=kind;document.querySelectorAll('[data-scene]').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.dataset.scene===kind));});dirty=true;}
document.querySelectorAll('button[data-scene]').forEach(b=>b.onclick=()=>focus(b.dataset.scene));
for(const scene of scenes){scene.canvas.onpointermove=e=>{if(!$('portraitToggle').checked||e.pointerType==='touch'&&!e.buttons)return;const box=scene.canvas.getBoundingClientRect();manual={x:Math.max(70,Math.min(290,(e.clientX-box.left)/box.width*360)),y:Math.max(310,Math.min(465,(e.clientY-box.top)/box.height*640))};if(paused)previousHead=headAt(system.time);dirty=true;};}
function portrait(ctx,head){
  if(!head)return;ctx.save();ctx.translate(head.cx,head.cy);ctx.rotate(head.angle);
  const gradient=ctx.createLinearGradient(-70,-60,80,180);gradient.addColorStop(0,'#273444');gradient.addColorStop(1,'#0b101d');
  ctx.fillStyle=gradient;ctx.globalAlpha=.65;ctx.beginPath();ctx.moveTo(-150,250);ctx.lineTo(-133,145);ctx.quadraticCurveTo(-119,112,-35,99);ctx.lineTo(-28,65);ctx.lineTo(28,65);ctx.lineTo(35,99);ctx.quadraticCurveTo(119,112,133,145);ctx.lineTo(150,250);ctx.fill();
  ctx.globalAlpha=.5;ctx.beginPath();ctx.ellipse(0,0,head.rx-6,head.ry-4,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#b3d6e92e';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-31,-5);ctx.quadraticCurveTo(-22,-10,-13,-5);ctx.moveTo(13,-5);ctx.quadraticCurveTo(22,-10,31,-5);ctx.moveTo(-1,2);ctx.lineTo(-5,19);ctx.lineTo(2,21);ctx.moveTo(-17,38);ctx.quadraticCurveTo(0,48,17,38);ctx.stroke();ctx.restore();
}
function draw(now){
  const dt=last===null?1/60:Math.min(.05,(now-last)/1000);last=now;
  if(!document.hidden&&(!paused||dirty)){
    const before=performance.now();if(!paused){advance(dt);if(system.time>=DIGITAL_TIMING.end){if($('loopToggle').checked)reset();else{paused=true;transport();}}}
    const head=headAt(system.time),dpr=Math.min(devicePixelRatio||1,budget.dpr);art.detail=budget.low?0:1;
    for(const scene of scenes){
      if(!scene.canvas.clientWidth)continue;
      const w=Math.round(width*dpr),h=Math.round(height*dpr);if(scene.canvas.width!==w||scene.canvas.height!==h){scene.canvas.width=w;scene.canvas.height=h;}
      const ctx=scene.ctx;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);if(!(inspecting&&scene.kind==='fire'))portrait(ctx,head);
      if(scene.kind==='rain')art.rain(ctx,system.time,head,rainLevel);else art.fire(ctx,system);
      if(head&&$('colliderToggle').checked&&!(inspecting&&scene.kind==='fire')){ctx.save();ctx.strokeStyle='#afffea66';ctx.lineWidth=.8;ctx.setLineDash([3,5]);ctx.beginPath();ctx.ellipse(head.cx,head.cy,head.rx,head.ry,head.angle,0,Math.PI*2);ctx.stroke();ctx.restore();}
    }
    if(system.hits>lastHits){impactUntil=now+240;lastHits=system.hits;}$('contactCue').textContent=!inspecting&&now<impactUntil?'✧ 头部反弹':'';
    const t=system.time;$('phaseBadge').textContent=t<DIGITAL_TIMING.burst?'星火升空':t<DIGITAL_TIMING.burst+DIGITAL_TIMING.delay?'第一束绽放':t<2.65?'双束绽放':system.active?'星火散落':'等待下一次大笑';
    $('timeline').value=t;$('timeValue').value=t.toFixed(2)+' s';
    if(!paused)budget.record(performance.now()-before);
    $('perf').textContent=(budget.frames>=60?`VFX P95 ${budget.stats.p95.toFixed(1)} ms · ${budget.low?'节能':'标准'}档`:'VFX 采样中')+` · ${inspecting?0:system.active} / ${DIGITAL_CAPACITY} 粒子 · 不含人脸推理`;dirty=false;
  }
  requestAnimationFrame(draw);
}
document.addEventListener('visibilitychange',()=>{last=null;});
$('status').textContent='正在准备粒子…';$('pause').disabled=true;
art.ready.then(()=>{seek(params.has('t')?Number(params.get('t')):paused?2.15:0);$('pause').disabled=false;transport();document.body.dataset.ready='true';requestAnimationFrame(draw);}).catch(error=>{$('status').textContent=error.message;});
