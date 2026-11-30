import {styleFor} from './visual-styles.mjs';
import {normalizePop,popGlyphOutline,popStrokeWidth,popProfile} from './pop-config.mjs';
import {makeWealthAtlas,wealthKind,wealthSprite} from './wealth-art.mjs';
import {drawFortuneTrail} from './fortune-trail.mjs';
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Conservative whole-drop exclusion: test the full rotated drop segment, not its tip.
export function rainTouchesHead(x,y,length,halfWidth,tilt,head){
 if(!head)return true;
 const c=Math.cos(head.angle),s=Math.sin(head.angle),rx=head.rx+halfWidth+6,ry=head.ry+halfWidth+6;
 const dx=x-head.cx,dy=y-head.cy,ax=(dx*c+dy*s)/rx,ay=(-dx*s+dy*c)/ry;
 const ex=-Math.sin(tilt)*length,ey=Math.cos(tilt)*length,bx=(ex*c+ey*s)/rx,by=(-ex*s+ey*c)/ry;
 const t=clamp(-(ax*bx+ay*by)/(bx*bx+by*by||1),0,1);
 return (ax+bx*t)**2+(ay+by*t)**2<=1;
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function glow(rgb){
  const c=canvas(64,64),ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,252,236,.95)');g.addColorStop(.07,`rgba(${rgb},.65)`);
  g.addColorStop(.22,`rgba(${rgb},.13)`);g.addColorStop(.55,`rgba(${rgb},.025)`);g.addColorStop(1,`rgba(${rgb},0)`);
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return c;
}
function rainSprite(color,kind){
 const c=canvas(24,128),g=c.getContext('2d');
 const grad=g.createLinearGradient(0,0,0,128);grad.addColorStop(0,'transparent');grad.addColorStop(.3,color+'55');grad.addColorStop(.78,color);grad.addColorStop(1,'#fffef2');g.fillStyle=grad;
 g.beginPath();
 if(kind==='prism'){g.moveTo(12,1);g.lineTo(20,109);g.lineTo(12,127);g.lineTo(4,109);g.closePath();}
 else if(kind==='pop'){g.roundRect(3,30,18,96,8);}
 else{g.moveTo(12,0);g.bezierCurveTo(13,52,21,97,19,114);g.bezierCurveTo(18,132,6,132,5,114);g.bezierCurveTo(3,97,11,52,12,0);}
 g.fill();g.save();g.clip();
 if(kind==='prism'){g.fillStyle='#fff7';g.beginPath();g.moveTo(12,12);g.lineTo(12,121);g.lineTo(5,108);g.closePath();g.fill();}
 if(kind==='pop'){g.fillStyle='#12202b66';for(let y=57;y<125;y+=8)for(let x=7;x<19;x+=7){g.beginPath();g.arc(x,y,1.4,0,TAU);g.fill();}}
 g.restore();g.strokeStyle='#ffffffbb';g.lineWidth=2.2;g.lineCap='round';g.beginPath();g.moveTo(kind==='pop'?7:12,42);g.lineTo(kind==='prism'?15:kind==='pop'?7:16,111);g.stroke();
 return c;
}
function seeded(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}


