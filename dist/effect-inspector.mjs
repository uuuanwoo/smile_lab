import {normalizePop} from './pop-config.mjs';
const clone=head=>head?{...head}:null;
function seeded(){let value=20261128;return()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};}
export function previewDuration(config){return Math.max(5.5,config.duration+config.gap+.375+3.2);}
export function inspectionTime(config,mode){return mode==='launch'?.18+config.duration*.5+config.gap*.5:mode==='targets'?config.duration+.18+.07:config.duration+config.gap+.18+.055+.14+.24;}

// An editor clock around the existing particle pool. Seeking runs only on user
// input; normal playback keeps the original simulation and random source.
export class EffectInspector{
 constructor(system){this.system=system;this.liveRandom=system.random;this.reset();}
 reset(){this.paused=false;this.time=0;this.hasBurst=false;this.editing=false;this.head=null;this.width=0;this.height=0;this.system.random=this.liveRandom;}
 pause(head,width,height){if(this.paused)return;this.paused=true;this.head=clone(head);this.width=width;this.height=height;}
 headAt(width,height){if(!this.head)return null;return {...this.head,cx:this.head.cx*width/this.width,cy:this.head.cy*height/this.height,rx:this.head.rx*width/this.width,ry:this.head.ry*height/this.height};}
 resume(){this.paused=false;this.editing=false;this.system.random=this.liveRandom;}
 noteLaunch(){this.time=0;this.hasBurst=true;}
 tick(dt){if(!this.paused&&this.hasBurst)this.time+=dt;}
 seek(seconds,input,{width,height,head=this.headAt(width,height),amount=72,enabled=true}={}){
  if(!(width>0&&height>0))return;
  const config=normalizePop(input),time=Math.max(0,Math.min(previewDuration(config),Number(seconds)||0));
  this.pause(head,width,height);this.head=clone(head);this.width=width;this.height=height;
  this.system.clear();this.system.cursor=0;this.system.flashCursor=0;this.system.bloomCursor=0;
  this.system.setPopConfig(config);this.system.random=seeded();this.system.launch(width,height,head,amount);
  const motion={from:head,to:head,continuous:true},step=1/120;
  let elapsed=0;while(elapsed+step<time){this.system.advance(step,width,height,motion,{enabled,restitution:config.bounce});elapsed+=step;}
  if(time>elapsed)this.system.advance(time-elapsed,width,height,motion,{enabled,restitution:config.bounce});
  this.time=time;this.hasBurst=true;
 }
}

// Static enlarged swatches use the actual particle drawing path and cached
// textures. No additional animation loop, simulation, or texture atlas.
export function drawMaterialDetail(canvas,art){
 const width=288,height=92,dpr=Math.min(globalThis.devicePixelRatio||1,1.5);
 canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
 const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
 ctx.fillStyle='#16111d';ctx.fillRect(0,0,width,height);
 const wealth=art.popConfig.look==='wealth',count=wealth?4:3,indices=[0,2,1,3];
 const pool=Array.from({length:count},(_,i)=>({alive:true,x:width*(i+.5)/count,y:height/2,age:.5,life:4,radius:11.2,tier:0,color:wealth?0:i*2,seed:wealth?Math.PI*2*indices[i]/997:0,shape:wealth?0:i,hit:false,trailCount:0}));
 art.drawFireworks(ctx,{pool,rockets:[],blooms:[],flashes:[]},2);
}
