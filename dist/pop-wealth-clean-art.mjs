// Minimal flat front-view icons. Only smooth silhouettes and essential symbols.
export const POP_WEALTH_ELEMENTS=Object.freeze({ingot:{name:'元宝',note:'宽扁船形'},coin:{name:'铜钱',note:'橙色方孔钱'},packet:{name:'红包',note:'圆角封袋'},gourd:{name:'葫芦',note:'小圆肚 · 大圆肚'},pig:{name:'金猪',note:'椭圆小猪'},pouch:{name:'福袋',note:'束口圆袋'}});
const cache=new WeakMap(),TAU=Math.PI*2;
function browserCanvas(){return document.createElement('canvas');}
export function makePopWealthAtlas(factory=browserCanvas,Path=globalThis.Path2D){
 if(cache.has(factory))return cache.get(factory);
 const out={};for(const kind of Object.keys(POP_WEALTH_ELEMENTS)){const c=factory();c.width=c.height=96;paintPopWealth(c.getContext('2d'),kind,Path);out[kind]=c;}
 Object.freeze(out);cache.set(factory,out);return out;
}
export function paintPopWealth(g,kind,Path=globalThis.Path2D){
 const C={gold:'#ffd13c',orange:'#ff8e2b',red:'#f54d49',coral:'#ff7161',pink:'#f6a4ba',nose:'#f56b98',green:'#8fce5b',ink:'#4c2840',white:'#fff8e7'};
 const fill=(d,color,stroke=null)=>{const p=new Path(d);g.fillStyle=color;g.fill(p);if(stroke){g.strokeStyle=stroke;g.lineWidth=1.4;g.stroke(p);}return p;};
 const oval=(x,y,rx,ry,color,stroke=null)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.4;g.stroke();}};
 const line=(d,color,width=2.4)=>{g.strokeStyle=color;g.lineWidth=width;g.stroke(new Path(d));};
 const pill=(x,y,w,h,r,color)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();};
 g.save();g.clearRect(0,0,96,96);g.lineJoin='round';g.lineCap='round';
 if(kind==='ingot'){
  // A low central mound and a broad hull read as yuanbao, rather than an egg cup.
  fill('M27 46C28 32 35 28 48 28C61 28 68 32 69 46Z',C.gold);
  fill('M9 38C7 34 13 33 17 37C34 51 62 51 79 37C83 33 89 34 87 38L79 63C77 70 70 76 63 76H33C26 76 19 70 17 63Z',C.gold);
  line('M16 41C33 55 63 55 80 41',C.orange,4);
 }else if(kind==='coin'){
  const body=new Path('M84 48A36 36 0 1 1 12 48A36 36 0 1 1 84 48Z M41 36H55Q60 36 60 41V55Q60 60 55 60H41Q36 60 36 55V41Q36 36 41 36Z');
  g.fillStyle=C.orange;g.fill(body,'evenodd');
  g.strokeStyle=C.gold;g.lineWidth=3;g.beginPath();g.arc(48,48,28.5,0,TAU);g.stroke();
  for(const [x,y,w,h] of [[44,22,8,4],[44,70,8,4],[22,44,4,8],[70,44,4,8]])pill(x,y,w,h,2,C.gold);
 }else if(kind==='packet'){
  fill('M32 13H64C73 13 78 19 78 28V70C78 80 73 85 64 85H32C23 85 18 80 18 70V28C18 19 23 13 32 13Z',C.red);
  fill('M32 13H64C73 13 78 19 78 28L55 43C50 46 46 46 41 43L18 28C18 19 23 13 32 13Z',C.coral);
  oval(48,45,10,10,C.gold);
 }else if(kind==='gourd'){
  line('M48 22C44 13 47 10 54 11','#42a67a',4);
  fill('M48 18C37 18 30 26 32 36C33 43 40 44 40 49C40 53 25 52 22 65C18 80 31 87 48 87C65 87 78 80 74 65C71 52 56 53 56 49C56 44 63 43 64 36C66 26 59 18 48 18Z',C.green);
  line('M37 48C44 51 52 51 59 48',C.red,5);
  line('M51 50C59 55 60 58 58 62',C.red,3.5);
 }else if(kind==='pig'){
  oval(48,51,37,29,C.pink);
  // One oval, two eyes, one generous snout; the slot is a single golden pill.
  pill(40,27,16,5,2.5,C.gold);
  oval(35,41,2.8,3,C.ink);oval(61,41,2.8,3,C.ink);
  oval(48,58,22,14,C.nose);oval(42,58,2.7,3.5,C.ink);oval(54,58,2.7,3.5,C.ink);
 }else if(kind==='pouch'){
  // A continuous soft outline: bag and gathered neck join as one silhouette.
  fill('M34 34C34 30 29 25 31 21C33 17 41 25 48 25C55 25 63 17 65 21C67 25 62 30 62 34C62 40 79 47 80 63C82 81 67 88 48 88C29 88 14 81 16 63C17 47 34 40 34 34Z',C.red);
  line('M35 36H61',C.gold,5);
  line('M47 36C36 26 28 31 32 36C35 40 41 38 47 36M49 36C60 26 68 31 64 36C61 40 55 38 49 36',C.gold,3.2);
  oval(48,36,3.8,3.8,C.gold);
  oval(48,64,16,16,C.gold);
  g.save();g.translate(48,64);g.scale(.78,.78);g.translate(-48,-62);
  line('M37 51L40 53M34 56H41L35 63M37 60V72M40 62L42 65M45 52H60M47 56H58V61H47ZM45 65H60V74H45ZM52.5 65V74M45 69.5H60',C.red,2);g.restore();
 }
 g.restore();
}
