import {normalizeConfig} from './engine.mjs';

export function thresholdBounds(config,key){
  if(key==='smile')return [.01,Math.min(.7,config.laugh-.1)];
  if(key==='laugh')return [Math.max(.3,config.smile+.1),.9];
  return [.02,.6];
}

export function adjustThreshold(config,key,value){
  if(!Number.isFinite(value))return config;
  const [min,max]=thresholdBounds(config,key);
  return normalizeConfig({...config,[key]:Math.round(Math.max(min,Math.min(max,value))*100)/100});
}

// Drag the closest threshold on the same 0–1 scale as the live signal.
// Changing one threshold preserves the other and the required 0.10 gap.
export function mountThresholdTrack({track,keys,getConfig,onChange}){
  const handles=keys.map(key=>track.querySelector(`[data-threshold="${key}"]`));
  let drag=null;
  const move=(key,value)=>{const config=getConfig(),next=adjustThreshold(config,key,value);if(next[key]!==config[key])onChange(next);};
  const valueAt=event=>{const rect=track.getBoundingClientRect();return (event.clientX-rect.left)/Math.max(1,rect.width);};
  track.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    event.preventDefault();
    const target=event.target.closest('[data-threshold]'),config=getConfig(),value=valueAt(event);
    const key=target?.dataset.threshold||keys.reduce((near,key)=>Math.abs(config[key]-value)<Math.abs(config[near]-value)?key:near,keys[0]);
    const handle=handles[keys.indexOf(key)];
    handle.focus({preventScroll:true});
    drag={key,id:event.pointerId,offset:target?value-config[key]:0};track.setPointerCapture(event.pointerId);if(!target)move(key,value);
  });
  track.addEventListener('pointermove',event=>{if(drag?.id===event.pointerId)move(drag.key,valueAt(event)-drag.offset);});
  const end=event=>{if(drag?.id===event.pointerId)drag=null;};
  track.addEventListener('pointerup',end);track.addEventListener('pointercancel',end);track.addEventListener('lostpointercapture',end);
  handles.forEach((handle,index)=>handle.addEventListener('keydown',event=>{
    const key=keys[index],config=getConfig(),[min,max]=thresholdBounds(config,key);
    const delta={ArrowLeft:-.01,ArrowDown:-.01,ArrowRight:.01,ArrowUp:.01,PageDown:-.1,PageUp:.1}[event.key];
    if(delta===undefined&&event.key!=='Home'&&event.key!=='End')return;
    event.preventDefault();move(key,event.key==='Home'?min:event.key==='End'?max:config[key]+delta*(event.shiftKey?5:1));
  }));
  return {sync(config){
    handles.forEach((handle,index)=>{
      const key=keys[index],[min,max]=thresholdBounds(config,key),value=config[key].toFixed(2);
      handle.style.left=(config[key]*100)+'%';
      handle.setAttribute('aria-valuemin',min.toFixed(2));handle.setAttribute('aria-valuemax',max.toFixed(2));
      handle.setAttribute('aria-valuenow',value);handle.setAttribute('aria-valuetext',value);
      handle.title=handle.getAttribute('aria-label')+' '+value;
      document.getElementById('value-'+key).value=value;
    });
  }};
}