export class RenderBudget{
  constructor(){this.samples=new Float32Array(180);this.count=0;this.index=0;this.frames=0;this.low=false;this.slow=0;this.fast=0;this.stats={median:0,p95:0};}
  get dpr(){return this.low?1:1.5;}
  record(ms){
    this.samples[this.index]=ms;this.index=(this.index+1)%180;this.count=Math.min(180,this.count+1);
    if(++this.frames%60||this.count<60)return;
    const sorted=this.samples.slice(0,this.count).sort();this.stats={median:sorted[Math.floor(this.count*.5)],p95:sorted[Math.floor((this.count-1)*.95)]};
    this.slow=this.stats.p95>8?this.slow+1:0;this.fast=this.stats.p95<4?this.fast+1:0;
    if(this.slow>=2)this.low=true;if(this.fast>=4)this.low=false;
  }
  label(){return `VFX P50 ${this.stats.median.toFixed(1)} / P95 ${this.stats.p95.toFixed(1)} ms · ${this.low?'节能':'标准'}档`;}
}
const atlasCache=new Map();
function glyph(color,shape,kind,custom=null){
 const c=canvas(64,64),g=c.getContext('2d'),fill=g.createLinearGradient(8,16,52,44);
 fill.addColorStop(0,color);fill.addColorStop(.6,color);fill.addColorStop(1,'#fff9e8');g.fillStyle=fill;g.beginPath();
 if(kind==='pop'&&custom){
  let path;
  if(custom.look==='petal'){
   path=new Path2D(shape===0?'M 4 32 C 25 28 46 10 57 24 Q 66 32 57 40 C 46 54 25 36 4 32 Z':shape===1?'M 3 32 L 55 26 L 62 32 L 55 38 Z':'M 50 32 A 18 18 0 1 0 14 32 A 18 18 0 1 0 50 32');
   const grad=g.createLinearGradient(4,32,60,32);grad.addColorStop(0,color+'25');grad.addColorStop(.4,color);grad.addColorStop(1,color);g.fillStyle=grad;
  }else{path=new Path2D(popGlyphOutline(custom,shape));g.fillStyle=color;}
  g.fill(path);
  g.save();g.clip(path);
  if(custom.ink>.01){for(let y=5;y<64;y+=7.5)for(let x=5;x<64;x+=7.5){g.fillStyle=`rgba(22,24,49,${custom.ink*(.22+.52*(x+y)/128)})`;g.beginPath();g.arc(x,y,custom.look==='graphic'?1.7:1.15,0,TAU);g.fill();}}
  g.restore();return c;
 }
 if(kind==='prism'){
  if(shape===0){g.moveTo(5,32);g.lineTo(43,21);g.lineTo(59,32);g.lineTo(43,43);g.closePath();}
  else if(shape===1){g.moveTo(32,3);g.lineTo(51,32);g.lineTo(32,61);g.lineTo(13,32);g.closePath();}
  else{for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?5:28;i?g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r):g.moveTo(32+Math.cos(a)*r,32+Math.sin(a)*r);}g.closePath();}
 }else if(shape===0&&kind==='candy'){
  for(let i=0;i<60;i++){const a=i/60*TAU,r=18+5*Math.cos(a*5);i?g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r):g.moveTo(32+Math.cos(a)*r,32+Math.sin(a)*r);}g.closePath();
 }else if(shape===1||kind==='pop'&&shape===0){
  const points=kind==='pop'?12:8;for(let i=0;i<points;i++){const a=i*Math.PI*2/points,r=i%2?kind==='pop'?13:8:26;i?g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r):g.moveTo(32+Math.cos(a)*r,32+Math.sin(a)*r);}g.closePath();
 }else{g.roundRect(9,22,46,20,10);}
 g.fill();g.strokeStyle=kind==='pop'?'#fff9':'#fff6';g.lineWidth=kind==='pop'?1.8:1;g.stroke();g.save();g.clip();
 if(kind==='prism'){g.fillStyle='#fff9';g.beginPath();g.moveTo(5,32);g.lineTo(32,5);g.lineTo(32,32);g.closePath();g.fill();g.fillStyle='#10234d55';g.beginPath();g.moveTo(32,32);g.lineTo(59,32);g.lineTo(32,61);g.closePath();g.fill();}
 else if(kind==='pop'){g.fillStyle='#10233277';for(let y=4;y<64;y+=6)for(let x=4;x<64;x+=6){g.beginPath();g.arc(x,y,1.15,0,TAU);g.fill();}}
 else{g.fillStyle='#fff8';g.beginPath();g.ellipse(26,23,8,3,-.5,0,TAU);g.fill();g.fillStyle='#fff4';g.beginPath();g.ellipse(43,38,4,2,-.5,0,TAU);g.fill();}
 g.restore();return c;
}
function atlas(style){
 if(!atlasCache.has(style.id))atlasCache.set(style.id,{glows:style.rgb.map(glow),glyphs:style.colors.map(c=>[glyph(c,0,style.id),glyph(c,1,style.id),glyph(c,2,style.id)]),drops:style.colors.map(c=>rainSprite(c,style.id))});
 return atlasCache.get(style.id);
}

