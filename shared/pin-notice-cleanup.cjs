'use strict';
// Delete only Discord system notices generated when THIS bot pins a message.
// Never unpin or delete the pinned message itself, or any ordinary user/bot post.
const isOwnPinNotice=(m,botId)=>Boolean(m&&m.author?.id===botId&&(m.type===6||m.type==='ChannelPinnedMessage'));
async function cleanChannel(channel,botId,{pages=10}={}){
 let before,removed=0,failed=0,scanned=0;
 for(let page=0;page<pages;page++){
  const batch=await channel.messages.fetch({limit:100,...(before?{before}:{})});
  if(!batch.size)break;
  const items=[...batch.values()].sort((a,b)=>b.createdTimestamp-a.createdTimestamp);
  before=items.at(-1)?.id;scanned+=items.length;
  for(const m of items){
   if(!isOwnPinNotice(m,botId))continue;
   try{await m.delete();removed++;}catch(e){failed++;console.warn('Pin notice cleanup failed',channel.id,m.id,e.code||e.message);}
  }
  if(items.length<100)break;
 }
 return {scanned,removed,failed};
}
function start(client,{intervalMs=60*60*1000,maxChannels=250}={}){
 if(!client?.user?.id)throw Error('Discord bot not ready');
 let busy=false;
 const run=async()=>{
  if(busy)return;busy=true;
  try{
   const channels=new Map();
   for(const guild of client.guilds.cache.values()){
    const fetched=await guild.channels.fetch().catch(e=>{console.warn('Pin notice guild fetch failed',guild.id,e.code||e.message);return null;});
    for(const channel of fetched?.values()||[]){
     if(channel?.messages?.fetch&&channel?.viewable!==false)channels.set(channel.id,channel);
    }
   }
   let total=0,errors=0;
   for(const channel of [...channels.values()].slice(0,maxChannels)){
    try{const r=await cleanChannel(channel,client.user.id);total+=r.removed;errors+=r.failed;}
    catch(e){errors++;console.warn('Pin notice channel cleanup failed',channel.id,e.code||e.message);}
   }
   console.log('Pin notice cleanup completed',{channels:Math.min(channels.size,maxChannels),removed:total,errors});
  }finally{busy=false;}
 };
 run().catch(e=>console.warn('Pin notice cleanup failed',e.message));
 const timer=setInterval(()=>run().catch(e=>console.warn('Pin notice cleanup failed',e.message)),Math.max(300000,intervalMs));
 timer.unref?.();return timer;
}
module.exports={start,cleanChannel,isOwnPinNotice};
