'use strict';
const rcon=require('./rcon-tools'),pos=require('./cmd-dayz-positions.cjs');
const {createHash}=require('node:crypto');
const {STAFF_CHANNEL,isReviewCard}=require('./whitelist-routing.cjs');
const active=new Set();
const gameConfirmed=row=>['approved_nitrado','approved_file'].includes(row.status)&&!!row.gameSyncedAt;
const isSakhal=server=>server?.whitelistEnabled&&server.game==='dayz_ps'&&pos.target(server)?.key==='sakhal';
const safeId=(g,id)=>g+':'+id;
const nonce=(row,kind)=>createHash('sha256').update(row.id+':'+kind).digest('hex').slice(0,24);
const transient=e=>['AbortError','TimeoutError'].includes(e?.name)||e?.status===429||e?.status===503||e?.status>=500||['ETIMEDOUT','ECONNRESET','EAI_AGAIN','UND_ERR_CONNECT_TIMEOUT','55P03','57014','40001','40P01'].includes(e?.code)||/fetch failed|timeout|temporair|non confirmée|a changé entre-temps|SQL|occupé/i.test(e?.message||'');
function retryState(row,error,now=Date.now()){
 const attempts=(Number(row.syncAttempts)||0)+1;row.syncAttempts=attempts;
 row.status='game_sync_failed';row.syncError='Synchronisation Nitrado non confirmée.';
 const retry=!row.gameSyncedAt&&transient(error)&&attempts<12&&now-Date.parse(row.reviewedAt||row.discordApprovedAt)<48*3600000;
 row.syncRetryStopped=!retry;
 if(retry){const delay=Math.min(1800000,60000*2**Math.min(attempts-1,5));row.syncRetryAt=Math.max(now+delay,Number(error?.retryAt)||0)+2000;}
 else row.syncRetryAt=null;
 return retry;
}
async function notify({guild,db,row,server,saveDb,decision}){
 const mapName=String(row.map||server?.map||server?.name||'ton serveur DayZ');
 const confirmed=gameConfirmed(row);
 if(decision==='approve'){
  const title=confirmed?'✅ Whitelist acceptée — accès jeu confirmé':'🟡 Whitelist acceptée — synchronisation en attente';
  const description=confirmed?'Ta demande de whitelist pour **'+mapName+'** a été acceptée par un administrateur. Ton inscription a été confirmée côté serveur. Tu peux essayer de te connecter !':'Ta demande de whitelist pour **'+mapName+'** a été acceptée par un administrateur et ton rôle Discord a été attribué. L’accès en jeu n’est pas encore confirmé ; attends la synchronisation Nitrado.';
  const field=confirmed?'whitelistGameDmSentAt':'whitelistPendingDmSentAt';
  if(!row[field]&&!(confirmed&&row.whitelistDmSentAt&&!row.syncRecoveredAt)){
   try{const member=await guild.members.fetch(row.userId);await member.send({embeds:[{title,description,color:confirmed?0x247765:0xD6A444,footer:{text:'EXTINCTION++ RSS • Whitelist'}}],allowedMentions:{parse:[]},nonce:nonce(row,field),enforceNonce:true});row[field]=new Date().toISOString();row.whitelistDmSentAt=row[field];await saveDb(db);console.log('RSS whitelist DM sent map='+mapName+' status='+row.status);}
   catch(e){console.warn('RSS whitelist DM failed map='+mapName+' code='+(e?.code||e?.name||'unknown'));}
  }
 }
 const channelId=guild.id===String(process.env.GUILD_ID||'')&&['sakhal','nasdara'].includes(pos.target(server)?.key)?STAFF_CHANNEL:server?.rssDayzFeeds?.whitelistChannelId;if(!channelId)return;
 try{
  const ch=await guild.channels.fetch(channelId);if(ch?.guildId!==guild.id||!ch.isTextBased())return;
  const title=row.status==='rejected'?'❌ Whitelist refusée':confirmed?'✅ Whitelist : inscription jeu vérifiée':'🟡 Whitelist : Discord validé, jeu non confirmé';
  const payload={embeds:[{title,description:'Joueur Discord : <@'+row.userId+'>\nCarte : '+mapName, color:row.status==='rejected'?0xC44A4A:confirmed?0x247765:0xD6A444}],components:[],allowedMentions:{parse:[]}};
  // Correct the original pending card if we can identify its exact request ID.
  const messages=await ch.messages.fetch({limit:100}).catch(()=>null);
  const direct=row.staffChannelId===STAFF_CHANNEL&&row.staffMessageId?await ch.messages.fetch(row.staffMessageId).catch(()=>null):null;
  const original=direct?.author?.id===guild.client.user.id?direct:messages?.find(m=>isReviewCard(m,guild.client.user.id,row));
  if(original)await original.edit(payload);
  else if(!row.whitelistResultPostedAt){await ch.send({...payload,nonce:nonce(row,'result'),enforceNonce:true});}
  row.whitelistResultPostedAt=new Date().toISOString();await saveDb(db);
 }catch(e){console.warn('RSS whitelist channel update failed map='+mapName+' code='+(e?.code||e?.name||'unknown'));}
}
async function syncNitrado({db,server,row,saveDb,recovery=false,sync=require('./nitrado-whitelist').sync}){
 let result;
 try{result=await sync({db,server:{...server,guildId:row.guildId},row,saveDb});}
 catch(error){
  if(isSakhal(server)){const pending=retryState(row,error);await saveDb(db);console.warn('RSS whitelist Sakhal '+(pending?'retry scheduled':'manual review required')+' request='+row.id+' status='+(error?.status||error?.code||error?.name||'unknown')+' retryAt='+(row.syncRetryAt?new Date(row.syncRetryAt).toISOString():'none'));}
  else{row.status='game_sync_failed';row.syncError='Synchronisation Nitrado non confirmée. Vérifie la liste et relance la validation.';await saveDb(db);}
  return false;
 }
 row.gameEntry=result.entry;row.status='approved_nitrado';row.gameSyncedAt=new Date().toISOString();row.syncError=null;row.syncRetryAt=null;row.syncRetryStopped=false;
 if(recovery)row.syncRecoveredAt=row.gameSyncedAt;
 await saveDb(db);
 console.log('RSS whitelist '+(pos.target(server)?.key||'unknown')+' Nitrado entry verified '+(recovery?'recovery':'staff')+' request='+row.id+' count='+result.count);
 return true;
}
async function review({guild,db,requestId,decision,actorId,saveDb}){
 const row=(db.pendingWhitelist||[]).find(r=>r.id===requestId&&r.guildId===guild.id);if(!row)throw Error('Demande introuvable.');if(!['approve','reject'].includes(decision))throw Error('Décision invalide.');
 const key=safeId(guild.id,requestId);if(active.has(key))throw Error('Synchronisation déjà en cours.');active.add(key);
 try{
  const server=rcon.findServer(db,guild.id,row.serverId||row.server);let result;
  if(decision==='approve'){
   if(row.status==='approved_nitrado'&&row.gameSyncedAt)return 'Cette demande a déjà été synchronisée dans Nitrado.';
   if(row.status==='rejected')throw Error('Cette demande a été refusée.');
   const member=await guild.members.fetch(row.userId),role=db.guilds[guild.id]?.roles?.whitelist;if(!role||role===guild.id)throw Error('Rôle whitelist absent.');
   if(!member.roles.cache?.has(role))await member.roles.add(role);
   row.discordApprovedAt||=new Date().toISOString();row.reviewedAt=new Date().toISOString();row.reviewedBy=actorId;
   if(server&&pos.target(server)&&server.whitelistEnabled){
    if(isSakhal(server)){row.status='game_sync_failed';row.syncRetryAt=Date.now();row.syncRetryStopped=false;row.syncAttempts=0;await saveDb(db);}
    if(!await syncNitrado({db,server,row,saveDb})){
     throw Error(isSakhal(server)&&!row.syncRetryStopped?'🟡 Rôle Discord attribué. Nitrado temporairement indisponible : nouvelle tentative automatique ; accès jeu non confirmé.':'Rôle Discord attribué, mais écriture Nitrado non confirmée. Relance la validation après vérification.');
    }
    result='Rôle Discord attribué et PSN retrouvé dans la whitelist Nitrado active. Vérifie la connexion en jeu.';
   }else if(server?.whitelistEnabled&&server.whitelistPath){
    try{row.gameEntry=await require('./game-files').whitelist(db,{...server,guildId:guild.id},row.pseudo);row.status='approved_file';row.gameSyncedAt=new Date().toISOString();row.syncError=null;result='Rôle Discord attribué et entrée vérifiée dans le fichier whitelist.';}
    catch{row.status='game_sync_failed';row.syncError='Synchronisation FTP non confirmée.';await saveDb(db);throw Error('Rôle Discord attribué, mais synchronisation du jeu échouée.');}
   }else{row.status='approved_discord';result='Rôle Discord attribué. Accès en jeu non confirmé.';}
  }else{if(row.discordApprovedAt||row.status?.startsWith('approved'))throw Error('Validation déjà effectuée. Retire explicitement les accès Discord et jeu.');row.status='rejected';result='Demande refusée.';}
  row.reviewedAt=new Date().toISOString();row.reviewedBy=actorId;await saveDb(db);await notify({guild,db,row,server,saveDb,decision});return result;
 }finally{active.delete(key);}
}
let recovering=false;
async function retryFailed({client,loadDb,saveDb,now=Date.now(),sync}){
 if(recovering)return false;recovering=true;
 try{
  const gid=String(process.env.GUILD_ID||'');if(!gid)return false;
  const cooldown=require('./nitrado-api').cooldownUntil?.()||0;if(cooldown>now)return false;
  const db=await loadDb(),role=db.guilds?.[gid]?.roles?.whitelist;if(!role||role===gid)return false;
  const candidates=(db.pendingWhitelist||[]).filter(row=>row.guildId===gid&&row.status==='game_sync_failed'&&!row.gameSyncedAt&&!row.syncRetryStopped&&Number.isFinite(Date.parse(row.discordApprovedAt))&&now>=Date.parse(row.reviewedAt||row.discordApprovedAt)&&now-Date.parse(row.reviewedAt||row.discordApprovedAt)<48*3600000&&(!row.syncRetryAt||Number(row.syncRetryAt)<=now)&&!active.has(safeId(gid,row.id))).filter(row=>isSakhal(rcon.findServer(db,gid,row.serverId||row.server))).sort((a,b)=>Date.parse(a.discordApprovedAt)-Date.parse(b.discordApprovedAt));
  const row=candidates[0];if(!row)return false;
  const key=safeId(gid,row.id);active.add(key);
  try{
   const guild=await client.guilds.fetch(gid);let member;
   try{member=await guild.members.fetch({user:row.userId,force:true});}
   catch(e){if(Number(e?.code)===10007){row.syncRetryStopped=true;row.syncError='Membre Discord absent ; validation manuelle requise.';await saveDb(db);}return false;}
   if(!member?.roles?.cache?.has(role)){row.syncRetryStopped=true;row.syncError='Rôle whitelist retiré ; validation manuelle requise.';await saveDb(db);return false;}
   const server=rcon.findServer(db,gid,row.serverId||row.server);
   if(!isSakhal(server))return false;
   if(!await syncNitrado({db,server,row,saveDb,recovery:true,...(sync?{sync}: {})}))return false;
   await notify({guild,db,row,server,saveDb,decision:'approve'});return true;
  }finally{active.delete(key);}
 }finally{recovering=false;}
}
module.exports={review,retryFailed,retryState};
