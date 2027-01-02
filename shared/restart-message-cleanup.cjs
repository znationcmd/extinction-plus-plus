'use strict';
const RESTART_IMAGE=/^(?:extinction-dayz-restart|restart-dayz)\.(?:gif|webp|png|jpe?g)$/i;
const RESTART=/RSS RESTART (?:NASDARA|SAKHAL)|redémarre bientôt|redémarre dans|redémarrage prévu|RSS DAYZ RESTART PANEL|REDÉMARRAGES DAYZ/i;
const body=m=>[m.content||'',...(m.embeds||[]).flatMap(e=>[e.title||'',e.description||'',e.footer?.text||''])].join(' ');
const attachments=m=>[...(m.attachments?.values?.()||[])];
const isPanel=m=>/RSS DAYZ RESTART PANEL|REDÉMARRAGES DAYZ/i.test(body(m))||attachments(m).some(a=>RESTART_IMAGE.test(a.name||''));
const isAnimatedPanel=m=>attachments(m).some(a=>/^(?:extinction-dayz-restart|restart-dayz)\.gif$/i.test(a.name||'')&&Number(a.size||1)>0);
function isRestart(m,botId){return m?.author?.id===botId&&(isPanel(m)||RESTART.test(body(m)));}
async function cleanChannel(channel,botId,{limit=100,now=Date.now(),keepId=null,pages=20}={}){
 if(!channel?.messages?.fetch||!botId)throw Error('Canal ou identité du bot manquant');
 let before,removed=0,failed=0,found=0;const rows=[],cutoff=now-10*60*1000;
 for(let page=0;page<pages;page++){
  const messages=await channel.messages.fetch({limit:Math.min(100,Math.max(1,limit)),...(before?{before}:{})});
  if(!messages.size)break;
  const batch=[...messages.values()].sort((a,b)=>b.createdTimestamp-a.createdTimestamp);
  before=batch.at(-1).id;rows.push(...batch);
  if(batch.length<Math.min(100,Math.max(1,limit)))break;
 }
 // Never remove the only working countdown to retain a more recently uploaded blank image.
 const panels=rows.filter(m=>m.author?.id===botId&&isPanel(m));
 const preferred=panels.find(m=>m.id===keepId&&isAnimatedPanel(m))||panels.find(isAnimatedPanel);
 for(const m of rows){
  if(m.author?.id!==botId||m.id===preferred?.id)continue;
  const panel=isPanel(m);
  if(panel&&!preferred)continue;
  if(!panel&&(m.createdTimestamp>=cutoff||!((m.type===6||m.type==='ChannelPinnedMessage')||isRestart(m,botId))))continue;
  found++;
  try{if(m.pinned)await m.unpin();await m.delete();removed++;}
  catch(e){failed++;console.warn('RSS restart cleanup failed',m.id,e.code||e.message);}
 }
 return {found,removed,failed,scanned:rows.length,kept:preferred?.id||null};
}
function start({client,channelIds=[],intervalMs=15*60*1000}){
 if(!client?.user?.id)throw Error('Bot non connecté');
 const ids=[...new Set(channelIds.filter(id=>/^\d{17,20}$/.test(id)))];let busy=false;
 const run=async()=>{if(busy)return;busy=true;try{for(const id of ids){try{const channel=await client.channels.fetch(id);const r=await cleanChannel(channel,client.user.id);console.log('RSS restart cleanup',id,JSON.stringify(r));}catch(e){console.warn('RSS restart cleanup channel',id,e.code||e.message);}}}finally{busy=false;}};
 run().catch(e=>console.warn('RSS restart cleanup',e.message));
 const timer=setInterval(()=>run().catch(e=>console.warn('RSS restart cleanup',e.message)),Math.max(60000,intervalMs));timer.unref?.();return timer;
}
module.exports={isRestart,isPanel,isAnimatedPanel,cleanChannel,start};
