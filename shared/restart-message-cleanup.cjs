'use strict';
const RESTART=/RSS RESTART (?:NASDARA|SAKHAL)|redémarre bientôt|redémarre dans|redémarrage prévu/i;
function isRestart(message,botId){
 if(!message||message.author?.id!==botId)return false;
 const body=[message.content||'',...(message.embeds||[]).flatMap(e=>[e.title||'',e.description||'',e.footer?.text||''])].join(' ');
 return RESTART.test(body);
}
async function cleanChannel(channel,botId,{keep=1,limit=100}={}){
 if(!channel?.messages?.fetch||!botId)throw Error('Canal ou identité du bot manquant');
 const messages=await channel.messages.fetch({limit:Math.min(100,Math.max(1,limit))});
 const matches=[...messages.values()].filter(m=>isRestart(m,botId)).sort((a,b)=>b.createdTimestamp-a.createdTimestamp);
 const now=Date.now();
 let removed=0,failed=0;
 for(const m of matches.filter(m=>now-m.createdTimestamp>10*60*1000)){
  try{if(m.pinned)await m.unpin();await m.delete();removed++;}catch(e){failed++;console.warn('RSS restart cleanup failed',m.id,e.code||e.message);}
 }
 return {found:matches.length,removed,failed};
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
