import {VISUAL_STYLES} from './visual-styles.mjs';
import {WEALTH_TOKENS} from './wealth-art.mjs';
import {APP_DEFAULTS} from './default-settings.mjs';
export const POP_KEY='smile-lab-pop-config-v2';
export const POP_DEFAULTS=Object.freeze({look:'graphic',rainToken:'mix',burstToken:'mix',wealthTokens:Object.freeze(Object.keys(WEALTH_TOKENS)),positionMode:'head',burst1X:.36,burst1Y:.285,burst2X:.64,burst2Y:.31,outlineWidth:1,bagSize:1,bagOutline:0,points:4,inner:.3,rounding:.2,duration:1.1,gap:1,spread:360,direction:-90,speed:.8,gravity:.6,size:1.12,contrast:.55,bounce:.68,hitSize:1,hitLife:.24,trail:.32,ink:.7});
export const POP_LIMITS=Object.freeze({burst1X:[.05,.95],burst1Y:[.06,.7],burst2X:[.05,.95],burst2Y:[.06,.7],outlineWidth:[0,3],bagSize:[.5,2.5],bagOutline:[0,3],points:[4,10],inner:[.2,.8],rounding:[0,.85],duration:[.5,1.8],gap:[.15,1.4],spread:[120,360],direction:[-180,180],speed:[.6,1.4],gravity:[.4,1.6],size:[.6,1.6],contrast:[0,1],bounce:[.3,.95],hitSize:[.5,2.5],hitLife:[.12,.45],trail:[.2,1],ink:[0,1]});
export const POP_LOOKS=Object.freeze({graphic:{name:'02 波普星星',note:'圆点与星形 · 网点印刷 · 清楚的图形节奏',config:{look:'graphic',points:4,inner:.3,rounding:.2,speed:.8,gravity:.6,size:1.12,contrast:.55,trail:.32,ink:.7,outlineWidth:1}},petal:{name:'02 放射花火',note:'参考图二 · 同心花瓣与光针 · 更完整的烟花轮廓',config:{look:'petal',points:5,inner:.4,rounding:.12,speed:.72,gravity:.4,size:1.05,contrast:.7,trail:.22,ink:0,outlineWidth:0}},wealth:{name:'01 招财庆典',note:'金条、葫芦、元宝、钻石 · 只替换图案，沿用几何星聚动效',config:{look:'wealth'}}});
export const POP_PRESETS=Object.freeze({cut:{name:'剪纸星芒',points:6,inner:.42,rounding:.16},soft:{name:'圆角爆米花',points:7,inner:.72,rounding:.78},bolt:{name:'漫画闪电星',points:4,inner:.23,rounding:.06}});
export function normalizePop(input={}){
 const out={look:Object.hasOwn(POP_LOOKS,input?.look)?input.look:'graphic',rainToken:Object.hasOwn(WEALTH_TOKENS,input?.rainToken)?input.rainToken:'mix',burstToken:Object.hasOwn(WEALTH_TOKENS,input?.burstToken)?input.burstToken:'mix',positionMode:input?.positionMode==='screen'?'screen':'head'};for(const [key,[lo,hi]] of Object.entries(POP_LIMITS)){const value=typeof input?.[key]==='number'&&Number.isFinite(input[key])?input[key]:POP_DEFAULTS[key];out[key]=Math.max(lo,Math.min(hi,value));}
 out.wealthTokens=Array.isArray(input?.wealthTokens)?Object.keys(WEALTH_TOKENS).filter(id=>input.wealthTokens.includes(id)):[...POP_DEFAULTS.wealthTokens];
 out.points=Math.round(out.points);return out;
}
export function defaultPopForLook(look='wealth'){return normalizePop({...POP_DEFAULTS,...POP_LOOKS[look]?.config,...(look==='wealth'?APP_DEFAULTS.pop:{}),look});}
export function loadPop(storage){try{const saved=(storage??localStorage).getItem(POP_KEY);return saved?normalizePop(JSON.parse(saved)):defaultPopForLook();}catch{return defaultPopForLook();}}
export function popProfile(config){const c=normalizePop(config),base=VISUAL_STYLES.pop;return {...base,...(c.look==='wealth'?{name:'招财庆典',en:'LUCKY PARADE',tag:'金条 / 葫芦 / 元宝 / 钻石 · 原版双束升空',rainName:'招财雨',rainText:'招财元素沿原雨线落下，避开面部。',fireText:'沿用原版升空与绽放节奏，展开金条、葫芦、元宝与钻石。'}:{}),count:2,duration:c.duration,delay:c.gap,speed:base.speed*c.speed,gravity:base.gravity*c.gravity,drag:c.look==='petal'?1.3:.95,size:base.size*c.size};}
// Screen-normalized targets shared by the editor handles and the real launch.
export function popBurstTargets(config,width,height,head){
 const top=head?head.cy-Math.hypot(head.rx*Math.sin(head.angle),head.ry*Math.cos(head.angle)):height*.34;
 const y=Math.max(height*.17,Math.min(height*.44,top-height*.1));
 return [{x:config.burst1X*width,y:config.positionMode==='screen'?config.burst1Y*height:y},{x:config.burst2X*width,y:config.positionMode==='screen'?config.burst2Y*height:y+height*.025}];
}
// One angular stratum per particle, with bounded jitter. No repeating 10-spoke lanes.
export function popAngle(i,count,config,random=Math.random){
 const c=config,span=c.spread*Math.PI/180,step=span/Math.max(1,count);
 return c.direction*Math.PI/180-span/2+step*(i+.5+(random()-.5)*.3);
}
export function popOutline(input,accent=false){
 const c=normalizePop(input),n=accent?4:c.points,inner=accent?Math.max(.2,c.inner*.65):c.inner,round=accent?c.rounding*.5:c.rounding;
 const vertices=Array.from({length:n*2},(_,i)=>{const a=i*Math.PI/n-Math.PI/2,r=i%2?27*inner:27;return {x:32+Math.cos(a)*r,y:32+Math.sin(a)*r};});
 const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}),f=p=>p.x.toFixed(2)+' '+p.y.toFixed(2);
 let path='';for(let i=0;i<vertices.length;i++){const v=vertices[i],before=mix(v,vertices[(i+vertices.length-1)%vertices.length],round*.45),after=mix(v,vertices[(i+1)%vertices.length],round*.45);path+=(i?' L ':'M ')+f(before)+' Q '+f(v)+' '+f(after);}
 return path+' Z';
}
export function popGlyphOutline(config,shape){return shape===1?'M 55 32 A 23 23 0 1 0 9 32 A 23 23 0 1 0 55 32':popOutline(shape===2?{...config,points:8,inner:.62,rounding:.1}:config);}
// Convert the desired stage width into glyph coordinates before stroke().
export function popStrokeWidth(outlineWidth,stageScale,glyphSize){return glyphSize>0?outlineWidth*stageScale*64/glyphSize:0;}

export function popParticleLimit(config){return config.look==='petal'?112:72;}
