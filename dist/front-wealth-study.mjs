import {FRONT_WEALTH_ELEMENTS,makeFrontWealthAtlas} from './front-wealth-art.mjs';
const atlas=makeFrontWealthAtlas(),container=document.getElementById('elements');
for(const [id,meta] of Object.entries(FRONT_WEALTH_ELEMENTS)){
 const card=document.createElement('article');card.className='card';
 const large=document.createElement('div');large.className='large';const icon=document.createElement('canvas');icon.width=icon.height=96;icon.setAttribute('role','img');icon.setAttribute('aria-label',meta.name+'代码绘制正视图');icon.getContext('2d').drawImage(atlas[id],0,0);large.append(icon);
 const caption=document.createElement('div');caption.className='caption';const title=document.createElement('h2');title.textContent=meta.name;const note=document.createElement('p');note.textContent=meta.note;const link=document.createElement('a');link.className='download';link.textContent='96×96 透明图 ↓';link.href='./studies/code-front-v1/'+id+'.png';link.download='front-'+id+'-96.png';caption.append(title,note,link);
 const samples=document.createElement('div');samples.className='samples';for(const size of [16,24,40]){const item=document.createElement('div');item.className='sample';const canvas=document.createElement('canvas');canvas.width=canvas.height=size;canvas.style.width=canvas.style.height=size+'px';canvas.getContext('2d').drawImage(atlas[id],0,0,size,size);canvas.setAttribute('aria-hidden','true');const label=document.createElement('span');label.textContent=size+' px';item.append(canvas,label);samples.append(item);}
 card.append(large,caption,samples);container.append(card);
}
for(const button of document.querySelectorAll('button[data-bg]'))button.onclick=()=>{document.body.dataset.bg=button.dataset.bg;for(const b of document.querySelectorAll('button[data-bg]'))b.setAttribute('aria-pressed',String(b===button));};
