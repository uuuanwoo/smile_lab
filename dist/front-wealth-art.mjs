// Independent art study. Not imported by the live rain / fireworks renderer.
export const FRONT_WEALTH_ELEMENTS=Object.freeze({
 ingot:{name:'元宝',note:'杏金 · 船形与圆顶'},coin:{name:'铜钱',note:'柠檬金 · 紫边与方孔'},
 bill:{name:'钞票',note:'薄荷绿 · 正面票纹'},diamond:{name:'钻石',note:'冰青蓝 · 对称切面'},
 pig:{name:'金猪',note:'粉金 · 圆鼻与金蹄'},pouch:{name:'福袋',note:'紫蓝 · 金绳与福牌'}
});
const TAU=Math.PI*2,atlases=new WeakMap();
function browserCanvas(){return document.createElement('canvas');}
export function makeFrontWealthAtlas(createCanvas=browserCanvas,Path=globalThis.Path2D){
 if(atlases.has(createCanvas))return atlases.get(createCanvas);
 const atlas={};
 for(const kind of Object.keys(FRONT_WEALTH_ELEMENTS)){
  const canvas=createCanvas();canvas.width=canvas.height=96;
  paintFrontWealth(canvas.getContext('2d'),kind,Path);atlas[kind]=canvas;
 }
 Object.freeze(atlas);atlases.set(createCanvas,atlas);return atlas;
}
export function paintFrontWealth(g,kind,Path=globalThis.Path2D){
 const linear=(x1,y1,x2,y2,colors)=>{const fill=g.createLinearGradient(x1,y1,x2,y2);colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));return fill;};
 const radial=(x,y,r,colors)=>{const fill=g.createRadialGradient(x,y,0,x,y,r);colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));return fill;};
 const path=(d,fill,stroke=null,width=1)=>{const p=new Path(d);if(fill){g.fillStyle=fill;g.fill(p);}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p);}return p;};
 const ellipse=(x,y,rx,ry,fill,stroke=null,width=1)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}};
 const rect=(x,y,w,h,r,fill,stroke=null,width=1)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}};
 const line=(d,color,width=1)=>path(d,null,color,width);
 const gold=linear(26,17,64,85,['#fff4bd','#ffdf73','#f7b632','#dc881a']);
 g.save();g.clearRect(0,0,96,96);g.lineJoin='round';g.lineCap='round';
 if(kind==='ingot'){
  // A straight-on, symmetric boat: separate rim and central dome imply depth.
  path('M10 37Q23 49 48 44Q73 49 86 37L77 69Q48 87 19 69Z',linear(48,39,48,81,['#ffdf70','#f5b02e','#d17b19']),'#c77b1e',.8);
  path('M28 45C27 27 34 19 48 18C62 19 69 27 68 45Q48 55 28 45Z',radial(40,26,36,['#fffbd8','#ffe381','#ecaa28']));
  path('M9 35Q23 49 48 45Q73 49 87 35L83 45Q69 58 48 54Q27 58 13 45Z',linear(48,34,48,58,['#fff5b7','#ffe798','#e6a331']));
  line('M11 36Q26 51 48 47Q70 51 85 36','#fff8d5',2.2);
  line('M24 68Q48 79 72 68','#ffe19a',1.8);
  path('M36 28Q39 23 46 23Q51 23 53 25Q41 24 36 28Z','#fffbe0');
  line('M19 49L23 63','#fff0b260',2);
 }else if(kind==='coin'){
  // Every filled ring uses evenodd: the square hole stays genuinely transparent.
  const ring=(radius,hole,fill)=>{g.beginPath();g.arc(48,48,radius,0,TAU);g.rect(48-hole/2,48-hole/2,hole,hole);g.fillStyle=fill;g.fill('evenodd');};
  ring(37,23,radial(34,24,64,['#ece4ff','#b39be3','#7e63b1']));
  ring(33.6,23,radial(35,25,64,['#fff7b2','#ffe06b','#d9941e']));
  ring(28.3,23,radial(38,32,50,['#fff0a0','#f9d04d','#e4ad32']));
  g.strokeStyle='#fff2bb';g.lineWidth=1.3;g.beginPath();g.arc(48,48,31.3,Math.PI*1.05,Math.PI*1.95);g.stroke();
  // Raised frame around the square opening, with no fill across the opening.
  const square=new Path('M33 33H63V63H33Z M36.5 36.5H59.5V59.5H36.5Z');g.fillStyle=linear(38,31,60,65,['#fff0a2','#f4c33e','#d18c21']);g.fill(square,'evenodd');
  line('M35 61V35H61','#fff2b9',1.3);line('M37 62H62V37','#cc8e22',1.2);
  for(const [x,y,w,h] of [[45,22,6,6],[45,68,6,6],[22,45,6,6],[68,45,6,6]])rect(x,y,w,h,1.5,'#eab236');
 }else if(kind==='bill'){
  rect(9,29,78,49,7,'#23785f');rect(8,25,80,49,7,'#419e7d');
  rect(7,21,82,49,7,linear(13,22,79,72,['#c2f9ca','#81dca9','#42b290']),'#23876c',.8);
  rect(12,26,72,39,4,'#51b68e');rect(15,29,66,33,3,linear(30,26,65,68,['#c2f5c9','#93dfb0']));
  // Large simple currency mark, drawn as paths rather than font glyphs.
  ellipse(48,45.5,13.5,16.5,'#e1ffcf');ellipse(48,45.5,11.5,14.5,linear(43,30,53,62,['#6ec299','#2c9978']));
  line('M42 36L48 44L54 36M48 44V55M42 46H54M42 50H54','#e6ffd4',2.3);
  for(const x of [23,73]){ellipse(x,45.5,4,5,'#4bb08b');ellipse(x,44.5,2,2.7,'#a3edbc');}
  line('M16 33H29M16 58H29M67 33H80M67 58H80','#e3ffce',1.2);
  line('M15 24H80','#e5ffdf',1.6);line('M14 73H81','#7dd8a9',1.4);
 }else if(kind==='diamond'){
  const outline='M27 18H69L86 40L48 84L10 40Z';
  path(outline,'#3d92dc','#e1ffff',1.3);
  path('M27 18L48 18L35 40H10Z',linear(16,20,36,43,['#d4ffff','#57d8ef']));
  path('M48 18H69L86 40H61Z',linear(54,18,82,42,['#9cfaff','#419ee4']));
  path('M48 18L61 40H35Z',linear(48,18,48,42,['#f2ffff','#99f1fa']));
  path('M10 40H35L48 84Z',linear(15,40,47,83,['#4bc3ed','#5278d8']));
  path('M35 40H61L48 84Z',linear(43,40,53,84,['#c7ffff','#65d8f4','#2b9ed8']));
  path('M61 40H86L48 84Z',linear(74,40,50,84,['#5dbbf1','#675dcc']));
  line('M11 40H85M27 18L35 40L48 84L61 40L69 18','#e9ffffa6',1);
  line('M28 19H68M12 40L28 20','#f2ffff',1.6);
 }else if(kind==='pig'){
  // Front-facing pink-gold pig: no side snout, tail or rotated body.
  for(const x of [31,65])rect(x-6,70,12,12,4,linear(x,70,x,83,['#ffeaa0','#e9b545']));
  path('M20 34L19 15Q19 10 26 14L39 25M76 34L77 15Q77 10 70 14L57 25',linear(48,12,48,43,['#ffd1bd','#f699a3']));
  path('M24 19L25 30L33 25Z M72 19L71 30L63 25Z','#e97a89');
  ellipse(48,51,34,29,radial(36,33,59,['#ffe4cf','#f8b2ae','#df7a8b']));
  ellipse(48,66,22,12,'#ffd1b54d');
  // A small golden forehead plate identifies the piggy bank.
  rect(39,24,18,6,3,gold);line('M42 27H54','#a46a34',1.6);
  for(const x of [34,62]){ellipse(x,43,2.7,3.3,'#5d3b3f');ellipse(x-.6,42,1,1.1,'#fff3df');}
  ellipse(48,58,19,13,'#d97888');ellipse(48,55.5,18,12,radial(41,51,28,['#ffd3bb','#f3a4a6','#e78698']));
  for(const x of [42,54]){ellipse(x,55.5,2.5,3.7,'#c6697b');ellipse(x+.3,57,1.4,2,'#d77f8c');}
  ellipse(25,53,4,2,'#f6979f66');ellipse(71,53,4,2,'#f6979f66');
  line('M23 35Q26 31 31 31','#ffe6ce88',2);
 }else if(kind==='pouch'){
  path('M36 32C29 43 14 54 17 70Q20 86 48 86Q76 86 79 70C82 54 67 43 60 32Z',radial(33,46,65,['#c2baff','#8b86e9','#5e58b2']));
  path('M36 33L25 17Q24 13 30 15Q37 20 43 15Q48 11 53 15Q59 20 66 15Q72 13 71 17L60 33Z',linear(48,13,48,35,['#bcb0ff','#8b7de1','#6558ba']));
  line('M27 17Q35 23 43 18Q48 15 53 18Q61 23 69 17','#d4ccff',1.5);
  line('M37 22L41 31M59 22L55 31','#6b5cbf',1.6);
  line('M31 48Q27 57 29 66M65 48Q69 57 67 66','#cecaff66',2);
  ellipse(48,63,18,18,'#d39729');ellipse(48,61.5,17,17,radial(42,52,31,['#fff1aa','#ffdb68','#e5af34']));
  // Draw 福 as strokes so the exported icon has no CJK font dependency.
  line('M37 51L40 53M34 56H41L35 63M37 60V72M40 62L42 65M45 52H60M47 56H58V61H47ZM45 65H60V74H45ZM52.5 65V74M45 69.5H60','#a96f28',1.8);
  // Thick gold bow and short drawstrings, symmetric from the front.
  line('M38 36Q28 43 27 54M58 36Q68 43 69 54','#d6952b',4);
  line('M38 35Q29 41 28 53M58 35Q67 41 68 53','#ffe698',2.5);
  ellipse(27.5,55,3.5,4.5,gold);ellipse(68.5,55,3.5,4.5,gold);
  path('M46 34C38 23 27 25 28 32C29 39 39 38 46 34Z M50 34C58 23 69 25 68 32C67 39 57 38 50 34Z',gold);
  path('M41 33Q34 28 32 31Q32 35 41 33Z M55 33Q62 28 64 31Q64 35 55 33Z','#8f79ba');
  ellipse(48,33,5.5,5.5,radial(46,30,9,['#fff4be','#ffdc71','#d49a30']));
 }
 g.restore();
}
