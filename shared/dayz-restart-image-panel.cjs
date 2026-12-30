'use strict';
const {AttachmentBuilder}=require('discord.js');
const {renderCountdownGif}=require('./dayz-restart-countdown-image.cjs');
const CHANNEL='1517230501360963676';
const MARKER='RSS DAYZ RESTART PANEL';
const MAPS=['NASDARA','SAKHAL'];
let busy=false,timer=null,readArchive=null;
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
 const embeds=message.embeds||[];
 const body=[message.content||'',...(message.attachments?.values?Array.from(message.attachments.values()).map(a=>a.description||''):[]),...embeds.flatMap(e=>[e.title||'',e.description||'',...(e.fields||[]).map(f=>f.name+' '+f.value),e.footer?.text||''])].join('\n');
 if(!body.includes(MARKER))return null;
 const rows=[];
 for(const name of MAPS){
  const pos=body.toUpperCase().indexOf(name);
  if(pos<0)return null;
  const section=body.slice(pos+name.length);
  const hhmm=section.match(/(?:[01]?\d|2[0-3]):[0-5]\d/)?.[0];
  const stamp=section.match(/<t:(\d{10}):[Rtf]>/)?.[1];
  const next=stamp&&Number(stamp)*1000>now?Number(stamp)*1000:nextFromParis(hhmm,now);
  if(!next){console.warn('RSS restart GIF missing time for '+name,JSON.stringify(section.slice(0,100)));return null;}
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
  const message=recent.find(m=>m.author?.id===client.user.id&&[m.content||'',...Array.from(m.attachments?.values?.()||[]).map(a=>a.description||''),...(m.embeds||[]).flatMap(e=>[e.title||'',e.description||'',e.footer?.text||''])].join(' ').includes(MARKER));
  if(!message){console.warn('RSS restart GIF: panel not found among last 100 messages');return;}
  const rows=extract(message);
  if(!rows){console.warn('RSS restart GIF: schedule could not be parsed from existing panel');return;}
  const archive=readArchive?await readArchive():null;
  const base64=archive?.restartImageArchive?.imageBase64;
  const background=base64?Buffer.from(base64,'base64'):null;
  const gif=await renderCountdownGif(rows,{frames:10,now:Date.now(),background});
  const attachment=new AttachmentBuilder(gif,{name:'extinction-dayz-restart.gif',description:MARKER+' '+rows.map(r=>r.name+' <t:'+Math.floor(r.next/1000)+':R> '+new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(r.next))).join(' ')});
  await message.edit({content:'',embeds:[],files:[attachment],attachments:[],allowedMentions:{parse:[]}});
  console.log('RSS restart GIF updated',message.id,rows.map(r=>r.name+':'+new Date(r.next).toISOString()).join(' '));
 }catch(e){console.warn('RSS restart GIF update failed',e.code||e.message);}
 finally{busy=false;}
}
function start(client,loadDb){if(timer)return;readArchive=loadDb;setTimeout(()=>tick(client),15000).unref?.();timer=setInterval(()=>tick(client),60000);timer.unref?.();}
module.exports={start,tick,extract,nextFromParis};