// Shared by the actual camera canvas and the camera-free art preview.
// Textures are generated once; no shadowBlur or external image requests per frame.
export class ParticleArt{
  constructor(styleId='candy'){
    this.popConfig=normalizePop();this.popGlyphKey=null;this.popGlyphs=null;
    this.detail=1;this.setStyle(styleId);
    const rand=seeded(71639);
    this.drops=Array.from({length:108},(_,i)=>{
      const layer=i<48?0:i<94?1:2;
      return {x:rand(),phase:rand(),layer,rank:rand(),length:[20,34,55][layer]*(.7+rand()*.7),width:[1.7,2.8,4.2][layer],speed:[135,305,580][layer]*(.8+rand()*.35),alpha:[.55,.85,1][layer],drift:rand()*TAU};
    });
    this.reset();
  }
  setStyle(id){this.style=styleFor(id);const a=atlas(this.style);this.glows=a.glows;this.glyphs=a.glyphs;this.dropSprites=a.drops;if(id==='pop')this.setPopConfig(this.popConfig);this.reset();}
  setPopConfig(input){
    this.popConfig=normalizePop(input);if(this.style.id!=='pop')return;
    this.style=popProfile(this.popConfig);
    if(this.popConfig.look==='wealth'){this.wealthAtlas||=makeWealthAtlas();this.glows=atlasCache.get('pop').glows;return;}
    this.glows=atlasCache.get('pop').glows;
    const c=this.popConfig,key=[c.look,c.points,c.inner,c.rounding,c.ink].join('/');
    if(key!==this.popGlyphKey){this.popGlyphKey=key;this.popGlyphs=this.style.colors.map(color=>[glyph(color,0,'pop',c),glyph(color,1,'pop',c),glyph(color,2,'pop',c)]);this.popPaths=c.look==='graphic'?[0,1,2].map(shape=>new Path2D(popGlyphOutline(c,shape))):null;}
    this.glyphs=this.popGlyphs;
  }
  reset(){this.rainLevel=0;this.time=0;}
  draw(ctx,width,height,dt,system,{rain=0,head=null}={}){
    this.time+=Math.max(0,Math.min(.05,dt));
    this.rainLevel+=(rain-this.rainLevel)*(1-Math.exp(-dt/(rain>this.rainLevel?.34:.25)));
    const scale=width/360;
    ctx.save();
    if(this.rainLevel>.005&&head)this.drawRain(ctx,width,height,scale,head);
    this.drawFireworks(ctx,system,scale);
    ctx.restore();
  }
  drawRain(ctx,w,h,scale,head){
    ctx.save();const level=this.rainLevel;
    const wealth=this.style.id==='pop'&&this.popConfig.look==='wealth';let index=0;
    for(const d of this.drops){
      const tokenIndex=index++;
      if(d.rank>.48+level*.52)continue;
      const profile=this.style,length=d.length*scale*profile.rainLength;
      const y=((d.phase*(h+length*2)+this.time*d.speed*scale*profile.rainSpeed)%(h+length*2))-length;
      const x=(d.x*(w+45*scale)+Math.sin(this.time*.28+d.drift)*5*scale-y*(-profile.rainTilt)+45*scale)%(w+45*scale);
      const dw=d.width*scale*profile.rainWidth;
      const token=wealth?wealthKind(tokenIndex,'rain',this.popConfig.wealthTokens):null;
      if(wealth&&!token)continue;
      if(rainTouchesHead(x,y,length,wealth?Math.max(dw,length*.5):dw,profile.rainTilt,head))continue;
      ctx.globalAlpha=d.alpha*level;
      ctx.save();ctx.translate(x,y);ctx.rotate(profile.rainTilt);
      if(wealth)ctx.drawImage(wealthSprite(token,this.popConfig.outlineWidth*scale*48/length),-length/2,0,length,length);
      else{
        ctx.drawImage(this.dropSprites[(Math.floor(d.drift*10)+d.layer)%5],-dw,0,dw*2,length);
        if(this.style.id==='pop'&&this.popConfig.outlineWidth>0){
          // The cached Pop rain body occupies x=3..21, y=30..126 in 24×128.
          // Draw in stage coordinates to match the firework's white stroke width.
          ctx.strokeStyle='#fff';ctx.lineWidth=this.popConfig.outlineWidth*scale;
          ctx.beginPath();ctx.roundRect(-dw*.75,length*30/128,dw*1.5,length*.75,Math.min(dw*2/3,length/16));ctx.stroke();
        }
      }
      ctx.restore();
    }
    // Sparse silver glints in the nearest layer; a little depth, no opaque veil.
    ctx.strokeStyle=this.style.colors[0];ctx.lineWidth=.55*scale;
    for(let i=0;i<7;i++){
      const phase=(this.time*.34+i*.173)%1,opacity=Math.pow(Math.sin(phase*Math.PI),12)*.14*level;
      const x=(i*.283%1)*w,y=h*(.6+(i*.137%1)*.32);
      if(rainTouchesHead(x,y,6*scale,3*scale,0,head))continue;
      ctx.globalAlpha=opacity;ctx.beginPath();ctx.moveTo(x-2*scale,y);ctx.lineTo(x+2*scale,y);ctx.moveTo(x,y-3*scale);ctx.lineTo(x,y+3*scale);ctx.stroke();
    }
    ctx.restore();
  }
  drawFireworks(ctx,system,scale){
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    const maxGlow=this.detail?72:24;let glowCount=0;
    // Launch body + launch trail; explosion body + explosion trail share pools.
    for(const r of system.rockets){
      if(!r.alive||r.age<r.delay)continue;
      if(this.style.id==='pop'){this.drawComet(ctx,r,scale);continue;}
      const n=r.trailCount,old=(r.trailHead-n+1+18)%18;
      for(let j=0;j<n-1;j+=2){const t=j/n,a=(old+j)%18,b=(old+Math.min(n-1,j+2))%18;ctx.globalAlpha=.15+.7*t;ctx.strokeStyle=this.style.colors[2];ctx.lineWidth=(.7+2.5*t)*scale;ctx.beginPath();ctx.moveTo(r.trailX[a],r.trailY[a]);ctx.lineTo(r.trailX[b],r.trailY[b]);ctx.stroke();}
      ctx.globalAlpha=1;ctx.fillStyle=this.style.colors[2];ctx.beginPath();ctx.ellipse(r.x,r.y,2.2*scale,5*scale,.3,0,TAU);ctx.fill();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.6;ctx.drawImage(this.glows[2],r.x-18*scale,r.y-18*scale,36*scale,36*scale);ctx.globalCompositeOperation='source-over';
    }
    for(const b of system.blooms){
      if(b.age<0||b.age>=b.life||this.style.id==='pop'&&this.popConfig.look==='wealth')continue;
      const t=b.age/b.life,alpha=Math.pow(1-t,2),radius=(35+t*100)*scale;
      if(this.style.id==='pop'){
       const petal=this.popConfig.look==='petal',color=petal?'#ffe16d':this.style.colors[((b.variant||0)*2)%5],r=((petal?15:11)+Math.sin(Math.min(1,t*4)*Math.PI)*8)*scale;
       ctx.globalAlpha=petal?Math.pow(1-t,.7):alpha;ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(b.x-r,b.y);ctx.quadraticCurveTo(b.x,b.y,b.x,b.y-r);ctx.quadraticCurveTo(b.x,b.y,b.x+r,b.y);ctx.quadraticCurveTo(b.x,b.y,b.x,b.y+r);ctx.quadraticCurveTo(b.x,b.y,b.x-r,b.y);ctx.fill();continue;
      }
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha*.9;ctx.drawImage(this.glows[2],b.x-radius,b.y-radius,radius*2,radius*2);
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=alpha*.7;ctx.strokeStyle='#fff3cc';ctx.lineWidth=(3-2*t)*scale;
      if(this.style.id==='pop'&&t<.8){ctx.strokeStyle=this.style.colors[Math.floor(t*4)%5];ctx.globalAlpha=alpha*.38;ctx.lineWidth=2*scale;ctx.beginPath();const r=(15+100*t)*scale;for(let i=0;i<=20;i++){const a=i/20*TAU,l=r*(i%2?.8:1);i?ctx.lineTo(b.x+Math.cos(a)*l,b.y+Math.sin(a)*l):ctx.moveTo(b.x+l,b.y);}ctx.stroke();}
      if(t<.55){const r=(10+32*t)*scale;ctx.beginPath();ctx.moveTo(b.x-r,b.y);ctx.lineTo(b.x+r,b.y);ctx.moveTo(b.x,b.y-r);ctx.lineTo(b.x,b.y+r);ctx.stroke();}
    }
    for(const p of system.pool){
      if(!p.alive||p.age<0)continue;
      if(this.style.id==='pop'&&this.popConfig.look==='wealth'&&!this.popConfig.wealthTokens.length)continue;
      const alpha=clamp(p.age/.025,0,1)*clamp((p.life-p.age)/.85,0,1)*(this.style.id==='pop'?Math.exp(-Math.max(0,p.age-.9)*.9):1),color=this.style.colors[p.color%5];
      const trailScale=this.style.id==='pop'?this.popConfig.trail:1;
      const n=Math.min(p.trailCount,Math.max(2,Math.round((this.detail?12:6)*trailScale))),old=(p.trailHead-n+1+18)%18;
      if(p.tier!==2&&n>1){
        ctx.strokeStyle=color;
        for(let j=0;j<n-1;j+=3){const end=Math.min(j+3,n-1),t=(j+end)*.5/n;ctx.globalAlpha=alpha*(.1+.55*t)*(this.style.id==='pop'?(p.hit?.5:.12)*trailScale:1);ctx.lineWidth=(.6+p.radius*.7*t);ctx.beginPath();let at=(old+j)%18;ctx.moveTo(p.trailX[at],p.trailY[at]);for(let k=j+1;k<=end;k++){at=(old+k)%18;ctx.lineTo(p.trailX[at],p.trailY[at]);}ctx.stroke();}
      }
      const size=p.radius*(p.tier===2?4:5)*(p.age<.25?.7+p.age*1.2:1);
      const pop=this.style.id==='pop',petal=pop&&this.popConfig.look==='petal',wealth=pop&&this.popConfig.look==='wealth',shape=pop?p.shape:p.tier===2?1:p.color%3;
      const token=wealth?wealthKind((Math.round(p.seed/TAU*997)+p.color*3+shape)%72,'burst',this.popConfig.wealthTokens):null;
      const dw=petal&&p.tier!==2?size*1.8:size,dh=petal&&p.tier!==2?size*.58:size;
      const rotation=petal?(p.hit?Math.atan2(p.vy,p.vx):p.emissionAngle):pop?p.seed+p.age*.35:p.tier===2?p.seed+p.age*this.style.spin:Math.atan2(p.vy,p.vx);
      ctx.globalAlpha=alpha;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(rotation);ctx.drawImage(wealth?wealthSprite(token,this.popConfig.outlineWidth*scale*48/dw):this.glyphs[p.color%5][shape],-dw/2,-dh/2,dw,dh);
      if(pop&&!petal&&!wealth&&this.popConfig.outlineWidth>0){ctx.translate(-dw/2,-dh/2);ctx.scale(dw/64,dh/64);ctx.strokeStyle='#fff';ctx.lineJoin='round';ctx.lineWidth=popStrokeWidth(this.popConfig.outlineWidth,scale,dw);ctx.stroke(this.popPaths[shape]);}
      ctx.restore();
      if(!pop&&p.tier!==2&&glowCount++<maxGlow){const r=size*.95;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha*.65;ctx.drawImage(this.glows[p.color%5],p.x-r,p.y-r,r*2,r*2);ctx.globalCompositeOperation='source-over';}
    }
    for(const f of system.flashes){if(f.life<=0)continue;const alpha=f.life/(f.maxLife||.22),isPop=this.style.id==='pop',r=(3+5*(1-alpha))*scale*(isPop?this.popConfig.hitSize:1);ctx.globalAlpha=alpha;ctx.fillStyle='#fff6d4';ctx.beginPath();ctx.moveTo(f.x-r,f.y);ctx.lineTo(f.x-r*.15,f.y-r*.15);ctx.lineTo(f.x,f.y-r);ctx.lineTo(f.x+r*.15,f.y-r*.15);ctx.lineTo(f.x+r,f.y);ctx.lineTo(f.x+r*.15,f.y+r*.15);ctx.lineTo(f.x,f.y+r);ctx.lineTo(f.x-r*.15,f.y+r*.15);ctx.closePath();ctx.fill();if(isPop){ctx.strokeStyle=this.style.colors[0];ctx.lineWidth=1.2*scale;ctx.globalAlpha=alpha*.7;ctx.beginPath();ctx.arc(f.x,f.y,r*(1.2+(1-alpha)),0,TAU);ctx.stroke();ctx.beginPath();ctx.moveTo(f.x+f.nx*r,f.y+f.ny*r);ctx.lineTo(f.x+f.nx*r*2.3,f.y+f.ny*r*2.3);ctx.stroke();}}
    ctx.restore();
  }
  drawComet(ctx,r,scale){
    const age=r.age-r.delay,gather=clamp(age/(r.gather||.18),0,1),n=r.trailCount,old=(r.trailHead-n+1+18)%18;
    if(this.popConfig.look==='wealth')drawFortuneTrail(ctx,r,scale,this.detail,this.popConfig.bagSize);
    else for(let j=0;j<n-1;j+=2){const t=j/n,a=(old+j)%18,b=(old+Math.min(n-1,j+2))%18;ctx.globalAlpha=.15+.7*t;ctx.strokeStyle=this.style.colors[2];ctx.lineWidth=(.7+2.5*t)*scale;ctx.beginPath();ctx.moveTo(r.trailX[a],r.trailY[a]);ctx.lineTo(r.trailX[b],r.trailY[b]);ctx.stroke();}
    const apex=r.phase==='apex',size=(apex?16:10+gather*3)*scale;
    if(this.popConfig.look!=='wealth'){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.7;ctx.drawImage(this.glows[r.variant*2%5],r.x-size*2,r.y-size*2,size*4,size*4);ctx.globalCompositeOperation='source-over';}
    if(this.popConfig.look==='wealth'){
      const side=size*3*this.popConfig.bagSize;
      ctx.globalAlpha=1;ctx.drawImage(wealthSprite('bag',this.popConfig.bagOutline*scale*48/side),r.x-side/2,r.y-side/2,side,side);
    }else{
    ctx.globalAlpha=1;ctx.fillStyle='#fff9ee';ctx.beginPath();ctx.moveTo(r.x-size,r.y);ctx.quadraticCurveTo(r.x,r.y,r.x,r.y-size*1.5);ctx.quadraticCurveTo(r.x,r.y,r.x+size,r.y);ctx.quadraticCurveTo(r.x,r.y,r.x,r.y+size*1.5);ctx.quadraticCurveTo(r.x,r.y,r.x-size,r.y);ctx.fill();
    }
    if(r.phase==='gather'&&this.popConfig.look!=='wealth'){ctx.strokeStyle=this.style.colors[2];ctx.lineWidth=1.5*scale;ctx.globalAlpha=1-gather*.5;ctx.beginPath();ctx.arc(r.sx,r.sy,(14-7*gather)*scale,0,TAU);ctx.stroke();}
  }
}
