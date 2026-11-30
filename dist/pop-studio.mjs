import {POP_DEFAULTS,POP_PRESETS,POP_LIMITS,POP_KEY,POP_LOOKS,normalizePop,loadPop,popOutline,popBurstTargets} from './pop-config.mjs';
import {SparkSystem} from './physics.mjs';
import {ParticleArt,RenderBudget} from './particle-art.mjs';
import {WEALTH_TOKENS,makeWealthAtlas} from './wealth-art.mjs';
const $=id=>document.getElementById(id),canvas=$('studioCanvas'),ctx=canvas.getContext('2d');
const width=360,height=640,system=new SparkSystem(),art=new ParticleArt('pop'),budget=new RenderBudget();
system.setStyle('pop');let config=loadPop(),time=0,last=null,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,dirty=true,timer=null,previous=null,manual={x:180,y:350},lastHitCount=0,impactUntil=0;
const specs=[
 ['图形与印刷',[['points','星角数量',1,' 个'],['inner','饱满度',.01,'','低：尖长星芒 · 高：饱满花形'],['rounding','圆角程度',.01],['ink','网点浓度',.01],['outlineWidth','白色描边粗细',.1,' px','不同大小的粒子保持等宽描边，0 为关闭']]],
 ['爆发节奏',[['duration','升空时长',.01,' s','先蓄光 0.18 秒，升空后停顿 0.14 秒再绽放'],['gap','两束间隔',.01,' s']]],
 ['爆点位置（升空终点）',[['burst1X','第一束 · 横向位置',.005],['burst1Y','第一束 · 纵向位置',.005,'','百分比从画面顶部开始计算'],['burst2X','第二束 · 横向位置',.005],['burst2Y','第二束 · 纵向位置',.005]]],
 ['炸开走向',[['spread','展开角度',1,'°','360°：环形 · 缩小后朝指定方向展开'],['direction','展开朝向',1,'°','−90° 向上 · 0° 向右 · 90° 向下'],['speed','扩散速度',.01,'×'],['gravity','下坠强度',.01,'×']]],
 ['大小与层次',[['size','整体大小',.01,'×'],['contrast','大小反差',.01,'','拉开主体、内层与点缀的尺寸差'],['trail','拖尾长度',.01]]],
 ['碰撞反馈',[['bounce','反弹力度',.01],['hitSize','接触星芒大小',.01,'×'],['hitLife','接触反馈时长',.01,' s']]]
];
const DRAFT_KEY='smile-lab-pop-look-drafts-v1',lookDrafts=new Map();
try{const saved=JSON.parse(localStorage.getItem(DRAFT_KEY)||'{}');for(const id of Object.keys(POP_LOOKS))if(saved[id])lookDrafts.set(id,normalizePop({...saved[id],look:id}));}catch{}
lookDrafts.set(config.look,{...config});
const tokenAtlas=makeWealthAtlas();
for(const [id,name] of Object.entries(WEALTH_TOKENS)){const item=document.createElement('div'),icon=document.createElement('canvas'),label=document.createElement('span');icon.width=icon.height=96;icon.getContext('2d').drawImage(tokenAtlas[id],0,0);icon.setAttribute('aria-hidden','true');label.textContent=name;item.append(icon,label);$('wealthLegend').append(item);}
for(const key of ['rainToken','burstToken']){const select=$(key);for(const [id,name] of Object.entries({mix:'混合 · 招财庆典',...WEALTH_TOKENS})){const option=document.createElement('option');option.value=id;option.textContent=name;select.append(option);}select.onchange=()=>{config=normalizePop({...config,[key]:select.value});clearTimeout(timer);syncFields();applyDraft(true);$('saveStatus').textContent='招财元素已调整 · 保存后用于实拍';};}
for(const [id,look] of Object.entries(POP_LOOKS)){
 const b=document.createElement('button');b.dataset.look=id;b.textContent=look.name;
 b.onclick=()=>{clearTimeout(timer);lookDrafts.set(config.look,{...config});config=normalizePop(id==='wealth'?{...config,look:id}:lookDrafts.get(id)||{...POP_DEFAULTS,...config,...look.config});syncFields();applyDraft(true);$('saveStatus').textContent='已切换视觉方案 · 保存后用于实拍';};$('looks').append(b);
}
const format=(key,value,unit='')=>key.startsWith('burst')?(value*100).toFixed(1)+'%':(['points','spread','direction'].includes(key)?Math.round(value):value.toFixed(2))+unit;
for(const [title,items] of specs){
 const group=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=title;group.append(legend);
 if(title.startsWith('爆点位置')){
  const tools=document.createElement('div');tools.className='position-tools';
  const label=document.createElement('label'),follow=document.createElement('input');follow.id='followBurstHead';follow.type='checkbox';label.append(follow,document.createTextNode('跟随头顶高度'));tools.append(label);
  const reset=document.createElement('button');reset.id='resetPositions';reset.textContent='恢复爆点';tools.append(reset);group.append(tools);
  const hint=document.createElement('p');hint.className='position-hint';hint.textContent='打开「编辑爆点」直接拖动 1 / 2。调整纵向位置后切换为固定画面位置。';group.append(hint);
 }
 for(const [key,label,step,unit='',hint] of items){
  const row=document.createElement('div');row.className='control-row';
  const line=document.createElement('div'),name=document.createElement('label'),out=document.createElement('output'),input=document.createElement('input');
  name.htmlFor='pop-'+key;name.textContent=label;out.id='out-'+key;out.htmlFor='pop-'+key;
  line.append(name,out);input.type='range';input.id='pop-'+key;input.min=POP_LIMITS[key][0];input.max=POP_LIMITS[key][1];input.step=step;
  input.oninput=()=>{const value=Number(input.value);if(key==='burst1Y'||key==='burst2Y')lockBurstHeight();config=normalizePop({...config,[key]:value});syncFields();$('saveStatus').textContent='有未保存的调整 · 点击保存后用于实拍';clearTimeout(timer);timer=setTimeout(()=>applyDraft(!['points','inner','rounding','ink','outlineWidth','trail','hitSize','hitLife'].includes(key)),90);};
  row.append(line,input);if(hint){const small=document.createElement('small');small.textContent=hint;row.append(small);}group.append(row);
 }
 $('groups').append(group);
}
for(const [id,preset] of Object.entries(POP_PRESETS)){
 const b=document.createElement('button');b.dataset.preset=id;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('aria-hidden','true');path.setAttribute('d',popOutline({...POP_DEFAULTS,...preset}));svg.append(path);b.append(svg,document.createTextNode(preset.name));
 b.onclick=()=>{clearTimeout(timer);config=normalizePop({...config,...preset});syncFields();applyDraft(false);$('saveStatus').textContent='已切换轮廓起点 · 走向、节奏等参数保留，尚未保存';};$('presets').append(b);
}
function syncFields(){
 $('timeline').max=Math.max(6.4,config.duration+config.gap+.055+.32+3.8);
 for(const b of $('looks').children)b.setAttribute('aria-pressed',String(b.dataset.look===config.look));
 $('lookNote').textContent=POP_LOOKS[config.look].note+'。'+(config.look==='wealth'?'只替换粒子图案；升空、扩散、下落与碰撞均保持原版。':config.look==='petal'?'同心花瓣保持整齐排列，中心星芒强调绽放。':'几何轮廓搭配白色等宽描边与网点纹理。');
 $('wealthPanel').hidden=config.look!=='wealth';for(const key of ['rainToken','burstToken'])$(key).value=config[key];
 document.querySelector('.shape-options').hidden=config.look!=='graphic';
 for(const key of ['points','inner','rounding','outlineWidth','ink'])if($('pop-'+key)){const hide=config.look==='petal'&&['points','inner','rounding','outlineWidth'].includes(key)||config.look==='wealth'&&['points','inner','rounding','ink'].includes(key);$('pop-'+key).disabled=hide;$('pop-'+key).closest('.control-row').hidden=hide;}
 $('followBurstHead').checked=config.positionMode==='head';updateBurstHandles();
 for(const [,items] of specs)for(const [key,,step,unit=''] of items){$('pop-'+key).value=config[key];$('out-'+key).value=format(key,config[key],unit);}
 for(const group of $('groups').children)group.hidden=[...group.querySelectorAll('.control-row')].every(row=>row.hidden);
 for(const b of $('presets').children){const preset=POP_PRESETS[b.dataset.preset];b.setAttribute('aria-pressed',String(['points','inner','rounding'].every(key=>Math.abs(config[key]-preset[key])<.005)));}
}
function rng(){let seed=20261128;return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function headAt(t){return $('autoHead').checked?{cx:180+Math.sin(t*1.7)*40,cy:350+Math.sin(t*.9)*8,rx:67,ry:103,angle:Math.sin(t)*.1}:{cx:manual.x,cy:manual.y,rx:67,ry:103,angle:0};}
function updateBurstHandles(){
 const targets=popBurstTargets(config,width,height,headAt(0));
 for(const b of $('burstTargets').children){const point=targets[Number(b.dataset.burst)-1];b.style.left=point.x/width*100+'%';b.style.top=point.y/height*100+'%';b.title='爆点 '+b.dataset.burst+' · '+(point.x/width*100).toFixed(1)+'% / '+(point.y/height*100).toFixed(1)+'%';}
}
function lockBurstHeight(){if(config.positionMode==='head'){const targets=popBurstTargets(config,width,height,headAt(0));config=normalizePop({...config,positionMode:'screen',burst1Y:targets[0].y/height,burst2Y:targets[1].y/height});}}
function moveBurst(index,x,y){lockBurstHeight();config=normalizePop({...config,['burst'+index+'X']:Math.round(x*200)/200,['burst'+index+'Y']:Math.round(y*200)/200});syncFields();$('saveStatus').textContent='爆点已调整 · 保存后用于实拍';clearTimeout(timer);timer=setTimeout(()=>applyDraft(true),70);dirty=true;}
for(const handle of $('burstTargets').children){
 let drag=null;
 handle.onpointerdown=event=>{event.preventDefault();event.stopPropagation();paused=true;updateTransport();lockBurstHeight();const rect=canvas.getBoundingClientRect(),index=Number(handle.dataset.burst);drag={id:event.pointerId,dx:(event.clientX-rect.left)/rect.width-config['burst'+index+'X'],dy:(event.clientY-rect.top)/rect.height-config['burst'+index+'Y']};handle.setPointerCapture(event.pointerId);syncFields();};
 handle.onpointermove=event=>{event.stopPropagation();if(!drag||drag.id!==event.pointerId)return;const rect=canvas.getBoundingClientRect();moveBurst(Number(handle.dataset.burst),(event.clientX-rect.left)/rect.width-drag.dx,(event.clientY-rect.top)/rect.height-drag.dy);};
 const end=event=>{if(!drag||drag.id!==event.pointerId)return;drag=null;clearTimeout(timer);applyDraft(true);};handle.onpointerup=end;handle.onpointercancel=end;
 handle.onkeydown=event=>{const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(!dirs[event.key])return;event.preventDefault();const index=Number(handle.dataset.burst),step=event.shiftKey?.025:.005,target=popBurstTargets(config,width,height,headAt(0))[index-1];moveBurst(index,target.x/width+dirs[event.key][0]*step,target.y/height+dirs[event.key][1]*step);};
}
$('followBurstHead').onchange=()=>{if($('followBurstHead').checked)config={...config,positionMode:'head'};else lockBurstHeight();syncFields();applyDraft(true);$('saveStatus').textContent='爆点跟随方式已调整 · 尚未保存';};
$('resetPositions').onclick=()=>{config={...config,positionMode:'head',burst1X:POP_DEFAULTS.burst1X,burst1Y:POP_DEFAULTS.burst1Y,burst2X:POP_DEFAULTS.burst2X,burst2Y:POP_DEFAULTS.burst2Y};syncFields();applyDraft(true);$('saveStatus').textContent='已恢复默认爆点 · 其他参数保留';};
$('editBursts').onchange=()=>{const on=$('editBursts').checked;$('burstTargets').hidden=!on;$('stageHint').textContent=on?'拖动 1 / 2，或用方向键微调爆点':'示意人形 · 雨避开头部 · 可移动鼠标或手指推动';if(on){clearTimeout(timer);applyDraft(false);paused=true;seek(config.duration+.87);updateTransport();}updateBurstHandles();};
function restart(){system.clear();system.random=rng();time=0;previous=headAt(0);system.launch(width,height,previous,150);lastHitCount=0;dirty=true;last=null;}
function advance(dt){const current=headAt(time+dt);system.advance(dt,width,height,{from:previous,to:current,continuous:Math.hypot(current.cx-previous.cx,current.cy-previous.cy)<100},{restitution:config.bounce});previous=current;time+=dt;}
function seek(t){restart();while(time+1/120<t)advance(1/120);if(t>time)advance(t-time);dirty=true;}
function applyDraft(rebuild){system.setPopConfig(config);art.setPopConfig(config);if(rebuild){if(paused)seek(Math.min(time,Number($('timeline').max)));else restart();}dirty=true;}
function updateTransport(){$('pause').textContent=paused?'播放':'暂停';}
$('pause').onclick=()=>{paused=!paused;last=null;updateTransport();};
$('replay').onclick=()=>{clearTimeout(timer);applyDraft(false);restart();paused=false;updateTransport();};
$('freeze').onclick=()=>{clearTimeout(timer);applyDraft(false);paused=true;seek(config.duration+.32+.55);updateTransport();};
$('launchFreeze').onclick=()=>{clearTimeout(timer);applyDraft(false);paused=true;seek(.18+config.duration*.5);updateTransport();};
$('timeline').oninput=()=>{paused=true;clearTimeout(timer);timer=setTimeout(()=>{applyDraft(false);seek(Number($('timeline').value));updateTransport();},65);};
$('autoHead').onchange=()=>{seek(time);dirty=true;};
for(const id of ['outline','rain'])$(id).onchange=()=>{dirty=true;};
$('studioStage').onpointermove=event=>{if($('editBursts').checked||event.pointerType==='touch'&&!event.buttons)return;const rect=canvas.getBoundingClientRect();manual={x:Math.max(75,Math.min(285,(event.clientX-rect.left)/rect.width*width)),y:Math.max(240,Math.min(440,(event.clientY-rect.top)/rect.height*height))};$('autoHead').checked=false;if(paused)previous=headAt(time);dirty=true;};
$('reset').onclick=()=>{clearTimeout(timer);config=normalizePop({...POP_DEFAULTS,...POP_LOOKS[config.look].config});syncFields();applyDraft(true);$('saveStatus').textContent='已恢复本方案默认预览 · 保存后用于实拍';};
$('save').onclick=()=>{
 clearTimeout(timer);applyDraft(true);
 try{lookDrafts.set(config.look,{...config});localStorage.setItem(DRAFT_KEY,JSON.stringify(Object.fromEntries(lookDrafts)));localStorage.setItem(POP_KEY,JSON.stringify(config));localStorage.setItem('smile-lab-visual-style-v1','pop');$('saveStatus').textContent='已保存 · 实拍页和美术预览已同步；各方案参数也已保留。';}
 catch{$('saveStatus').textContent='浏览器未允许本机保存，请导出参数保留调整。';}
};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({type:'smile-lab-pop',version:1,config},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='smile-lab-pop-parameters.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('import').onchange=async event=>{
 try{const file=event.target.files[0];if(!file)return;if(file.size>20000)throw new Error('参数文件过大');const data=JSON.parse(await file.text()),input=data.config||data;if(!input||typeof input!=='object'||!Object.keys(POP_DEFAULTS).some(key=>typeof input[key]==='number'))throw new Error('不是可识别的波普参数');clearTimeout(timer);config=normalizePop(input);syncFields();applyDraft(true);$('saveStatus').textContent='参数已导入预览 · 点击保存后用于实拍';}
 catch(error){$('saveStatus').textContent='导入失败：'+error.message;}event.target.value='';
};
function draw(now){
 const dt=last===null?1/60:Math.min(.05,(now-last)/1000);last=now;
 if(!document.hidden&&(!paused||dirty)){
  const before=performance.now();if(!paused){advance(dt);if(time>Number($('timeline').max))restart();}
  const dpr=Math.min(devicePixelRatio||1,budget.dpr),px=Math.round(width*dpr),py=Math.round(height*dpr);
  if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
  const head=previous;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);art.detail=budget.low?0:1;if(paused)art.rainLevel=$('rain').checked?1:0;art.draw(ctx,width,height,paused?0:dt,system,{rain:$('rain').checked?1:0,head});
  $('dummyHead').setAttribute('transform',`translate(${head.cx-180} ${head.cy-350}) rotate(${head.angle*180/Math.PI} 180 350)`);
  if($('outline').checked){ctx.strokeStyle='#e5e99d88';ctx.lineWidth=1;ctx.setLineDash([4,5]);ctx.beginPath();ctx.ellipse(head.cx,head.cy,head.rx,head.ry,head.angle,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}
  if(!paused)budget.record(performance.now()-before);
  $('timeline').value=time;$('timeValue').value=time.toFixed(2)+' s';
  if(system.hits>lastHitCount){impactUntil=now+280;lastHitCount=system.hits;}
  $('contactCue').textContent=now<impactUntil?'✧ 碰撞 '+system.hits:'';
  const rocket=system.rockets.find(r=>r.alive&&r.age>=r.delay),phase=rocket?.phase;
  $('phaseText').textContent=system.active?'绽放 · 余韵':phase==='gather'?'蓄光':phase==='rise'?'星头升空':phase==='apex'?'到顶 · 蓄势':'余韵';
  $('perf').textContent=(budget.frames>=60?budget.label():'VFX 采样中')+' · '+system.active+' / 360 颗 · '+system.hits+' 次碰撞';dirty=false;
 }
 requestAnimationFrame(draw);
}
document.addEventListener('visibilitychange',()=>{last=null;});
syncFields();applyDraft(false);restart();if(paused)seek(config.duration+.87);updateTransport();requestAnimationFrame(draw);
