import {VISUAL_STYLES,styleFor} from './visual-styles.mjs';
import {SparkSystem} from './physics.mjs';
import {ParticleArt,RenderBudget} from './particle-art.mjs';
import {loadPop,POP_KEY,popProfile} from './pop-config.mjs';
const $=id=>document.getElementById(id);
const scenes=['rain','fire'].map(kind=>({kind,canvas:$(kind+'Canvas'),ctx:$(kind+'Canvas').getContext('2d'),art:new ParticleArt(),budget:new RenderBudget(),system:new SparkSystem(),time:0,next:0,width:0,height:0}));
let popConfig=loadPop();
function applyPop(){for(const scene of scenes){scene.art.setPopConfig(popConfig);scene.system.setPopConfig(popConfig);}}
applyPop();
window.addEventListener('storage',event=>{if(event.key===POP_KEY){popConfig=loadPop();applyPop();selectStyle(visualStyle,false);}});
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,last=null;
let visualStyle='candy';try{visualStyle=styleFor(localStorage.getItem('smile-lab-visual-style-v1')).id;}catch{}
function selectStyle(id,autoplay=true){
 const popButton=document.querySelector('[data-style=pop]');popButton.querySelector('span').textContent=popConfig.look==='wealth'?'03 招财庆典':'03 波普庆典';popButton.querySelector('small').textContent=popConfig.look==='wealth'?'金猪 / 元宝 / 铜钱 / 钞票':'几何星聚 / 放射花火';
 const style=id==='pop'?popProfile(popConfig):styleFor(id);visualStyle=style.id;
 for(const scene of scenes){scene.art.setStyle(id);scene.system.setStyle(id);scene.budget=new RenderBudget();scene.time=0;scene.next=0;}
 document.body.dataset.style=id;
 document.querySelectorAll('button[data-style]').forEach(b=>{const active=b.dataset.style===id;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 document.querySelector('.eyebrow').textContent=style.en+' / RAIN × FIREWORKS';
 document.querySelector('.intro p').textContent='同一套视觉语言，让微笑与大笑相互呼应。';
 $('styleExplanation').textContent=style.tag+' · 共用同一性能预算与头部碰撞';
 for(const kind of ['rain','fire']){
  const scene=document.querySelector('[data-kind="'+kind+'"]');
  scene.querySelector('.scene-heading>span').textContent=kind==='rain'?'SMILE / '+style.rainName:'LAUGH / '+style.name;
  scene.querySelector('.scene-description h2').textContent=kind==='rain'?style.rainName+'，清楚地落下。':style.name+'，把开心放大。';
  scene.querySelector('.scene-description p').textContent=kind==='rain'?style.rainText:style.fireText;
  scene.querySelector('.stage-bottom>span').textContent=kind==='rain'?style.rainText:style.fireText;
  scene.querySelector('.palette small').textContent=style.en;
  scene.querySelectorAll('.palette i').forEach((dot,i)=>dot.style.background=style.colors[i]);
  scene.querySelector('canvas').setAttribute('aria-label',kind==='rain'?style.rainName+'实时效果':style.name+'烟花与头部碰撞示意');
 }
 document.querySelector('[data-scene="rain"]').textContent='微笑 · '+style.rainName;
 document.querySelector('[data-scene="fire"]').textContent='大笑 · '+style.name;
 try{localStorage.setItem('smile-lab-visual-style-v1',id);}catch{}
 if(autoplay)paused=false;updateStatus();
}
document.querySelectorAll('button[data-style]').forEach(b=>b.onclick=()=>selectStyle(b.dataset.style));

function updateStatus(){
  $('pause').textContent=paused?'播放动效':'暂停动效';
  $('pauseTop').textContent=paused?'播放':'暂停';
  $('motionStatus').textContent=paused?'动效已暂停':'烟花自动循环 · 实拍页使用同一套粒子';
}
function replay(){
  const fire=scenes[1];fire.system.clear();fire.next=0;fire.time=0;paused=false;updateStatus();
  if(innerWidth<=720)focusScene('fire');
  fire.canvas.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function focusScene(kind){
  document.body.dataset.focus=kind;
  document.querySelectorAll('[data-scene]').forEach(b=>{const on=b.dataset.scene===kind;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
}
document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>{focusScene(b.dataset.scene);paused=false;last=null;updateStatus();if(b.dataset.scene==='fire')replay();});
function togglePause(){paused=!paused;last=null;updateStatus();}
$('pause').onclick=togglePause;$('pauseTop').onclick=togglePause;
$('replay').onclick=replay;$('replayTop').onclick=replay;
document.addEventListener('visibilitychange',()=>{last=null;});
function draw(now){
  const dt=last===null?1/60:Math.min(.05,(now-last)/1000);last=now;
  for(const scene of scenes){
    const w=scene.canvas.clientWidth,h=scene.canvas.clientHeight;if(!w||!h)continue;
    const dpr=Math.min(devicePixelRatio||1,scene.budget.dpr),newWidth=Math.round(w*dpr),newHeight=Math.round(h*dpr);
    if(scene.canvas.width!==newWidth||scene.canvas.height!==newHeight){scene.canvas.width=newWidth;scene.canvas.height=newHeight;scene.system.clear();scene.next=0;scene.time=0;scene.width=w;scene.height=h;}
    const head={cx:w*.5,cy:h*.546875,rx:w*67/360,ry:h*103/640,angle:0};
    scene.ctx.setTransform(dpr,0,0,dpr,0,0);
    if(!paused){
      const start=performance.now();scene.art.detail=scene.budget.low?0:1;
      scene.time+=dt;
      if(scene.kind==='fire'&&scene.time>=scene.next){scene.system.launch(w,h,head,150);scene.next=scene.time+(visualStyle==='pop'?6.8:5.6);}
      scene.system.advance(dt,w,h,{from:head,to:head,continuous:true},{enabled:true,restitution:visualStyle==='pop'?popConfig.bounce:.68});
      scene.ctx.clearRect(0,0,w,h);
      scene.art.draw(scene.ctx,w,h,dt,scene.system,{rain:scene.kind==='rain'?.95:0,head});
      scene.budget.record(performance.now()-start);
      if(scene.kind==='fire'&&scene.budget.frames%30===0)$('motionStatus').textContent=scene.budget.label()+' · 不含人脸推理';
      if(scene.kind==='fire'&&$('previewCollider').checked){scene.ctx.save();scene.ctx.strokeStyle='#c7e5a580';scene.ctx.lineWidth=.7;scene.ctx.setLineDash([4,5]);scene.ctx.beginPath();scene.ctx.ellipse(head.cx,head.cy,head.rx,head.ry,0,0,Math.PI*2);scene.ctx.stroke();scene.ctx.restore();}
    }
  }
  requestAnimationFrame(draw);
}
selectStyle(visualStyle,false);requestAnimationFrame(draw);
