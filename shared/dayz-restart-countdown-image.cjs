'use strict';
const sharp=require('sharp');
function clock(target,now){const s=Math.max(0,Math.ceil((target-now)/1000));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');}
async function renderCountdownGif(rows,{now=Date.now(),frames=60,width=600,background=null}={}){
 if(!Array.isArray(rows)||rows.length!==2||rows.some(r=>!r||!['SAKHAL','NASDARA'].includes(r.name)||!Number.isFinite(r.next)||r.next<=0)||new Set(rows.map(r=>r.name)).size!==2)throw Error('Deux cartes et leurs horaires vérifiés sont requis');
 if(!Number.isInteger(frames)||frames<1||frames>60)throw Error('Nombre d’images invalide');
 if(!background)throw Error('Illustration originale indisponible : panneau conservé');
 const meta=await sharp(background).metadata();
 if(meta.width/meta.height>0.95)throw Error('Archive originale recadrée en paysage : source portrait nécessaire');
 const height=Math.round(width*meta.height/meta.width);
 const base=await sharp(background).resize(width,height).removeAlpha().toBuffer();
 const framesRaw=[];
 for(let i=0;i<frames;i++){
 const labels=['SAKHAL','NASDARA'].map((name,j)=>{const r=rows.find(x=>x.name===name),y=height*(j===0?.45:.76),color=j===0?'#64d6ff':'#ffb52e';return '<rect x="'+width*.055+'" y="'+(y-height*.047)+'" width="'+width*.47+'" height="'+height*.094+'" fill="#171717"/><text x="'+width*.29+'" y="'+(y+width*.018)+'" text-anchor="middle" fill="'+color+'" font-family="sans-serif" font-size="'+width*.058+'">'+clock(r.next,now+i*1000)+'</text>';}).join('');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'">'+labels+'</svg>';
 framesRaw.push(await sharp(base).composite([{input:Buffer.from(svg)}]).removeAlpha().raw().toBuffer());
 }
 return sharp(Buffer.concat(framesRaw),{raw:{width,height:height*framesRaw.length,channels:3,pageHeight:height}}).gif({delay:Array(framesRaw.length).fill(1000),loop:0,colours:128,effort:1}).toBuffer();
}
module.exports={clock,renderCountdownGif};
