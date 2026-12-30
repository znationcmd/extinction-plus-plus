'use strict';
const sharp=require('sharp');
function clock(target,now){const s=Math.max(0,Math.ceil((target-now)/1000));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');}
async function renderCountdownGif(rows,{now=Date.now(),frames=60,width=800,background=null}={}){
 if(!Array.isArray(rows)||rows.length!==2||rows.some(r=>!r||!/^[A-Z0-9 _-]{2,45}$/.test(r.name)||!Number.isFinite(r.next)||r.next<=0))throw Error('Deux cartes et leurs horaires vérifiés sont requis');
 if(!Number.isInteger(frames)||frames<1||frames>60)throw Error('Nombre d’images invalide');
 const height=380;
 const framesRaw=[];
 for(let i=0;i<frames;i++){
  const labels=rows.map((r,j)=>{const y=130+j*118;return '<rect x="28" y="'+(y-55)+'" width="744" height="103" rx="14" fill="#101827" fill-opacity="0.58" stroke="'+(r.name==='NASDARA'?'#45dc83':'#60a5fa')+'" stroke-width="2"/><text x="52" y="'+(y-13)+'" fill="#fff" font-family="sans-serif" font-size="24" font-weight="bold">'+r.name+'</text><text x="52" y="'+(y+22)+'" fill="#c4b5fd" font-family="sans-serif" font-size="18">PROCHAIN REDÉMARRAGE</text><text x="744" y="'+(y+15)+'" text-anchor="end" fill="'+(r.name==='NASDARA'?'#45dc83':'#60a5fa')+'" font-family="monospace" font-size="43" font-weight="bold">'+clock(r.next,now+i*1000)+'</text>';}).join('');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><rect width="100%" height="100%" fill="#130d2d" opacity="0.16"/><text x="400" y="46" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="30" font-weight="bold">⏱ REDÉMARRAGES DAYZ</text>'+labels+'<text x="400" y="363" text-anchor="middle" fill="#a78bfa" font-family="sans-serif" font-size="17">EXTINCTION++ RSS</text></svg>';
  framesRaw.push(await (background?sharp(background).resize(width,height,{fit:'cover'}).composite([{input:Buffer.from(svg)}]):sharp(Buffer.from(svg))).removeAlpha().raw().toBuffer());
 }
 return sharp(Buffer.concat(framesRaw),{raw:{width,height:height*framesRaw.length,channels:3,pageHeight:height}}).gif({delay:Array(framesRaw.length).fill(1000),loop:0,colours:128,effort:1}).toBuffer();
}
module.exports={clock,renderCountdownGif};
