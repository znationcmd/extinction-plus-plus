'use strict';
const rcon=require('./rcon-tools'),pos=require('./cmd-dayz-positions.cjs');
async function review({guild,db,requestId,decision,actorId,saveDb}){const row=(db.pendingWhitelist||[]).find(r=>r.id===requestId&&r.guildId===guild.id);if(!row)throw Error('Demande introuvable.');if(!['approve','reject'].includes(decision))throw Error('Décision invalide.');const server=rcon.findServer(db,guild.id,row.serverId||row.server);let result;
 if(decision==='approve'){if(row.status==='approved_nitrado'&&row.gameSyncedAt)return 'Cette demande a déjà été synchronisée dans Nitrado.';if(row.status==='rejected')throw Error('Cette demande a été refusée.');const target=await guild.members.fetch(row.userId),role=db.guilds[guild.id]?.roles?.whitelist;if(!role||role===guild.id)throw Error('Rôle whitelist absent.');await target.roles.add(role);row.discordApprovedAt||=new Date().toISOString();
 if(server&&pos.target(server)&&server.whitelistEnabled){try{const sync=await require('./nitrado-whitelist').sync({db,server:{...server,guildId:guild.id},row,saveDb});row.gameEntry=sync.entry;row.status='approved_nitrado';row.gameSyncedAt=new Date().toISOString();row.syncError=null;result='Rôle Discord attribué et PSN retrouvé dans la whitelist Nitrado active. Vérifie la connexion en jeu.';}catch{row.status='game_sync_failed';row.syncError='Synchronisation Nitrado non confirmée. Vérifie la liste et relance la validation.';await saveDb(db);throw Error('Rôle Discord attribué, mais écriture Nitrado non confirmée.');}}
 else if(server?.whitelistEnabled&&server.whitelistPath){try{row.gameEntry=await require('./game-files').whitelist(db,{...server,guildId:guild.id},row.pseudo);row.status='approved_file';row.gameSyncedAt=new Date().toISOString();row.syncError=null;result='Rôle Discord attribué et entrée vérifiée dans le fichier whitelist.';}catch{row.status='game_sync_failed';row.syncError='Synchronisation FTP non confirmée.';await saveDb(db);throw Error('Rôle Discord attribué, mais synchronisation du jeu échouée.');}}
 else{row.status='approved_discord';result='Rôle Discord attribué. Accès en jeu non confirmé.';}
 }else{if(row.discordApprovedAt||row.status?.startsWith('approved'))throw Error('Validation déjà effectuée. Retire explicitement les accès Discord et jeu.');row.status='rejected';result='Demande refusée.';}
 row.reviewedAt=new Date().toISOString();row.reviewedBy=actorId;await saveDb(db);
 if(decision==='approve'){
  const mapName=String(row.map||server?.map||server?.name||'ton serveur DayZ');
  const gameConfirmed=['approved_nitrado','approved_file'].includes(row.status);
  const title=gameConfirmed?'✅ Whitelist acceptée — accès jeu confirmé':'🟡 Whitelist acceptée — synchronisation en attente';
  const description=gameConfirmed
   ?'Ta demande de whitelist pour **'+mapName+'** a été acceptée par un administrateur. Ton inscription a été confirmée côté serveur. Tu peux essayer de te connecter !'
   :'Ta demande de whitelist pour **'+mapName+'** a été acceptée par un administrateur et ton rôle Discord a été attribué. L’accès en jeu n’est pas encore confirmé ; attends la synchronisation Nitrado.';
  try{
   const member=await guild.members.fetch(row.userId);
   await member.send({embeds:[{title,description,color:gameConfirmed?0x247765:0xD6A444,footer:{text:'EXTINCTION++ RSS • Whitelist'}}],allowedMentions:{parse:[]}});
   row.whitelistDmSentAt=new Date().toISOString();
   await saveDb(db);
   console.log('RSS whitelist DM sent user='+row.userId+' server='+mapName+' status='+row.status);
  }catch(e){console.warn('RSS whitelist DM failed user='+row.userId+' reason='+(e?.message||String(e)));}
 }

 const channelId=server?.rssDayzFeeds?.whitelistChannelId;if(channelId){try{const ch=await guild.channels.fetch(channelId);if(ch?.guildId===guild.id&&ch.isTextBased())await ch.send({embeds:[{title:row.status==='rejected'?'❌ Whitelist refusée':['approved_nitrado','approved_file'].includes(row.status)?'✅ Whitelist : inscription jeu vérifiée':'🟡 Whitelist : Discord validé, jeu non confirmé',description:'Joueur Discord : <@'+row.userId+'>\nCarte : '+String(row.map||server.map||''),color:row.status==='rejected'?0xC44A4A:0x247765}],allowedMentions:{parse:[]}});}catch{}}
 return result;}
module.exports={review};
