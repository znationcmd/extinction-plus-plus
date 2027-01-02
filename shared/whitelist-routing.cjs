'use strict';
const {createHash}=require('node:crypto');
const STAFF_CHANNEL='1521406705521524807';
const isReviewCard=(m,botId,row)=>m?.author?.id===botId&&m.components?.some(a=>a.components?.some(c=>c.customId==='rsswlreview:approve:'+row.id||c.customId==='rsswlreview:reject:'+row.id));
const nonce=row=>createHash('sha256').update(row.id+':staff-review').digest('hex').slice(0,24);
const pending=row=>row.status==='pending'||row.status==='game_sync_failed';
function payload(row){
 const failed=row.status==='game_sync_failed';
 return {embeds:[{title:failed?'🟡 Whitelist : synchronisation à vérifier':'📝 Demande de whitelist',description:'Joueur Discord : <@'+row.userId+'>\nCarte : '+row.map+'\nStatut : '+(failed?'Discord validé ; accès jeu non confirmé.':'en attente du staff.'),color:0xBD8B36}],components:[{type:1,components:[{type:2,style:3,custom_id:'rsswlreview:approve:'+row.id,label:failed?'Relancer la validation':'Accepter'},...(!failed?[{type:2,style:4,custom_id:'rsswlreview:reject:'+row.id,label:'Refuser'}]:[])]}],allowedMentions:{parse:[]}};
}
async function staffChannel(guild){const c=await guild.channels.fetch(STAFF_CHANNEL);if(c?.guildId!==guild.id||!c.isTextBased()||typeof c.send!=='function')throw Error('Salon staff whitelist inaccessible.');return c;}
async function publish(guild,row,save,db,ch,recent){
 ch=ch||await staffChannel(guild);
 const botId=guild.client.user.id;
 let msg=row.staffChannelId===STAFF_CHANNEL&&row.staffMessageId?await ch.messages.fetch(row.staffMessageId).catch(()=>null):null;
 if(!msg||msg.author?.id!==botId)msg=[...(recent||await ch.messages.fetch({limit:100})).values()].find(m=>isReviewCard(m,botId,row));
 if(!msg)msg=await ch.send({...payload(row),nonce:nonce(row),enforceNonce:true});
 if(row.staffMessageId!==msg.id||row.staffChannelId!==STAFF_CHANNEL){row.staffMessageId=msg.id;row.staffChannelId=STAFF_CHANNEL;await save(db);}
 return msg;
}
async function migrate({guild,db,saveDb,servers,channels}){
 const ch=await staffChannel(guild),recent=await ch.messages.fetch({limit:100}),botId=guild.client.user.id;
 let moved=0,disabled=0;
 const source=new Map();
 for(const [key,channelId] of Object.entries(channels)){
  if(!['sakhal','nasdara'].includes(key)||!channelId||channelId===STAFF_CHANNEL)continue;
  const c=await guild.channels.fetch(channelId).catch(()=>null);
  if(c?.guildId===guild.id&&c.isTextBased())source.set(key,await c.messages.fetch({limit:100}).catch(()=>[]));
 }
 const ids=new Map(servers.map(s=>[s.id,String(s.map||s.name||'').toLowerCase()]));
 for(const row of db.pendingWhitelist||[]){
  if(row.guildId!==guild.id||!pending(row)||!ids.has(row.serverId))continue;
  const key=String(row.map||'').toLowerCase();if(!['sakhal','nasdara'].includes(key))continue;
  try{
   const prev=row.staffMessageId;
   const msg=await publish(guild,row,saveDb,db,ch,recent);if(prev!==msg.id)moved++;
   for(const m of (source.get(key)||[]).values())if(isReviewCard(m,botId,row)){await m.edit({components:[]});disabled++;}
  }catch(e){console.warn('RSS whitelist staff migration deferred',key,e.code||e.name);}
 }
 console.log('RSS whitelist staff channel verified '+ch.id+' pending relocated='+moved+' old controls disabled='+disabled);
}
module.exports={STAFF_CHANNEL,isReviewCard,publish,migrate,staffChannel};
