// Minimal flat front-view icons. Only smooth silhouettes and essential symbols.
export const POP_WEALTH_ELEMENTS=Object.freeze({ingot:{name:'元宝',note:'圆头两端 · 饱满弧线'},coin:{name:'铜钱',note:'橙色圆环 · 圆角方孔'},packet:{name:'红包',note:'大圆角 · 简单封口'},gourd:{name:'葫芦',note:'上下圆鼓 · 红绳'},pig:{name:'金猪',note:'椭圆主体 · 简单圆鼻'},pouch:{name:'福袋',note:'圆袋身 · 金绳福牌'}});
const cache=new WeakMap(),TAU=Math.PI*2;
function browserCanvas(){return document.createElement('canvas');}
export function makePopWealthAtlas(factory=browserCanvas,Path=globalThis.Path2D){
 if(cache.has(factory))return cache.get(factory);
 const out={};for(const kind of Object.keys(POP_WEALTH_ELEMENTS)){const c=factory();c.width=c.height=96;paintPopWealth(c.getContext('2d'),kind,Path);out[kind]=c;}
 Object.freeze(out);cache.set(factory,out);return out;
}
export function paintPopWealth(g,kind,Path=globalThis.Path2D){
 const C={gold:'#ffd638',orange:'#ff942e',red:'#f6474d',coral:'#ff6259',pink:'#ffa7c5',nose:'#f36399',green:'#95df65',ink:'#4c2840',white:'#fff8e7'};
 const fill=(d,color,stroke=null)=>{const p=new Path(d);g.fillStyle=color;g.fill(p);if(stroke){g.strokeStyle=stroke;g.lineWidth=1.4;g.stroke(p);}return p;};
 const oval=(x,y,rx,ry,color,stroke=null)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.4;g.stroke();}};
 const line=(d,color,width=2.4)=>{g.strokeStyle=color;g.lineWidth=width;g.stroke(new Path(d));};
 const pill=(x,y,w,h,r,color)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();};
 g.save();g.clearRect(0,0,96,96);g.lineJoin='round';g.lineCap='round';
 if(kind==='ingot'){
  oval(48,38,20,22,C.gold,C.white);
  fill('M12 34C8 34 9 44 12 50C18 69 29 79 48 79C67 79 78 69 84 50C87 44 88 34 84 34C80 34 74 44 64 47C54 50 42 50 32 47C22 44 16 34 12 34Z',C.gold,C.white);
  line('M14 39C30 57 66 57 82 39',C.orange,4.5);
 }else if(kind==='coin'){
  const body=new Path('M84 48A36 36 0 1 1 12 48A36 36 0 1 1 84 48Z M42 35H54Q61 35 61 42V54Q61 61 54 61H42Q35 61 35 54V42Q35 35 42 35Z');
  g.fillStyle=C.orange;g.fill(body,'evenodd');g.strokeStyle=C.white;g.lineWidth=1.4;g.stroke(body);
  g.strokeStyle=C.gold;g.lineWidth=2;g.beginPath();g.arc(48,48,28,0,TAU);g.stroke();
 }else if(kind==='packet'){
  fill('M36 12H60Q75 12 75 27V70Q75 85 60 85H36Q21 85 21 70V27Q21 12 36 12Z',C.coral,C.white);
  line('M23 32Q34 38 43 44Q48 48 53 44Q62 38 73 32',C.gold,2.8);
  oval(48,47,8,8,C.gold);
 }else if(kind==='gourd'){
  line('M48 19Q46 9 54 10','#42ae83',3.5);
  fill('M48 13C38 13 30 21 30 31C30 38 34 42 38 45C40 47 35 49 29 53C12 66 22 86 48 86C74 86 84 66 67 53C61 49 56 47 58 45C62 42 66 38 66 31C66 21 58 13 48 13Z',C.green,C.white);
  line('M36 44Q48 48 60 44',C.red,4);
  line('M50 46Q60 51 59 58',C.red,3);
 }else if(kind==='pig'){
  oval(48,51,36,29,C.pink,C.white);
  pill(40,27,16,4,2,C.gold);
  oval(33,45,2.7,3,C.ink);oval(63,45,2.7,3,C.ink);
  oval(48,59,20,12,C.nose);oval(42,59,2.5,3.6,C.ink);oval(54,59,2.5,3.6,C.ink);
 }else if(kind==='pouch'){
  oval(48,57,32,32,C.red,C.white);
  fill('M35 35C34 30 27 27 28 22C29 17 35 19 39 22C43 25 44 19 48 19C52 19 53 25 57 22C61 19 67 17 68 22C69 27 62 30 61 35Z',C.red,C.white);
  line('M34 35H62',C.gold,4.5);
  oval(38,35,8,5,C.gold);oval(58,35,8,5,C.gold);oval(48,35,5,5,C.gold);
  oval(48,62,15,15,C.gold);
  g.save();g.translate(48,62);g.scale(.82,.82);g.translate(-48,-62);
  line('M37 51L40 53M34 56H41L35 63M37 60V72M40 62L42 65M45 52H60M47 56H58V61H47ZM45 65H60V74H45ZM52.5 65V74M45 69.5H60',C.red,1.8);g.restore();
 }
 g.restore();
}
