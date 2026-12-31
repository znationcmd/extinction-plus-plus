'use strict';
// Art is original generated artwork; text is rendered from font outlines so Railway needs no system fontconfig.
const path=require('node:path');
const font=require('../assets/treasure/glyphs.json');
const W=640,H=360,baseCache=new Map();
function formatClock(milliseconds){const s=Math.max(0,Math.ceil(milliseconds/1000));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');}
function textPaths(str,x,y,size,color,maxWidth=380){
 const glyphs=[...String(str).slice(0,110)].map(c=>font.glyphs[c]||font.glyphs['?']);const width=glyphs.reduce((n,g)=>n+g[0],0);const scale=Math.min(size/font.units,maxWidth/Math.max(1,width));let offset=0;
 return '<g fill="'+color+'" transform="translate('+x+' '+y+') scale('+scale+' '+(-scale)+')">'+glyphs.map(([w,d])=>{const out=d?'<path transform="translate('+offset+' 0)" d="'+d+'"/>':'';offset+=w;return out;}).join('')+'</g>';
}
function svg({kind,map,name,state,deadline,now}){
 const notice=kind==='notice',accent=notice?'#ff9b72':'#c6a0ff';
 const active=state==='countdown'&&Number.isFinite(deadline)&&deadline>now;
 const clock=active?formatClock(deadline-now):state==='waiting'?'72:00:00':state==='countdown'?'00:00:00':null;
 const subtitle=notice?(state==='countdown'?'REDÉMARRAGE DANS':state==='waiting_safe'?'EN ATTENTE DU SERVEUR':state==='launched'?'REDÉMARRAGE LANCÉ':state==='failed'?'REPRISE À VÉRIFIER':'REDÉMARRAGE ANNULÉ'):(state==='countdown'?'TEMPS RESTANT':state==='waiting'?'OUVERTURE AUTOMATIQUE':state==='found'?'COFFRE TROUVÉ':state==='expired'?'TEMPS ÉCOULÉ':'CHASSE TERMINÉE');
 const title=notice?'REDÉMARRAGE': 'CHASSE AU COFFRE';
 const line2=notice?String(name||'Chasse au coffre marin').toUpperCase():'MARIN';
 return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'"><defs><linearGradient id="shade"><stop stop-color="#050810" stop-opacity=".87"/><stop offset=".74" stop-color="#050810" stop-opacity=".28"/><stop offset="1" stop-color="#050810" stop-opacity="0"/></linearGradient></defs><rect width="565" height="360" fill="url(#shade)"/><rect x="28" y="33" width="42" height="4" rx="2" fill="'+accent+'"/>'+textPaths(String(map||'DAYZ').toUpperCase(),28,61,17,accent,365)+textPaths(title,28,111,34,'#ffffff',390)+textPaths(line2,28,147,29,'#ffffff',390)+'<rect x="28" y="182" width="365" height="122" rx="10" fill="#080c16" fill-opacity=".82" stroke="'+accent+'" stroke-opacity=".55"/>'+textPaths(subtitle,42,212,16,accent,336)+(clock?textPaths(clock,42,276,51,'#ffffff',337):textPaths(state==='found'?'VICTOIRE':state==='expired'?'00:00:00':state==='waiting_safe'?'PAUSE':state==='launched'?'EN COURS':state==='failed'?'VÉRIFIER':'TERMINÉ',42,271,39,'#ffffff',337))+textPaths('CMD EXTINCTION',28,339,13,'#cbd5e1',355)+'</svg>');
}
async function base(kind){if(!['notice','hunt'].includes(kind))throw Error('Unknown artwork');if(!baseCache.has(kind))baseCache.set(kind,require('sharp')(path.join(__dirname,'../assets/treasure',kind+'.webp')).resize(W,H,{fit:'cover'}).removeAlpha().png().toBuffer());return baseCache.get(kind);}
async function render(opts){const sharp=require('sharp'),background=await base(opts.kind);const now=Number.isFinite(opts.now)?opts.now:Date.now();const active=opts.state==='countdown'&&Number.isFinite(opts.deadline)&&opts.deadline>now;
 const interval=(opts.frames??60)>15?4000:1000;
 const n=active?Math.min(15,opts.frames??60,Math.max(1,Math.ceil((opts.deadline-now)/interval)+1)):1;
 if(n>1){try{const stride=W*H*3,frames=Buffer.allocUnsafe(stride*n);for(let i=0;i<n;i++){const f=await sharp(background).composite([{input:svg({...opts,now:now+i*interval})}]).removeAlpha().raw().toBuffer();if(f.length!==stride)throw Error('Frame size');f.copy(frames,i*stride);}const gif=await sharp(frames,{raw:{width:W,height:H*n,channels:3,pageHeight:H}}).gif({delay:Array(n).fill(interval),loop:1,colours:64,dither:0,effort:1}).toBuffer();if(gif.length<7.5*1024*1024)return {attachment:gif,name:'coffre-'+opts.kind+'.gif'};}catch(e){console.warn('SHOP EVENT GIF FALLBACK',e.name);}}
 const image=await sharp(background).composite([{input:svg({...opts,now})}]).webp({quality:82}).toBuffer();return {attachment:image,name:'coffre-'+opts.kind+'.webp'};
}
module.exports={formatClock,svg,render};
