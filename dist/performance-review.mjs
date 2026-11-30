import {VISUAL_STYLES} from './visual-styles.mjs';
import {SparkSystem} from './physics.mjs';
import {ParticleArt} from './particle-art.mjs';
const $=id=>document.getElementById(id),canvas=$('canvas'),ctx=canvas.getContext('2d');
const width=360,height=640,dpr=1.5,warmupMs=2000,sampleMs=12000;
// Logical 360 × 640 / standard DPR 1.5, independent of the surrounding page size.
canvas.width=width*dpr;canvas.height=height*dpr;
let busy=false,report=null;
function percentile(values,p){const sorted=[...values].sort((a,b)=>a-b);return sorted[Math.floor((sorted.length-1)*p)]||0;}
function headAt(t){return {cx:180+Math.sin(t*1.3)*45,cy:350+Math.sin(t*.8)*12,rx:67,ry:103,angle:Math.sin(t*.9)*.13};}
function measure(style){
 const system=new SparkSystem();system.setStyle(style.id);
 const art=new ParticleArt(style.id);art.detail=1;
 let start=null,last=null,nextLaunch=0,previous=headAt(0),lastStatus=-1,peak=0,clampedFrames=0,measuredSeconds=0,baseHits=0;
 const cpu=[],intervals=[];
 return new Promise((resolve,reject)=>{
  function frame(now){
   if(document.hidden){reject(new Error('页面进入后台，本次检查已作废；返回前台后重新运行。'));return;}
   if(start===null)start=now;
   const elapsed=now-start,interval=last===null?1000/60:now-last;last=now;
   if(elapsed>=warmupMs+sampleMs){resolve({id:style.id,name:style.name,samples:cpu.length,cpuP50Ms:percentile(cpu,.5),cpuP95Ms:percentile(cpu,.95),cpuMaxMs:Math.max(...cpu),frameIntervalP50Ms:percentile(intervals,.5),frameIntervalP95Ms:percentile(intervals,.95),frameIntervalsOver33_4Ms:intervals.filter(x=>x>33.4).length,clampedFrames,simulationSeconds:measuredSeconds,peakActive:peak,hits:system.hits-baseHits});return;}
   const before=performance.now(),dt=Math.min(.05,interval/1000),t=elapsed/1000,current=headAt(t);
   if(elapsed>=nextLaunch){system.launch(width,height,current,180);nextLaunch=elapsed+5600;}
   system.advance(dt,width,height,{from:previous,to:current,continuous:true});previous=current;
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
   art.draw(ctx,width,height,dt,system,{rain:1,head:current});
   const cost=performance.now()-before;
   if(elapsed>=warmupMs){cpu.push(cost);intervals.push(interval);peak=Math.max(peak,system.active);measuredSeconds+=dt;if(interval>50)clampedFrames++;}
   else baseHits=system.hits;
   const second=Math.floor(elapsed/1000);
   if(second!==lastStatus){lastStatus=second;$('status').textContent=style.name+' · '+(elapsed<warmupMs?'预热':'采样')+' · '+Math.min(14,second)+' / 14 秒';}
   requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
 });
}
$('run').onclick=async()=>{
 if(busy)return;busy=true;$('run').disabled=true;$('download').disabled=true;$('results').replaceChildren();
 report={createdAt:new Date().toISOString(),scope:'CPU physics + Canvas submission; excludes real camera/model inference, GPU completion, energy, total memory',conditions:{logicalWidth:width,logicalHeight:height,dpr,quality:'standard, no automatic degradation',amountPerLaunch:180,rainDrops:108,launchEveryMs:5600,warmupMs,sampleMs,movingHead:true,rainAndFireTogether:true,styleOrder:Object.keys(VISUAL_STYLES),userAgent:navigator.userAgent},results:[]};
 try{
  for(const style of Object.values(VISUAL_STYLES)){
   const result=await measure(style);report.results.push(result);
   const row=document.createElement('tr');
   for(const value of [result.name,result.cpuP50Ms.toFixed(2)+' / '+result.cpuP95Ms.toFixed(2),result.frameIntervalP95Ms.toFixed(2),result.peakActive,result.hits]){const cell=document.createElement('td');cell.textContent=value;row.append(cell);}
   $('results').append(row);
  }
  $('status').textContent='三方案检查完成 · 这是本机局部采样，不代表移动端完整性能';$('download').disabled=false;
 }catch(error){report.incomplete=true;report.error=error.message;$('status').textContent=error.message;}
 finally{$('report').textContent=JSON.stringify(report,null,2);busy=false;$('run').disabled=false;}
};
$('download').onclick=()=>{
 if(!report||report.incomplete)return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='smile-lab-performance.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
