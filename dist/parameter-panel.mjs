import {POP_DEFAULTS,POP_LIMITS,POP_KEY,POP_LOOKS,normalizePop,popBurstTargets,defaultPopForLook} from './pop-config.mjs';
import {WEALTH_TOKENS,makeWealthAtlas} from './wealth-art.mjs';

export const DRAFT_KEY='smile-lab-pop-look-drafts-v1';
export function readSavedLooks(storage=localStorage){
 try{const value=JSON.parse(storage.getItem(DRAFT_KEY)||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}catch{return {};}
}
const groups=[
 ['福袋外观',false,[['bagSize','福袋大小',.05,'×'],['bagOutline','福袋白色描边',.1,' px']]],
 ['粒子外观',false,[['points','星角数量',1,' 个'],['inner','饱满度',.01],['rounding','圆角程度',.01],['ink','网点浓度',.01],['outlineWidth','白色描边',.1,' px'],['size','整体大小',.01,'×'],['contrast','大小反差',.01],['trail','拖尾长度',.01]]],
 ['爆发节奏',false,[['duration','升空时长',.01,' s'],['gap','两束间隔',.01,' s']]],
 ['爆点位置',false,[['burst1X','第一束 · 横向',.005],['burst1Y','第一束 · 纵向',.005],['burst2X','第二束 · 横向',.005],['burst2Y','第二束 · 纵向',.005]]],
 ['扩散方向',false,[['spread','展开角度',1,'°'],['direction','展开朝向',1,'°'],['speed','扩散速度',.01,'×'],['gravity','下坠强度',.01,'×']]]
];
const contactSpecs=[['hitSize','接触星芒大小',.01,'×'],['hitLife','接触反馈时长',.01,' s']];
const create=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text)el.textContent=text;return el;};
const format=(key,value,unit='')=>key.startsWith('burst')?(value*100).toFixed(1)+'%':(['points','spread','direction'].includes(key)?Math.round(value):value.toFixed(2))+unit;

export function normalizeEditablePop(input,savedLooks={}){
 const config=normalizePop(input);
 if(config.look==='graphic'||config.look==='wealth')return config;
 // Removing a look from the UI must not relabel its material as another look.
 // Restore the target look's own saved profile; only a missing profile uses its preset.
 return normalizePop(savedLooks.graphic?{...savedLooks.graphic,look:'graphic'}:{...config,...POP_LOOKS.graphic.config});
}
export function selectEditableLook(current,id,savedLooks={}){
 if(id!== 'graphic'&&id!=='wealth')return normalizeEditablePop(current,savedLooks);
 if(current.look===id)return normalizeEditablePop(current,savedLooks);
 if(savedLooks[id])return normalizePop({...savedLooks[id],look:id});
 return id==='wealth'?defaultPopForLook(id):normalizePop({...current,...POP_LOOKS.graphic.config});
}

