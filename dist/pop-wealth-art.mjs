// Flat pop-art study: solid fills + print dots. No gradients, lighting or shadows.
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
 const star=(x,y,r,fill)=>shape(`M${x} ${y-r}L${x+r*.25} ${y-r*.25}L${x+r} ${y}L${x+r*.25} ${y+r*.25}L${x} ${y+r}L${x-r*.25} ${y+r*.25}L${x-r} ${y}L${x-r*.25} ${y-r*.25}Z`,fill,null);
 const dots=(body,x,y,w,h,color,r=1.25,step=5)=>{g.save();g.clip(body);g.fillStyle=color;for(let cy=y;cy<y+h;cy+=step)for(let cx=x;cx<x+w;cx+=step){g.beginPath();g.arc(cx,cy,r,0,TAU);g.fill();}g.restore();};
 const fu=()=>line('M37 51L40 53M34 56H41L35 63M37 60V72M40 62L42 65M45 52H60M47 56H58V61H47ZM45 65H60V74H45ZM52.5 65V74M45 69.5H60',C.red,1.8);
 g.save();g.clearRect(0,0,96,96);g.lineJoin='round';g.lineCap='round';
 if(kind==='ingot'){
  const body=shape('M10 31Q18 42 28 42C26 24 35 17 48 17C61 17 70 24 68 42Q78 42 86 31L76 70Q48 83 20 70Z',C.yellow);
  shape('M12 34Q48 61 84 34L81 44Q48 68 15 44Z',C.orange,null);
  dots(body,16,55,22,21,C.orange,1.15,4.6);
  line('M28 42Q48 48 68 42',C.white,1.5);star(53,66,8,C.white);ellipse(68,61,2,2,C.salmon);
 }else if(kind==='coin'){
  const body=new Path('M85 48A37 37 0 1 1 11 48A37 37 0 1 1 85 48Z M36 36H60V60H36Z');
  g.fillStyle=C.orange;g.fill(body,'evenodd');g.strokeStyle=C.white;g.lineWidth=1.7;g.stroke(body);
  g.save();g.clip(body,'evenodd');g.strokeStyle=C.yellow;g.lineWidth=3;g.beginPath();g.arc(48,48,29.5,0,TAU);g.stroke();g.strokeStyle=C.rust;g.lineWidth=1.5;g.stroke(new Path('M33 33H63V63H33Z'));
  for(let i=0;i<12;i++){const a=i*TAU/12;if(Math.abs(Math.sin(a))<.3)continue;const x=48+Math.cos(a)*32,y=48+Math.sin(a)*32;ellipse(x,y,1.2,1.2,C.rust);}
  for(const [x,y,w,h] of [[44,21,8,4],[44,71,8,4],[21,44,4,8],[71,44,4,8]])rect(x,y,w,h,1,C.yellow);g.restore();
 }else if(kind==='packet'){
  const body=shape('M26 12H70Q75 12 75 17V80Q75 85 70 85H26Q21 85 21 80V17Q21 12 26 12Z',C.salmon);
  shape('M22 28L48 45L74 28V17Q74 13 70 13H26Q22 13 22 17Z',C.red,null);
  line('M22 28L48 45L74 28',C.yellow,2);
  dots(body,21,59,22,27,C.red,1.4,5.5);
  ellipse(48,51,13,13,C.yellow);star(48,51,7,C.red);
  rect(59,70,8,4,1,C.cyan);ellipse(68,66,2,2,C.yellow);
 }else if(kind==='gourd'){
  shape('M46 19L46 10Q52 9 56 13',C.leaf,null);line('M48 19V12Q53 10 57 13',C.ink,2.4);
  shape('M52 16Q56 4 67 10Q65 21 52 16Z',C.leaf,null);
  const body=shape('M43 18C30 18 28 33 38 41C18 47 17 65 27 77Q48 91 69 77C79 65 78 47 58 41C68 33 66 18 53 18Z',C.green);
  dots(body,22,52,19,31,C.leaf,1.2,5);
  line('M37 41Q48 45 59 41',C.red,4.4);
  shape('M48 43Q32 29 30 39Q28 49 48 43Z M48 43Q64 29 66 39Q68 49 48 43Z',C.red,null);
  shape('M45 44L35 59L42 57L43 64L50 44Z M51 44L59 59L64 57L58 43Z',C.red,null);
  ellipse(48,43,3.5,3.5,C.yellow);star(53,69,8,C.yellow);
 }else if(kind==='pig'){
  rect(26,69,13,13,3,C.yellow);rect(57,69,13,13,3,C.yellow);
  shape('M20 35V16Q20 12 25 15L40 25M76 35V16Q76 12 71 15L56 25',C.pink);
  shape('M25 21V31L33 27Z M71 21V31L63 27Z',C.hotpink,null);
  const body=shape('M48 23C22 23 12 38 14 57Q15 79 48 79Q81 79 82 57C84 38 74 23 48 23Z',C.pink);
  dots(body,14,53,16,25,C.hotpink,1.25,4.8);
  rect(38,25,20,7,3,C.yellow);line('M42 28.5H54',C.orange,2);
  ellipse(33,44,2.8,3.2,C.ink);ellipse(63,44,2.8,3.2,C.ink);
  ellipse(48,58,19,12,C.hotpink);ellipse(42,58,2.5,4,C.ink);ellipse(54,58,2.5,4,C.ink);
  star(70,64,5,C.yellow);
 }else if(kind==='pouch'){
  const body=shape('M35 32C27 45 13 54 17 70Q20 85 48 85Q76 85 79 70C83 54 69 45 61 32Z',C.red);
  dots(body,15,54,20,31,C.pink,1.2,5);
  g.save();g.clip(body);shape('M67 62A17 17 0 1 0 67 96Z',C.cyan,null);g.restore();
  shape('M35 33L25 17Q24 13 30 15Q37 20 43 15Q48 11 53 15Q59 20 66 15Q72 13 71 17L61 33Z',C.red);
  line('M36 23L40 31M60 23L56 31',C.yellow,1.5);
  line('M37 35Q29 42 28 53M59 35Q67 42 68 53',C.yellow,3.2);
  rect(25,51,6,9,2,C.yellow);rect(65,51,6,9,2,C.yellow);
  shape('M46 34C38 23 27 25 28 32C29 39 39 38 46 34Z M50 34C58 23 69 25 68 32C67 39 57 38 50 34Z',C.yellow,null);
  shape('M40 33Q33 29 32 32Q34 34 40 33Z M56 33Q63 29 64 32Q62 34 56 33Z',C.red,null);
  ellipse(48,33,5,5,C.yellow);ellipse(48,62,18,18,C.yellow);fu();
 }
 g.restore();
}
