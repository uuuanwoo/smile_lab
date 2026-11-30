// Rounded flat pop-art study: fuller silhouettes and generously rounded corners. No gradients, lighting or shadows.
export const POP_WEALTH_ELEMENTS=Object.freeze({ingot:{name:'元宝',note:'明黄 × 橙色印花'},coin:{name:'铜钱',note:'橙色钱币 · 镂空方孔'},packet:{name:'红包',note:'朱红 × 金色封印'},gourd:{name:'葫芦',note:'青绿 × 红绳结'},pig:{name:'金猪',note:'粉金 × 招财圆鼻'},pouch:{name:'福袋',note:'红袋 × 金绳福牌'}});
const cache=new WeakMap(),TAU=Math.PI*2;
function browserCanvas(){return document.createElement('canvas');}
export function makePopWealthAtlas(factory=browserCanvas,Path=globalThis.Path2D){
 if(cache.has(factory))return cache.get(factory);
 const out={};for(const kind of Object.keys(POP_WEALTH_ELEMENTS)){const c=factory();c.width=c.height=96;paintPopWealth(c.getContext('2d'),kind,Path);out[kind]=c;}
 Object.freeze(out);cache.set(factory,out);return out;
}
export function paintPopWealth(g,kind,Path=globalThis.Path2D){
 const C={yellow:'#ffdb35',orange:'#ff922d',rust:'#df5626',red:'#f34449',salmon:'#ff6458',pink:'#ffa7c5',hotpink:'#f95f94',cyan:'#55dce8',green:'#91df62',leaf:'#36b98d',ink:'#48233f',white:'#fff8e7'};
 const shape=(d,fill,stroke=C.white,w=1.7)=>{const p=new Path(d);g.fillStyle=fill;g.fill(p);if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p);}return p;};
 const ellipse=(x,y,rx,ry,fill,stroke=null,w=1.5)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}};
 const rect=(x,y,w,h,r,fill,stroke=null)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.7;g.stroke();}};
 const line=(d,color,w=1.8)=>{g.strokeStyle=color;g.lineWidth=w;g.stroke(new Path(d));};
 const star=(x,y,r,fill)=>{
  const vertices=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4-Math.PI/2,rad=i%2?r*.5:r;return {x:x+Math.cos(a)*rad,y:y+Math.sin(a)*rad};});
  const mix=(a,b)=>({x:a.x+(b.x-a.x)*.42,y:a.y+(b.y-a.y)*.42});let d='';
  for(let i=0;i<8;i++){const v=vertices[i],a=mix(v,vertices[(i+7)%8]),b=mix(v,vertices[(i+1)%8]);d+=(i?'L':'M')+a.x+' '+a.y+'Q'+v.x+' '+v.y+' '+b.x+' '+b.y;}shape(d+'Z',fill,null);
 };
 const dots=(body,x,y,w,h,color,r=1.25,step=5)=>{g.save();g.clip(body);g.fillStyle=color;for(let cy=y;cy<y+h;cy+=step)for(let cx=x;cx<x+w;cx+=step){g.beginPath();g.arc(cx,cy,r,0,TAU);g.fill();}g.restore();};
 const fu=()=>line('M37 51L40 53M34 56H41L35 63M37 60V72M40 62L42 65M45 52H60M47 56H58V61H47ZM45 65H60V74H45ZM52.5 65V74M45 69.5H60',C.red,1.8);
 g.save();g.clearRect(0,0,96,96);g.lineJoin='round';g.lineCap='round';
 if(kind==='ingot'){
  const body=shape('M12 33C8 29 8 40 12 51L17 67Q20 82 48 82Q76 82 79 67L84 51C88 40 88 29 84 33Q76 41 69 40C68 22 61 14 48 14C35 14 28 22 27 40Q20 41 12 33Z',C.yellow);
  shape('M13 37Q48 60 83 37Q87 35 84 43L82 47Q48 70 14 47L12 43Q9 35 13 37Z',C.orange,null);
  dots(body,16,55,22,21,C.orange,1.15,4.6);
  line('M28 42Q48 48 68 42',C.white,1.5);star(53,66,8,C.white);ellipse(68,61,2,2,C.salmon);
 }else if(kind==='coin'){
  const body=new Path('M85 48A37 37 0 1 1 11 48A37 37 0 1 1 85 48Z M40 35H56Q61 35 61 40V56Q61 61 56 61H40Q35 61 35 56V40Q35 35 40 35Z');
  g.fillStyle=C.orange;g.fill(body,'evenodd');g.strokeStyle=C.white;g.lineWidth=1.7;g.stroke(body);
  g.save();g.clip(body,'evenodd');g.strokeStyle=C.yellow;g.lineWidth=3;g.beginPath();g.arc(48,48,29.5,0,TAU);g.stroke();g.strokeStyle=C.rust;g.lineWidth=1.5;g.stroke(new Path('M38 31H58Q65 31 65 38V58Q65 65 58 65H38Q31 65 31 58V38Q31 31 38 31Z'));
  for(let i=0;i<12;i++){const a=i*TAU/12;if(Math.abs(Math.sin(a))<.3)continue;const x=48+Math.cos(a)*32,y=48+Math.sin(a)*32;ellipse(x,y,1.2,1.2,C.rust);}
  for(const [x,y,w,h] of [[44,21,8,4],[44,71,8,4],[21,44,4,8],[71,44,4,8]])rect(x,y,w,h,2,C.yellow);g.restore();
 }else if(kind==='packet'){
  const body=shape('M30 11H66Q79 11 79 24V73Q79 86 66 86H30Q17 86 17 73V24Q17 11 30 11Z',C.salmon);
  shape('M18 28Q17 24 18 23Q18 12 30 12H66Q78 12 78 23Q79 24 78 28L53 44Q48 48 43 44Z',C.red,null);
  line('M18 28L43 44Q48 48 53 44L78 28',C.yellow,2);
  dots(body,21,59,22,27,C.red,1.4,5.5);
  ellipse(48,51,15,15,C.yellow);star(48,51,7,C.red);
  rect(59,70,8,4,1,C.cyan);ellipse(68,66,2,2,C.yellow);
 }else if(kind==='gourd'){
  shape('M46 19L46 10Q52 9 56 13',C.leaf,null);line('M48 19V12Q53 10 57 13',C.ink,2.4);
  shape('M53 16C51 11 59 6 65 8C73 11 62 21 55 18Q53 17 53 16Z',C.leaf,null);
  const body=shape('M43 17C27 17 25 34 37 42C16 47 15 65 25 78C34 90 62 90 71 78C81 65 80 47 59 42C71 34 69 17 53 17Z',C.green);
  dots(body,22,52,19,31,C.leaf,1.2,5);
  line('M37 41Q48 45 59 41',C.red,4.4);
  shape('M48 43Q32 29 30 39Q28 49 48 43Z M48 43Q64 29 66 39Q68 49 48 43Z',C.red,null);
  shape('M43 44Q47 42 47 47L41 62Q39 67 35 64Q33 62 35 58Z M50 46Q50 42 55 44L64 59Q67 63 62 65Q59 66 57 62Z',C.red,null);
  ellipse(48,43,3.5,3.5,C.yellow);star(53,69,8,C.yellow);
 }else if(kind==='pig'){
  rect(25,76,15,13,6,C.yellow);rect(56,76,15,13,6,C.yellow);
  shape('M18 38C14 26 15 14 23 15Q32 16 41 28Z M78 38C82 26 81 14 73 15Q64 16 55 28Z',C.pink);
  shape('M22 31Q19 23 24 22Q29 23 33 28Q27 29 22 31Z M74 31Q77 23 72 22Q67 23 63 28Q69 29 74 31Z',C.hotpink,null);
  const body=shape('M48 22C20 22 8 39 10 58C11 79 28 84 48 84C68 84 85 79 86 58C88 39 76 22 48 22Z',C.pink);
  dots(body,14,53,16,25,C.hotpink,1.25,4.8);
  rect(38,25,20,7,3,C.yellow);line('M42 28.5H54',C.orange,2);
  ellipse(33,44,2.8,3.2,C.ink);ellipse(63,44,2.8,3.2,C.ink);
  ellipse(48,59,22,15,C.hotpink);ellipse(41,59,2.8,4.5,C.ink);ellipse(55,59,2.8,4.5,C.ink);
  star(70,64,5,C.yellow);
 }else if(kind==='pouch'){
  const body=shape('M34 31C29 40 10 49 11 65C11 84 27 89 48 89C69 89 85 84 85 65C86 49 67 40 62 31Z',C.red);
  dots(body,15,54,20,31,C.pink,1.2,5);
  g.save();g.clip(body);shape('M67 62A17 17 0 1 0 67 96Z',C.cyan,null);g.restore();
  shape('M35 34C32 30 21 21 26 17C30 14 36 24 43 19Q48 14 53 19C60 24 66 14 70 17C75 21 64 30 61 34Z',C.red);
  line('M36 23L40 31M60 23L56 31',C.yellow,1.5);
  line('M37 35Q29 42 28 53M59 35Q67 42 68 53',C.yellow,3.2);
  rect(25,51,6,9,2,C.yellow);rect(65,51,6,9,2,C.yellow);
  shape('M46 34C38 23 27 25 28 32C29 39 39 38 46 34Z M50 34C58 23 69 25 68 32C67 39 57 38 50 34Z',C.yellow,null);
  shape('M40 33Q33 29 32 32Q34 34 40 33Z M56 33Q63 29 64 32Q62 34 56 33Z',C.red,null);
  ellipse(48,33,5,5,C.yellow);ellipse(48,62,18,18,C.yellow);fu();
 }
 g.restore();
}
