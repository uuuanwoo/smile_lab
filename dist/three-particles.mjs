import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {DigitalBurst,DIGITAL_CAPACITY,DIGITAL_TIMING,rocketAt} from './digital-particles.mjs';
export const THREE_REVISION=THREE.REVISION;
const W=360,H=640,DIST=H/(2*Math.tan(THREE.MathUtils.degToRad(22.5)));
const CHARS='0123456789{}[]<>/=+;:*ABCDEF';
const RAIN_CHARS='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎ<>/{}:=';
const PALETTE=['#9ba9b7','#3dff85','#18d36a','#9dffc5','#8cecff'].map(c=>new THREE.Color(c));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rand(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export class SpatialBurst extends DigitalBurst{
 emit(index=0,head=null){
  if(this.fired[index])return;super.emit(index,head);
  const start=index*DIGITAL_CAPACITY/2,end=start+DIGITAL_CAPACITY/2;
  for(let i=start;i<end;i++){
   const p=this.pool[i],axis=Math.sin(p.seed*3.17),speed=Math.hypot(p.vx,p.vy);
   p.depthVelocity=axis*speed*.7;p.depthOrigin=index?42:-38;p.codeGlyph=Math.floor(p.seed*13.17)%CHARS.length;
   const xy=p.kind<2?1:.48+.52*Math.sqrt(1-axis*axis);p.vx*=xy;p.vy*=xy;
  }
 }
}
function depthAt(p,age=p.age){return (p.depthOrigin||0)+(p.depthVelocity||0)*(1-Math.exp(-Math.max(0,age)*.7))/.7;}
// Preserve the existing screen-space collision ellipse while giving every point
// genuine depth, perspective size, and depth-dependent softness.
function projectToWorld(x,y,z,out,offset){const factor=(DIST-z)/DIST;out[offset]=(x-W/2)*factor;out[offset+1]=(H/2-y)*factor;out[offset+2]=z;}
const glyphAtlases=new Map();
function getGlyphAtlas(characters=CHARS){
 if(glyphAtlases.has(characters))return glyphAtlases.get(characters);
 const canvas=document.createElement('canvas');canvas.width=characters.length*32;canvas.height=48;const ctx=canvas.getContext('2d');ctx.font='600 30px Menlo,"PingFang SC",monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';
 for(let i=0;i<characters.length;i++)ctx.fillText(characters[i],i*32+16,25);
 const texture=new THREE.CanvasTexture(canvas);texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;glyphAtlases.set(characters,texture);return texture;
}
const POINT_VS=`
attribute vec3 aColor;attribute float aSize;attribute float aAlpha;attribute float aSeed;attribute float aKind;attribute float aGlyph;
uniform float uTime;uniform float uDpr;uniform float uDistance;
varying vec3 vColor;varying float vAlpha;varying float vKind;varying float vGlyph;varying float vSeed;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*uDpr*uDistance/max(1.,-mv.z),1.,96.);vColor=aColor;vAlpha=aAlpha;vKind=aKind;vGlyph=aGlyph;vSeed=aSeed;}`;
const POINT_FS=`
uniform float uTime;uniform sampler2D uGlyphs;uniform float uCharacters;
varying vec3 vColor;varying float vAlpha;varying float vKind;varying float vGlyph;varying float vSeed;
void main(){if(vAlpha<.001)discard;vec2 q=(gl_PointCoord-.5)*2.;float r=length(q);
float pulse=.65+.35*pow(.5+.5*sin(uTime*(10.+vSeed)+vSeed*27.),3.);
if(vKind>2.5&&vKind<3.5){
 vec2 uv=vec2((vGlyph+gl_PointCoord.x)/uCharacters,1.-gl_PointCoord.y);float ink=texture2D(uGlyphs,uv).a;
 vec2 texel=vec2(2./(uCharacters*32.),2./48.);
 float softInk=(texture2D(uGlyphs,uv+vec2(texel.x,0.)).a+texture2D(uGlyphs,uv-vec2(texel.x,0.)).a+texture2D(uGlyphs,uv+vec2(0.,texel.y)).a+texture2D(uGlyphs,uv-vec2(0.,texel.y)).a)*.25;
 float chroma=max(vColor.r,max(vColor.g,vColor.b))-min(vColor.r,min(vColor.g,vColor.b));float silver=1.-smoothstep(.19,.29,chroma);
 float gradient=clamp((1.-gl_PointCoord.y)*.72+.16+.12*sin(uTime*.65+vSeed),0.,1.);
 vec3 green=mix(vec3(.006,.23,.055),vec3(.025,1.25,.3),smoothstep(0.,.72,gradient));green=mix(green,vec3(.22,1.45,.64),smoothstep(.65,1.,gradient));
 float ice=smoothstep(1.03,1.16,vColor.b/max(.001,vColor.g))*(1.-silver);green=mix(green,vColor*1.15,ice);
 float band=pow(.5+.5*sin(gl_PointCoord.y*7.+gl_PointCoord.x*1.5+uTime*.5+vSeed*.7),16.);
 vec3 metal=mix(vec3(.16,.20,.25),vec3(.43,.51,.60),gradient)+vec3(.5,.54,.59)*band*.5;
 vec3 color=mix(green,metal,silver);float diffuse=max(0.,softInk-ink*.45);
 float coverage=clamp(ink+diffuse*mix(.24,.08,silver),0.,1.);
 gl_FragColor=vec4(color*1.35,coverage*vAlpha*.74);return;
}
if(r>1.)discard;
float core=exp(-r*r*65.),halo=exp(-r*r*6.);float flare=0.;
if(vKind>3.5){flare=(exp(-abs(q.x)*45.-abs(q.y)*4.)+exp(-abs(q.y)*45.-abs(q.x)*4.))*.5;}
vec3 light=mix(vColor,vec3(.65,.73,.82),core*.7);gl_FragColor=vec4(light*(1.6+core*1.2),vAlpha*pulse*(core*.8+halo*.14+flare*.7));}`;
function cloud(capacity){
 const geometry=new THREE.BufferGeometry(),arrays={position:new Float32Array(capacity*3),aColor:new Float32Array(capacity*3),aSize:new Float32Array(capacity),aAlpha:new Float32Array(capacity),aSeed:new Float32Array(capacity),aKind:new Float32Array(capacity),aGlyph:new Float32Array(capacity)};
 for(const [name,array] of Object.entries(arrays))geometry.setAttribute(name,new THREE.BufferAttribute(array,name==='position'||name==='aColor'?3:1).setUsage(THREE.DynamicDrawUsage));
 const material=new THREE.ShaderMaterial({vertexShader:POINT_VS,fragmentShader:POINT_FS,uniforms:{uTime:{value:0},uDpr:{value:1},uDistance:{value:DIST},uGlyphs:{value:getGlyphAtlas()},uCharacters:{value:CHARS.length}},transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,toneMapped:false});
 const points=new THREE.Points(geometry,material);points.frustumCulled=false;geometry.setDrawRange(0,0);return {points,geometry,material,arrays,capacity};
}
function writePoint(c,i,x,y,z,color,size,alpha,seed,kind=2,glyph=0){
 const a=c.arrays;projectToWorld(x,y,z,a.position,i*3);color.toArray(a.aColor,i*3);a.aSize[i]=size;a.aAlpha[i]=alpha;a.aSeed[i]=seed;a.aKind[i]=kind;a.aGlyph[i]=glyph;
}
function upload(c,count,time,dpr){for(const attr of Object.values(c.geometry.attributes))attr.needsUpdate=true;c.geometry.setDrawRange(0,count);c.material.uniforms.uTime.value=time;c.material.uniforms.uDpr.value=dpr;}
const RAIN_VS=`
attribute vec4 aColumn;attribute vec4 aDetail;uniform float uTime;uniform float uDistance;uniform float uCharacters;
varying vec2 vUv;varying float vGlyph;varying float vAlpha;varying float vLead;varying float vMirror;varying float vColorPhase;varying vec2 vScreen;
void main(){float size=aColumn.w,row=aDetail.x,tail=aDetail.y;float y=mod(uTime*aColumn.z+aColumn.y-row*size*1.6,1120.)-100.;
float z=aDetail.w;float factor=(uDistance-z)/uDistance;vec2 xy=vec2(aColumn.x,y)+position.xy*vec2(size,-size*1.5)*(uDistance/(uDistance-z));
vec3 p=vec3((xy.x-180.)*factor,(320.-xy.y)*factor,z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
vUv=uv;vGlyph=mod(floor(aDetail.z)+row*19.+floor(uTime*(row<2.?11.:3.)),uCharacters);
float depth=.65+.35*smoothstep(-140.,110.,z);float flicker=.82+.18*sin(uTime*6.+aDetail.z+row*2.3);
vAlpha=pow(1.-row/tail,1.15)*depth*flicker;vLead=exp(-row*1.6);vMirror=step(.81,fract(aDetail.z*.123+row*.37));vColorPhase=fract(aDetail.z*.017)*6.2831853;vScreen=vec2(aColumn.x,y);}`;
const RAIN_FS=`
uniform sampler2D uGlyphs;uniform float uCharacters;uniform float uTime;uniform float uPalette;uniform float uLevel;uniform vec4 uHead;uniform float uHeadAngle;uniform float uHasHead;
varying vec2 vUv;varying float vGlyph;varying float vAlpha;varying float vLead;varying float vMirror;varying float vColorPhase;varying vec2 vScreen;
void main(){if(vScreen.y<0.||vScreen.y>640.)discard;
vec2 d=vScreen-uHead.xy;float c=cos(uHeadAngle),s=sin(uHeadAngle);vec2 local=vec2(d.x*c+d.y*s,-d.x*s+d.y*c)/(uHead.zw+vec2(10.,15.));if(uHasHead>.5&&dot(local,local)<1.)discard;
float x=mix(vUv.x,1.-vUv.x,vMirror);float ink=texture2D(uGlyphs,vec2((vGlyph+x)/uCharacters,vUv.y)).a;
float wave=.5+.5*sin(uTime*.85+vColorPhase+vScreen.y*.006);
vec3 pink=vec3(1.4,.035,.85),violet=vec3(.42,.07,1.45),cyan=vec3(.035,1.05,1.65);
vec3 spectrum=mix(pink,violet,smoothstep(.15,.55,wave));spectrum=mix(spectrum,cyan,smoothstep(.5,.9,wave));
vec3 whiteTint=mix(vec3(2.8,2.1,2.65),vec3(1.9,2.9,3.25),wave);
float sparkle=pow(.5+.5*sin(uTime*8.+vColorPhase*11.+vScreen.y*.06),18.);
vec3 spectral=mix(spectrum,whiteTint,clamp(vLead+sparkle*.18,0.,1.));
vec3 matrix=mix(vec3(.015,1.5,.10),vec3(1.65,3.3,1.9),vLead);
vec3 color=mix(spectral,matrix,uPalette);
gl_FragColor=vec4(color,ink*vAlpha*uLevel);}`;
function rainMesh(){
 const random=rand(539),columns=44,rows=40,base=new THREE.PlaneGeometry(1,1),geometry=new THREE.InstancedBufferGeometry();geometry.index=base.index;geometry.attributes.position=base.attributes.position;geometry.attributes.uv=base.attributes.uv;
 const a=new Float32Array(columns*rows*4),b=new Float32Array(columns*rows*4);let n=0;
 for(let i=0;i<columns;i++){
  const phase=random()*1120,speed=62+random()*100,size=i%5===0?9.2:6.2+random()*1.1,z=(random()-.5)*240,seed=random()*1000,tail=23+Math.floor(random()*17);
  for(let j=0;j<tail;j++){a.set([5+i*350/(columns-1),phase,speed,size],n*4);b.set([j,tail,seed,z],n*4);n++;}
 }
 geometry.setAttribute('aColumn',new THREE.InstancedBufferAttribute(a,4));geometry.setAttribute('aDetail',new THREE.InstancedBufferAttribute(b,4));geometry.instanceCount=n;
 const material=new THREE.ShaderMaterial({vertexShader:RAIN_VS,fragmentShader:RAIN_FS,uniforms:{uGlyphs:{value:getGlyphAtlas(RAIN_CHARS)},uCharacters:{value:RAIN_CHARS.length},uTime:{value:0},uPalette:{value:1},uDistance:{value:DIST},uLevel:{value:1},uHead:{value:new THREE.Vector4()},uHeadAngle:{value:0},uHasHead:{value:0}},transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,toneMapped:false});
 const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;return mesh;
}
function portraitMesh(){
 const canvas=document.createElement('canvas');canvas.width=360;canvas.height=640;const ctx=canvas.getContext('2d');ctx.translate(180,410);
 const gradient=ctx.createLinearGradient(-70,-60,80,180);gradient.addColorStop(0,'#273444');gradient.addColorStop(1,'#0b101d');ctx.fillStyle=gradient;ctx.globalAlpha=.65;
 ctx.beginPath();ctx.moveTo(-150,250);ctx.lineTo(-133,145);ctx.quadraticCurveTo(-119,112,-35,99);ctx.lineTo(-28,65);ctx.lineTo(28,65);ctx.lineTo(35,99);ctx.quadraticCurveTo(119,112,133,145);ctx.lineTo(150,250);ctx.fill();ctx.globalAlpha=.5;ctx.beginPath();ctx.ellipse(0,0,49,75,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#b3d6e92e';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-31,-5);ctx.quadraticCurveTo(-22,-10,-13,-5);ctx.moveTo(13,-5);ctx.quadraticCurveTo(22,-10,31,-5);ctx.moveTo(-1,2);ctx.lineTo(-5,19);ctx.lineTo(2,21);ctx.moveTo(-17,38);ctx.quadraticCurveTo(0,48,17,38);ctx.stroke();
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const geometry=new THREE.PlaneGeometry(360,640);geometry.translate(0,90,0);
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));mesh.renderOrder=-2;return mesh;
}
export class ThreeParticleView{
 constructor(canvas,kind){
  this.kind=kind;this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'high-performance'});this.renderer.setClearColor(0x000000,0);this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=kind==='rain'?.95:1.12;this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.setSize(W,H,false);
  this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(45,W/H,1,2000);this.camera.position.z=DIST;
  this.portrait=portraitMesh();this.scene.add(this.portrait);
  const loopGeometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(64*3),3));this.collider=new THREE.LineLoop(loopGeometry,new THREE.LineBasicMaterial({color:0x75cbb4,transparent:true,opacity:.45,depthTest:false,toneMapped:false}));this.collider.frustumCulled=false;this.collider.renderOrder=20;this.scene.add(this.collider);
  if(kind==='fire'){
   this.core=cloud(DIGITAL_CAPACITY);this.trails=cloud(DIGITAL_CAPACITY*18+64);this.rockets=cloud(100);this.scene.add(this.trails.points,this.core.points,this.rockets.points);
  }else{this.rain=rainMesh();this.scene.add(this.rain);}
  this.composer=new EffectComposer(this.renderer);this.composer.addPass(new RenderPass(this.scene,this.camera));
  this.bloom=new UnrealBloomPass(new THREE.Vector2(W,H),kind==='rain'?.72:.65,kind==='rain'?.3:.45,kind==='rain'?.65:.68);this.composer.addPass(this.bloom);this.composer.addPass(new OutputPass());
  this.dpr=0;this.disposed=false;this.stats={calls:0,points:0};
 }
 updatePortrait(head,visible,outline){
  this.portrait.visible=!!head&&visible;this.collider.visible=!!head&&visible&&outline;if(!head)return;
  this.portrait.position.set(head.cx-W/2,H/2-head.cy,0);this.portrait.rotation.z=-head.angle;
  if(this.collider.visible){const positions=this.collider.geometry.attributes.position.array,c=Math.cos(head.angle),s=Math.sin(head.angle);for(let i=0;i<64;i++){const t=i/64*Math.PI*2,x=Math.cos(t)*head.rx,y=Math.sin(t)*head.ry;positions[i*3]=head.cx-W/2+x*c-y*s;positions[i*3+1]=H/2-head.cy-(x*s+y*c);positions[i*3+2]=1;}this.collider.geometry.attributes.position.needsUpdate=true;}
 }
 render(system,{head=null,portrait=true,outline=false,rain=1,bloom=true,low=false,rainPalette='matrix',rainTime=system.time}={}){
  const dpr=Math.min(devicePixelRatio||1,low?1:1.5);if(this.dpr!==dpr){this.dpr=dpr;this.renderer.setPixelRatio(dpr);this.renderer.setSize(W,H,false);if(this.composer){this.composer.setPixelRatio(dpr);this.composer.setSize(W,H);}}
  this.updatePortrait(head,portrait,outline);const time=system.time;
  if(this.kind==='rain'){
   const u=this.rain.material.uniforms;u.uTime.value=rainTime;u.uPalette.value=rainPalette==='matrix'?1:0;u.uLevel.value=rain;u.uHasHead.value=head?1:0;if(head){u.uHead.value.set(head.cx,head.cy,head.rx,head.ry);u.uHeadAngle.value=head.angle;}this.bloom.enabled=bloom;this.composer.render();
  }else{
   let coreCount=0,trailCount=0,rocketCount=0;
   for(const p of system.pool){
    if(!p.alive||p.age<0)continue;
    const fade=clamp(p.age/.12,0,1)*Math.pow(clamp((p.life-p.age)/.85,0,1),1.3),z=depthAt(p),color=PALETTE[p.kind===0?0:p.color];
    const size=p.kind===0?13:p.kind===1?10.5:p.kind===4?12:7.5+p.seed*.4;
    const inkAlpha=fade*(p.kind<2?.9:.6)*(.25+.75*clamp(p.age/.7,0,1));
    writePoint(this.core,coreCount++,p.x,p.y,z,color,size,inkAlpha,p.seed,3,p.codeGlyph);
    if(p.kind<2){
     const n=Math.min(p.trailCount,low?9:18),old=(p.trailHead-n+1+24)%24;
     for(let j=0;j<n;j+=3){const at=(old+j)%24,t=j/Math.max(1,n-1);writePoint(this.trails,trailCount++,p.trailX[at],p.trailY[at],depthAt(p,p.age-(n-1-j)/40),color,(p.kind===0?8:6)*(.6+.4*t),fade*Math.pow(t,1.6)*.24,p.seed,3,p.codeGlyph);}
    }
   }
   for(let i=0;i<2;i++){
    const p=rocketAt(time,i,system.targets[i]),color=PALETTE[i?2:1];
    if(p.visible){writePoint(this.rockets,rocketCount++,p.x,p.y,0,PALETTE[0],20,1,0,3,Math.floor(time*8+i*7)%CHARS.length);for(let j=1;j<=20;j+=2){const q=rocketAt(time-j*.012,i,system.targets[i]);if(q.visible)writePoint(this.rockets,rocketCount++,q.x,q.y,0,color,10*(1-j/32),(1-j/22)*.5,j*.2,3,(j+i*7)%CHARS.length);}}
    const age=time-DIGITAL_TIMING.burst-i*DIGITAL_TIMING.delay;
    if(age>=0&&age<.65){const p=system.targets[i];writePoint(this.rockets,rocketCount++,p.x,p.y,0,color,65+age*45,Math.pow(1-age/.65,2)*.9,1,2);}
   }
   upload(this.core,coreCount,time,dpr);upload(this.trails,trailCount,time,dpr);upload(this.rockets,rocketCount,time,dpr);this.bloom.enabled=bloom;this.composer.render();
  }
  this.stats.calls=this.renderer.info.render.calls;this.stats.points=this.renderer.info.render.points;
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.scene.traverse(object=>{if(object.geometry)object.geometry.dispose();if(object.material){if(object.material.map)object.material.map.dispose();object.material.dispose();}});if(this.composer){for(const pass of this.composer.passes)pass.dispose?.();this.composer.dispose();}this.renderer.dispose();}
}
