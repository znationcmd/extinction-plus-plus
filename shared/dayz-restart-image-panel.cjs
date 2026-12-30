'use strict';
const {AttachmentBuilder}=require('discord.js');
const {renderCountdownGif}=require('./dayz-restart-countdown-image.cjs');
const CHANNEL='1517230501360963676';
const MARKER='RSS DAYZ RESTART PANEL';
const MAPS=['NASDARA','SAKHAL'];
let busy=false,timer=null;
function nextFromParis(hhmm,now=Date.now()){
 const m=/^(\d{1,2}):(\d{2})$/.exec(hhmm||'');if(!m||+m[1]>23||+m[2]>59)return null;
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const parts=Object.fromEntries(fmt.formatToParts(new Date(now)).map(x=>[x.type,x.value]));
 // Search in absolute minutes to correctly handle DST and the next day.
 for(let t=Math.floor(now/60000)*60000;t<now+49*3600000;t+=60000){
  if(t<=now)continue;
  const p=Object.fromEntries(fmt.formatToParts(new Date(t)).map(x=>[x.type,x.value]));
  if(+p.hour===+m[1]&&+p.minute===+m[2])return t;
 }
 return null;
}
function extract(message,now=Date.now()){
 const body=[message.content||'',...(message.embeds||[]).flatMap(e=>[e.title||'',e.description||'',...(e.fields||[]).map(f=>f.name+' '+f.value),e.footer?.text||''])].join('\n');
 if(!body.includes(MARKER))return null;
 const rows=[];
 for(const name of MAPS){
  const pos=body.toUpperCase().indexOf(name);
  if(pos<0)return null;
  const other=MAPS.filter(n=>n!==name).map(n=>body.toUpperCase().indexOf(n,pos+name.length)).filter(i=>i>pos);const chunk=body.slice(pos,other.length?Math.min(...other):pos+220);
  const hhmm=chunk.match(/(?:[01]?\d|2[0-3]):[0-5]\d/g)?.at(-1);
  if(!hhmm)return null;
  const next=nextFromParis(hhmm,now);if(!next)return null;
  rows.push({name,next});
 }
 return rows;
}
async function tick(client){
 if(busy||!client?.user?.id)return;busy=true;
 try{
  const ch=await client.channels.fetch(CHANNEL);
  if(!ch?.messages?.fetch)return;
  const recent=await ch.messages.fetch({limit:100});
  const message=recent.find(m=>m.author?.id===client.user.id&&[m.content||'',...(m.embeds||[]).flatMap(e=>[e.title||'',e.description||'',e.footer?.text||''])].join(' ').includes(MARKER));
  if(!message){console.warn('RSS restart GIF: panel not found among last 100 messages');return;}
  const rows=extract(message);
  if(!rows){console.warn('RSS restart GIF: schedule could not be parsed from existing panel');return;}
  const gif=await renderCountdownGif(rows,{frames:10,now:Date.now()});
  const attachment=new AttachmentBuilder(gif,{name:'extinction-dayz-restart.gif'});
  const embed={title:'⏱️ REDÉMARRAGES DAYZ — COMPTE À REBOURS',description:rows.map(r=>'**'+r.name+' — PLAYSTATION** : <t:'+Math.floor(r.next/1000)+':R> · <t:'+Math.floor(r.next/1000)+':t>').join('\n'),image:{url:'attachment://extinction-dayz-restart.gif'},footer:{text:MARKER},color:0x7037ad};
  await message.edit({content:'',embeds:[embed],files:[attachment],attachments:[],allowedMentions:{parse:[]}});
  console.log('RSS restart GIF updated',message.id,rows.map(r=>r.name+':'+new Date(r.next).toISOString()).join(' '));
 }catch(e){console.warn('RSS restart GIF update failed',e.code||e.message);}
 finally{busy=false;}
}
function start(client){if(timer)return;setTimeout(()=>tick(client),15000).unref?.();timer=setInterval(()=>tick(client),60000);timer.unref?.();}
module.exports={start,tick,extract,nextFromParis};
