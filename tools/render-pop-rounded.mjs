import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {POP_WEALTH_ELEMENTS,makePopWealthAtlas,paintPopWealth} from '../dist/pop-wealth-rounded-art.mjs';
const require=createRequire(import.meta.url);
const {createCanvas,Path2D,GlobalFonts}=require(process.env.SMILE_CANVAS_MODULE||'@napi-rs/canvas');
if(process.env.SMILE_CJK_FONT)GlobalFonts.registerFromPath(process.env.SMILE_CJK_FONT,'FrontWealthCJK');
const factory=()=>createCanvas(96,96),atlas=makePopWealthAtlas(factory,Path2D);
if(makePopWealthAtlas(factory,Path2D)!==atlas)throw Error('Atlas was not cached');
const out=new URL('../dist/studies/code-pop-v3/',import.meta.url);await mkdir(out,{recursive:true});
for(const [id,canvas] of Object.entries(atlas))await writeFile(new URL(id+'.png',out),canvas.toBuffer('image/png'));
const sheet=createCanvas(1080,930),g=sheet.getContext('2d');
g.fillStyle='#f4f0e9';g.fillRect(0,0,1080,930);g.fillStyle='#8a7e86';g.font='12px sans-serif';g.fillText('FLAT POP / SOLID COLOR / 96 × 96 SPRITES',30,33);
g.fillStyle='#352e3c';g.font='600 29px FrontWealthCJK';g.fillText('圆润波普 · 六个招财元素',30,78);
let index=0;
for(const [id,meta] of Object.entries(POP_WEALTH_ELEMENTS)){
 const x=24+(index%3)*352,y=110+Math.floor(index/3)*386,w=328,h=362;index++;
 g.fillStyle='#fffaf5';g.beginPath();g.roundRect(x,y,w,h,22);g.fill();g.strokeStyle='#e5ddd7';g.lineWidth=1;g.stroke();
 const enlarged=createCanvas(192,192),eg=enlarged.getContext('2d');eg.scale(2,2);paintPopWealth(eg,id,Path2D);g.drawImage(enlarged,x+(w-192)/2,y+16,192,192);g.textAlign='center';g.fillStyle='#403444';g.font='600 20px FrontWealthCJK';g.fillText(meta.name,x+w/2,y+232);g.fillStyle='#9b8a96';g.font='12px FrontWealthCJK';g.fillText(meta.note,x+w/2,y+254);
 const sizes=[16,24,40];for(let i=0;i<sizes.length;i++){const size=sizes[i],cx=x+82+i*82;g.drawImage(atlas[id],cx-size/2,y+294-size/2,size,size);g.fillStyle='#a3919e';g.font='10px monospace';g.fillText(size+' px',cx,y+334);}
 g.textAlign='left';
}
g.fillStyle='#9b8a96';g.font='11px sans-serif';g.fillText('Solid fills + halftone dots / No gradients, no shadows / Code-drawn transparent sprites',30,913);
await writeFile(new URL('six-elements-sheet.png',out),sheet.toBuffer('image/png'));
console.log(fileURLToPath(new URL('six-elements-sheet.png',out)));
