'use strict';
const sharp=require('sharp');
const FRAMES=30,WIDTH=480;
// Render only a small clock area over the original portrait, without font or network dependencies.
const DIGITS={'0':'abcedf','1':'bc','2':'abdeg','3':'abcdg','4':'bcfg','5':'acdfg','6':'acdefg','7':'abc','8':'abcdefg','9':'abcdfg','-':'g'};
function clock(next,at){if(!Number.isFinite(next))return '--:--:--';const s=Math.max(0,Math.ceil((next-at)/1000));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');}
function draw(buffer,w,h,x,y,str,color){
 const scale=Math.max(1,Math.round(w/480)),dw=14*scale,dh=24*scale,gap=5*scale;
 const widths=[...str].map(c=>c===':'?5*scale:dw);
 let left=Math.round(x-(widths.reduce((a,b)=>a+b,0)+(str.length-1)*gap)/2),top=Math.round(y-dh/2);
 const rgb=Buffer.from(color.replace('#',''),'hex');
 const rect=(x,y,rw,rh)=>{for(let yy=Math.max(0,y);yy<Math.min(h,y+rh);yy++)for(let xx=Math.max(0,x);xx<Math.min(w,x+rw);xx++){const o=(yy*w+xx)*3;buffer[o]=rgb[0];buffer[o+1]=rgb[1];buffer[o+2]=rgb[2];}};
 const t=2*scale;
 for(const [i,c] of [...str].entries()){
  if(c===':'){rect(left+scale,top+7*scale,3*scale,3*scale);rect(left+scale,top+16*scale,3*scale,3*scale);}
  else{const pieces=DIGITS[c]||'';for(const seg of pieces){const dims={a:[left+t,top,dw-2*t,t],b:[left+dw-t,top+t,t,dh/2-2*t],c:[left+dw-t,top+dh/2+t,t,dh/2-2*t],d:[left+t,top+dh-t,dw-2*t,t],e:[left,top+dh/2+t,t,dh/2-2*t],f:[left,top+t,t,dh/2-2*t],g:[left+t,top+dh/2-t/2,dw-2*t,t]}[seg];rect(...dims);}}
  left+=widths[i]+gap;
 }
}
let cached=null,source=null;
async function prepare(image){
 if(source===image&&cached)return cached;
 const {data,info}=await sharp(image).resize({width:WIDTH}).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
 if(info.channels!==3)throw Error('Art RGB invalide');
 cached={data,w:info.width,h:info.height};source=image;return cached;
}
async function render(base,rows,start,frameCount=FRAMES){
 const {data,w,h}=base,frames=Buffer.alloc(data.length*frameCount),positions={SAKHAL:[.288,.45,'#64d6ff'],NASDARA:[.288,.758,'#ffb52e']};
 for(let j=0;j<frameCount;j++){
  const frame=frames.subarray(j*data.length,(j+1)*data.length);data.copy(frame);
  for(const r of rows){const p=positions[r.map];if(p)draw(frame,w,h,w*p[0],h*p[1],clock(r.next,start+j*1000),p[2]);}
 }
 return sharp(frames,{raw:{width:w,height:h*frameCount,channels:3,pageHeight:h}}).gif({delay:Array(frameCount).fill(1000),loop:1,colours:96,dither:0,effort:1}).toBuffer();
}
module.exports={FRAMES,clock,prepare,render};