// Controls share the existing config schema and renderer; no second simulation runs.
export function mountParameterPanel({root,collisionRoot,initial,onChange,getHead,onInspect}){
 let config=normalizeEditablePop(initial,readSavedLooks());
 const fields=new Map(),lookButtons=new Map(),drafts=new Map();
 for(const [id,value] of Object.entries(readSavedLooks()))if(Object.hasOwn(POP_LOOKS,id))drafts.set(id,normalizePop({...value,look:id}));
 drafts.set(config.look,{...config});
 const status=document.getElementById('parameterStatus');
 function showError(message=''){status.textContent=message;status.hidden=!message;}
 function publish(change={}){
  sync(config);onChange({...config},change);drafts.set(config.look,{...config});
  try{
   localStorage.setItem(POP_KEY,JSON.stringify(config));
   localStorage.setItem(DRAFT_KEY,JSON.stringify({...readSavedLooks(),[config.look]:config}));
   showError();
  }catch{showError('本机保存不可用，请导出参数保留调整。');}
 }
 function field(parent,spec){
  const [key,label,step,unit='']=spec,row=create('div','control-row slider-field'),line=create('div','slider-label'),name=create('label',null,label),output=create('output'),input=create('input');
  name.htmlFor='pop-'+key;output.id='out-'+key;output.htmlFor='pop-'+key;
  input.id='pop-'+key;input.type='range';input.min=POP_LIMITS[key][0];input.max=POP_LIMITS[key][1];input.step=step;
  input.oninput=()=>{if(key.startsWith('burst'))onInspect?.('targets');if(key==='burst1Y'||key==='burst2Y')lockHeight();config=normalizePop({...config,[key]:Number(input.value)});publish({key});};
  if(key.startsWith('burst'))input.onfocus=()=>onInspect?.('targets');
  if(key==='bagSize'||key==='bagOutline')input.onfocus=()=>onInspect?.('launch');
  line.append(name,output);row.append(line,input);parent.append(row);fields.set(key,{input,output,row,unit});
 }
 const looks=create('div','looks');looks.setAttribute('role','group');looks.setAttribute('aria-label','烟花方案');
 for(const id of ['wealth','graphic']){
  const look=POP_LOOKS[id];
  const button=create('button',null,look.name.replace(/^\d+\s*/,''));button.type='button';button.dataset.look=id;
  button.onclick=()=>{
   if(config.look===id)return;
   const saved={...Object.fromEntries(drafts),...readSavedLooks(),[config.look]:{...config}};
   drafts.set(config.look,{...config});
   config=selectEditableLook(config,id,saved);publish();
  };
  looks.append(button);lookButtons.set(id,button);
 }
 root.append(looks);
 const wealth=create('div','wealth-options'),choices=create('div','wealth-choices'),tokenButtons=new Map(),atlas=makeWealthAtlas();
 choices.setAttribute('role','group');choices.setAttribute('aria-label','招财元素多选');
 wealth.append(create('p','control-heading','选择元素'),choices);
 for(const [id,name] of Object.entries(WEALTH_TOKENS)){
  const button=create('button','wealth-choice'),icon=create('canvas'),label=create('span',null,name),check=create('span','choice-check','✓');
  button.type='button';button.setAttribute('role','checkbox');button.setAttribute('aria-label',name);check.setAttribute('aria-hidden','true');
  icon.width=icon.height=96;icon.setAttribute('aria-hidden','true');icon.getContext('2d').drawImage(atlas[id],0,0);
  button.append(icon,label,check);button.onclick=()=>{const selected=config.wealthTokens.includes(id);config=normalizePop({...config,wealthTokens:selected?config.wealthTokens.filter(token=>token!==id):[...config.wealthTokens,id]});publish({key:'wealthTokens'});};
  choices.append(button);tokenButtons.set(id,button);
 }
 const groupNodes=[];
 for(const [title,open,specs] of groups){
  const details=create('details','param-group'),summary=create('summary',null,title),body=create('div','group-body');details.open=open;summary.append(create('span',null,'＋'));details.append(summary,body);
  if(title==='爆点位置'){
   const tools=create('div','position-tools'),label=create('label'),checkbox=create('input'),reset=create('button','text-button','恢复爆点');checkbox.id='followBurstHead';checkbox.type='checkbox';
   label.append(checkbox,document.createTextNode('跟随头顶高度'));tools.append(label,reset);body.append(tools,create('p','panel-note','调整时自动暂停，也可在画面中拖动 1 / 2。纵向从顶部计算。'));
   checkbox.onchange=()=>{if(checkbox.checked)config={...config,positionMode:'head'};else lockHeight();publish();};
   reset.onclick=()=>{const defaults=defaultPopForLook(config.look);config={...config,...Object.fromEntries(['positionMode','burst1X','burst1Y','burst2X','burst2Y'].map(key=>[key,defaults[key]]))};publish();};
  }
  if(title==='粒子外观')body.append(wealth);
  for(const spec of specs)field(body,spec);root.append(details);groupNodes.push({details,specs});
 }
 for(const spec of contactSpecs)field(collisionRoot,spec);
 const actions=create('div','parameter-actions'),reset=create('button','text-button','恢复本方案默认'),exportButton=create('button','secondary','导出参数'),importLabel=create('label','secondary import-button','导入参数'),input=create('input');
 input.type='file';input.accept='.json,application/json';input.id='importParameters';input.setAttribute('aria-label','导入参数文件');importLabel.append(input);
 reset.onclick=()=>{config=defaultPopForLook(config.look);publish();};
 exportButton.onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({type:'smile-lab-pop',version:1,config,savedLooks:readSavedLooks()},null,2)],{type:'application/json'})),a=create('a');a.href=url;a.download='smile-lab-pop-parameters.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 input.onchange=async()=>{
  try{const file=input.files[0];if(!file)return;if(file.size>20000)throw new Error('参数文件过大');const data=JSON.parse(await file.text()),next=data.config||data;if(!next||typeof next!=='object'||!Object.keys(POP_DEFAULTS).some(key=>typeof next[key]==='number'))throw new Error('无法识别参数');config=normalizeEditablePop(next,readSavedLooks());publish();}
  catch(error){showError('导入失败：'+error.message);}input.value='';
 };
 actions.append(exportButton,importLabel,reset);root.append(actions);
 function lockHeight(){
  if(config.positionMode!=='head')return;
  const stage=document.getElementById('stage'),w=stage.clientWidth,h=stage.clientHeight,targets=popBurstTargets(config,w,h,getHead?.());
  config=normalizePop({...config,positionMode:'screen',burst1Y:targets[0].y/h,burst2Y:targets[1].y/h});
 }
 function sync(next){
  config=normalizeEditablePop(next,readSavedLooks());wealth.hidden=config.look!=='wealth';
  for(const [id,b] of lookButtons)b.setAttribute('aria-pressed',String(id===config.look));
  for(const [id,button] of tokenButtons)button.setAttribute('aria-checked',String(config.wealthTokens.includes(id)));
  document.getElementById('followBurstHead').checked=config.positionMode==='head';
  for(const [key,{input,output,row,unit}] of fields){
   row.hidden=['bagSize','bagOutline'].includes(key)&&config.look!=='wealth'||config.look==='petal'&&['points','inner','rounding','outlineWidth'].includes(key)||config.look==='wealth'&&['points','inner','rounding','ink'].includes(key);
   input.value=config[key];output.value=format(key,config[key],unit);
  }
  for(const {details,specs} of groupNodes)details.hidden=specs.every(([key])=>fields.get(key).row.hidden);

 }
 sync(config);return {sync,moveBurst(index,x,y){lockHeight();config=normalizePop({...config,['burst'+index+'X']:Math.round(x*200)/200,['burst'+index+'Y']:Math.round(y*200)/200});publish({key:'burst'+index+'X'});}};
}
