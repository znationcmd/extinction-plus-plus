'use strict';
const RESTART_IMAGE=/^(?:extinction-dayz-restart|restart-dayz)\.(?:gif|webp|png|jpe?g)$/i;
const RESTART=/RSS RESTART (?:NASDARA|SAKHAL)|redémarre bientôt|redémarre dans|redémarrage prévu|RSS DAYZ RESTART PANEL|REDÉMARRAGES DAYZ/i;
function isRestart(message,botId){
 if(!message||message.author?.id!==botId)return false;
 const body=[message.content||'',...(message.embeds||[]).flatMap(e=>[e.title||'',e.description||'',e.footer?.text||''])].join(' ');
 return RESTART.test(body)||[...(message.attachments?.values?.()||[])].some(a=>RESTART_IMAGE.test(a.name||''))||message.embeds?.some(e=>RESTART_IMAGE.test((e.image?.url||'').split('?')[0].split('/').pop()));
}
function isPanel(m){return /RSS DAYZ RESTART PANEL|REDÉMARRAGES DAYZ/i.test([m.content||'',...(m.embeds||[]).flatMap(e=>[e.title||'',e.description||'',e.footer?.text||''])].join(' '))||[...(m.attachments?.values?.()||[])].some(a=>RESTART_IMAGE.test(a.name||''));}
async function cleanChannel(channel,botId,{limit=100,now=Date.now()}={}){
 if(!channel?.messages?.fetch||!botId)throw Error('Canal ou identité du bot manquant');
 let before,removed=0,failed=0,found=0,scanned=0,keptPanel=false;const cutoff=now-10*60*1000;
 // Traverse older pages; the previous implementation only inspected the latest 100 messages.
 for(let page=0;page<20;page++){
  const messages=await channel.messages.fetch({limit:Math.min(100,Math.max(1,limit)),...(before?{before}:{})});
  if(!messages.size)break;
  const rows=[...messages.values()].sort((a,b)=>b.createdTimestamp-a.createdTimestamp);
  before=rows.at(-1).id;scanned+=rows.length;
  for(const m of rows){
   if(isRestart(m,botId)&&isPanel(m)&&!keptPanel){keptPanel=true;continue;}
   if(m.createdTimestamp>=cutoff&&!(isRestart(m,botId)&&isPanel(m)))continue;
   // Discord's channel-pins-add system messages (type 6) are not bot authored.
   const pinNotice=(m.type===6||m.type==='ChannelPinnedMessage')&&m.author?.id===botId;
   const obsolete=isRestart(m,botId);
   if(!pinNotice&&!obsolete)continue;
   found++;
   try{
    if(obsolete&&m.pinned)await m.unpin();
    // Keep the newest restart panel, even if it is older than ten minutes.
    await m.delete();removed++;
   }catch(e){failed++;console.warn('RSS restart cleanup failed',m.id,e.code||e.message);}
  }
  if(rows.length<Math.min(100,Math.max(1,limit)))break;
 }
 return {found,removed,failed,scanned};
}
function start({client,channelIds=[],intervalMs=15*60*1000}){
 if(!client?.user?.id)throw Error('Bot non connecté');
 const ids=[...new Set(channelIds.filter(id=>/^\d{17,20}$/.test(id)))];
 let busy=false;
 const run=async()=>{if(busy)return;busy=true;try{for(const id of ids){try{const channel=await client.channels.fetch(id);await cleanChannel(channel,client.user.id);}catch(e){console.warn('RSS restart cleanup channel',id,e.code||e.message);}}}finally{busy=false;}};
 run().catch(e=>console.warn('RSS restart cleanup',e.message));
 const timer=setInterval(()=>run().catch(e=>console.warn('RSS restart cleanup',e.message)),Math.max(60000,intervalMs));timer.unref?.();return timer;
}
module.exports={isRestart,cleanChannel,start};
