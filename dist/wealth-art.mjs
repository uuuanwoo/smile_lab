// Stable storage IDs preserve existing selections and particle distribution.
export const WEALTH_TOKENS=Object.freeze({coin:'金条',bill:'葫芦',ingot:'元宝',pig:'钻石'});
const FILES={coin:'gold-bar',bill:'gourd',ingot:'ingot',pig:'diamond',bag:'fortune-bag'};
const RAIN_TOKENS=['coin','bill','ingot','coin','pig','bill','coin','ingot'];
export function wealthKind(index,channel='burst',selection='mix'){
 if(Array.isArray(selection)){
  if(!selection.length)return null;
  const candidate=wealthKind(index,channel,'mix');
  return selection.includes(candidate)?candidate:selection[index%selection.length];
 }
 if(Object.hasOwn(WEALTH_TOKENS,selection))return selection;
 if(channel==='rain')return RAIN_TOKENS[index%8];
 return index%16===3?'pig':index%5===1?'ingot':index%4===2?'bill':'coin';
}
let cachedAtlas,loading;
const outlined=new Map();
export function makeWealthAtlas(){
 return cachedAtlas??=Object.fromEntries(Object.keys(FILES).map(kind=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;return [kind,canvas];
 }));
}
// Decode only once, before mounting controls or drawing any particles.
export function loadWealthAtlas(){
 return loading??=Promise.all(Object.entries(FILES).map(async([kind,file])=>{
  const image=new Image();image.src=new URL('./assets/wealth-photo/'+file+'.png',import.meta.url).href;
  await image.decode();makeWealthAtlas()[kind].getContext('2d').drawImage(image,0,0,96,96);
 }));
}
// Bounded half-pixel masks follow the uploaded silhouette. Per-frame rendering
// remains one drawImage, without paths, image decoding or pixel readbacks.
export function wealthSprite(kind,radius=0){
 const source=makeWealthAtlas()[kind],r=Math.min(6,Math.max(0,Math.round(radius*2)/2));
 if(!r)return source;
 const key=kind+'/'+r;if(outlined.has(key))return outlined.get(key);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const g=canvas.getContext('2d');
 for(let i=0;i<16;i++){const angle=i*Math.PI/8;g.drawImage(source,Math.cos(angle)*r,Math.sin(angle)*r);}
 g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,96,96);
 g.globalCompositeOperation='source-over';g.drawImage(source,0,0);
 outlined.set(key,canvas);return canvas;
}
