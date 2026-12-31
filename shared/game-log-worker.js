const path=require('node:path');
const crypto=require('node:crypto');
const live=require('../dashboard/lib/live-events.cjs');
const files=require('./game-files');
const appStore=require('../dashboard/lib/app-store.cjs');
const rcon=require('./rcon-tools');
function configKey(s){return live.digest(JSON.stringify([s.logPath,s.logDirectory,s.ftpHost,s.ftpUser,s.nitradoId,s.nitradoServiceId]));}
function locate(db,s){return db.guilds?.[s.guildId]?.servers?.find(x=>x.id===s.id)||db.connectedServers?.find(x=>x.guildId===s.guildId&&x.id===s.id);}
function state(db,s,value){const own=locate(db,s);if(own)own.liveState=value;for(const copy of db.connectedServers||[])if(copy.guildId===s.guildId&&copy.id===s.id)copy.liveState=value;}
async function poll({server,loadDb,saveDb,connect=files.connect,download=files.download}){
 const db=await loadDb();const own=locate(db,server);if(!own||own.enabled===false||!own.liveEnabled)return;
 live.validate({...own,guildId:server.guildId});const key=configKey(own);const previous=own.liveState||{};
 if((db.liveAlerts||[]).filter(a=>!a.sentAt&&a.guildId===server.guildId&&a.serverId===server.id).length>=1000)throw new Error('Trop d’alertes en attente : vérifie les salons Discord.');
 const ftp=await connect(db,{...own,guildId:server.guildId});
 try{let file=own.logPath;
 if(!file){const entries=(await ftp.list(own.logDirectory)).filter(f=>f.isFile&&/\.adm$/i.test(f.name)).sort((a,b)=>(b.modifiedAt?.getTime()||0)-(a.modifiedAt?.getTime()||0)||b.name.localeCompare(a.name));if(!entries.length)throw new Error('Aucun fichier ADM dans le dossier configuré.');file=path.posix.join(own.logDirectory,entries[0].name);}
 const size=await ftp.size(file);if(!Number.isSafeInteger(size)||size<0)throw new Error('Taille du log invalide.');
 const first=!previous.initialized||previous.configKey!==key;
 const rotated=previous.file!==file||size<Number(previous.offset||0);
 const generation=first||rotated?crypto.randomUUID():previous.generation;
 const offset=first?size:rotated?0:Number(previous.offset||0);
 let next={...previous,initialized:true,configKey:key,file,generation,offset,carry:first||rotated?'':previous.carry||'',checkedAt:new Date().toISOString(),status:'connected',failures:0,error:null};
 if(size>offset){const buffer=await download(ftp,file,offset);const split=live.split(buffer,next.carry);let n=0;const entries=split.lines.map(line=>({id:live.digest(`${server.guildId}:${server.id}:${file}:${generation}:${offset}:${n++}:${line}`),event:live.parse(line)})).filter(x=>x.event);live.apply(db,{...own,guildId:server.guildId},entries);next.offset=offset+buffer.length;next.carry=split.carry;next.lastEventAt=entries.length?new Date().toISOString():previous.lastEventAt;next.eventsRead=(previous.eventsRead||0)+entries.length;}
 if(previous.failures>=3&&own.feedChannelId)(db.liveAlerts||=[]).push({id:crypto.randomUUID(),guildId:server.guildId,serverId:server.id,channelId:own.feedChannelId,content:`🟢 Lecture des logs rétablie : ${own.name}`,createdAt:next.checkedAt});
 state(db,server,next);await saveDb(db);return next;
 }finally{ftp.close();}
}
async function failure({server,loadDb,saveDb}){const db=await loadDb(),own=locate(db,server);if(!own||!own.liveEnabled)return;const previous=own.liveState||{},failures=(previous.failures||0)+1;const next={...previous,failures,status:'error',checkedAt:new Date().toISOString(),error:'Lecture indisponible. Vérifie FTP, chemin ADM et permissions des salons. Les événements reprennent à la dernière lecture sauvegardée.'};if(failures===3&&own.feedChannelId)(db.liveAlerts||=[]).push({id:crypto.randomUUID(),guildId:server.guildId,serverId:server.id,channelId:own.feedChannelId,content:`⚠️ Lecture des logs indisponible : ${own.name}. Vérifie la configuration dans Serveurs.`,createdAt:next.checkedAt});state(db,server,next);await saveDb(db);}
async function deliveryNotices({client,loadDb,saveDb}){
 const gid=String(process.env.GUILD_ID||'');if(!gid)return;
 const db=await loadDb();const labels={restart_queued:'En attente de livraison',restart_spawn_unverified:'Cycle exécuté — présence des articles à vérifier',restart_uncertain:'Livraison à vérifier par le staff',delivered:'Livraison confirmée',cancelled:'Commande annulée',vehicle_queued:'Véhicule réservé au prochain redémarrage',vehicle_active:'Événement permanent installé — apparition du véhicule à vérifier en jeu',vehicle_cancel_queued:'Annulation du respawn en attente du redémarrage',vehicle_cancelled:'Respawn du véhicule désactivé',vehicle_uncertain:'Installation véhicule à vérifier par le staff'};
 let changed=false;db.liveAlerts||=[];
 for(const d of db.deliveries||[]){if(!d.guildId||!labels[d.status]||!/^\d{15,22}$/.test(d.userId||''))continue;
 const g=d.guildId;const s=locate(db,{guildId:g,id:d.serverId});if(!s)continue;const own=g===gid&&require('./cmd-dayz-positions.cjs').target(s);const treasure=d.staffGroundTest===true&&(db.restartBatches||[]).some(b=>b.guildId===g&&b.serverId===d.serverId&&b.staffTreasureTest===true&&b.orderIds?.[0]===d.id);const channelId=own?'1508416229910646834':s.customFeeds?s.deliveryChannelId:null;const dm=!treasure&&(s.customFeeds?s.deliveryDm===true:Boolean(own));if(!channelId&&!dm)continue;
 if(d.rssNoticeStatus===d.status)continue;
 const content='📦 '+labels[d.status]+'\nServeur : '+s.name+'\nCommande : '+d.id+'\nArticles : '+(d.items||[]).map(i=>i.quantity+' × '+i.className).join(', ').slice(0,1000)+(d.itemName?' '+d.itemName:'')+(d.persistencePolicy==='ce_retired_96h'&&Number.isFinite(Date.parse(d.pickupWindowUntil))?'\nProtection CE configurée (96 h) ; retrait prévu avant <t:'+Math.floor(Date.parse(d.pickupWindowUntil)/1000)+':F>. Présence en jeu à vérifier.':'');
 const key=live.digest(d.id+':'+d.status+':'+(d.reviewedAt||d.restartCompletedAt||''));
 for(const a of [...(dm?[{recipientUserId:d.userId,content}]:[]),...(channelId?[{channelId,adminOnly:true,content:content+(treasure?'\nÉvénement communautaire':'\nMembre : <@'+d.userId+'>')+(Number.isFinite(d.x)&&Number.isFinite(d.z)?'\nPosition : X '+d.x+' / Z '+d.z:'\nPosition X/Z indisponible')}]:[])]){const id=live.digest(key+':'+(a.recipientUserId?'dm':'staff'));if(!db.liveAlerts.some(x=>x.id===id))db.liveAlerts.push({...a,id,guildId:g,serverId:d.serverId,createdAt:new Date().toISOString()});}
 d.rssNoticeStatus=d.status;changed=true;
 }if(changed)await saveDb(db);
}
// Artwork is resolved from the user's existing messages in their designated Discord channels.
async function deliver({client,loadDb,saveDb}){
 let db=await loadDb();const ids=(db.liveAlerts||[]).filter(a=>!a.sentAt&&(!a.retryAt||Date.parse(a.retryAt)<=Date.now())).slice(0,30).map(a=>a.id);
 for(const id of ids){db=await loadDb();const alert=db.liveAlerts?.find(a=>a.id===id&&!a.sentAt);if(!alert)continue;
 try{if(alert.recipientUserId){const guild=await client.guilds.fetch(alert.guildId);const member=await guild.members.fetch(alert.recipientUserId);await member.send({content:alert.content.slice(0,1900),allowedMentions:{parse:[]},nonce:live.digest(alert.id).slice(0,24),enforceNonce:true});alert.sentAt=new Date().toISOString();delete alert.error;await saveDb(db);continue;}const channel=await client.channels.fetch(alert.channelId);if(channel?.guildId!==alert.guildId||!channel.isTextBased()||!channel.send)throw new Error('Salon inaccessible.');if(alert.adminOnly){const g=await client.guilds.fetch(alert.guildId);const P=require('discord.js').PermissionFlagsBits;const roles=await g.roles.fetch();if(channel.permissionsFor(g.roles.everyone)?.has(P.ViewChannel)!==false||channel.permissionOverwrites.cache.some(o=>o.allow.has(P.ViewChannel)&&o.id!==client.user.id&&!(roles.get(o.id)?.permissions.has(P.Administrator))))throw Error('Salon administrateur non vérifié.');}if(alert.privateStaff){const g=await client.guilds.fetch(alert.guildId);const P=require('discord.js').PermissionFlagsBits;const roles=require('../dashboard/lib/faction-fiche.cjs').staffRoles(db.guilds?.[g.id],g.id);const permitted=new Set([g.id,client.user.id,...roles]);if(channel.permissionsFor(g.roles.everyone)?.has(P.ViewChannel)!==false||channel.permissionOverwrites.cache.some(o=>o.allow.has(P.ViewChannel)&&!permitted.has(o.id)))throw Error('Salon privé non vérifié.');}const artwork=alert.embed?await require('./rss-artwork-archive.cjs').ensure(channel,db,saveDb):null;
 const sakhalChannels=new Set(['1438673703138361545','1395844207981101158','1485390576118398976']);
 const nasdaraChannels=new Set(['1586991677447340072','1586991621407383784','1586993521972220014']);
 const localTime=value=>{
  if(!sakhalChannels.has(channel.id)&&!nasdaraChannels.has(channel.id))return value;
  return String(value).replace(/(Heure du journal\\s*:\\s*)(\\d{2}:\\d{2}:\\d{2})/gi,(all,label,hms)=>{
   if(nasdaraChannels.has(channel.id))return label+hms+' (Paris)';
   const date=new Date(alert.createdAt||Date.now());if(!Number.isFinite(date.getTime()))return all;
   const [h,m,sec]=hms.split(':').map(Number);const stamp=new Date(date);stamp.setUTCHours(h,m,sec,0);
   if(stamp.getTime()-date.getTime()>43200000)stamp.setUTCDate(stamp.getUTCDate()-1);
   return label+new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(stamp)+' (Paris)';
  });
 };
 const decorated=alert.embed?{...alert.embed,...(alert.embed.description?{description:localTime(alert.embed.description)}:{}),...(Array.isArray(alert.embed.fields)?{fields:alert.embed.fields.map(f=>({...f,value:/heure du journal/i.test(f.name)?localTime('Heure du journal : '+f.value).replace(/^Heure du journal : /,''):localTime(f.value)}))}:{}),...(artwork?{thumbnail:{url:artwork}}:{}),
  ...(require('./rss-artwork-archive.cjs').SOURCES[channel.id]?{footer:{text:'CMD EXTINCTION ++ RSS • '+(alert.kind==='player'?'Journal des survivants':alert.kind==='death'?'Killfeed':'Journal de construction')}}:{})}:null;
 await channel.send({...(decorated?{embeds:[decorated]}:{content:alert.content.slice(0,1900)}),allowedMentions:{parse:[]},nonce:live.digest(alert.id).slice(0,24),enforceNonce:true});alert.sentAt=new Date().toISOString();delete alert.error;}
 catch(e){alert.attempts=(alert.attempts||0)+1;alert.error='Envoi Discord indisponible. Vérifie le salon et les permissions du bot.';alert.retryAt=new Date(Date.now()+Math.min(300000,15000*2**Math.min(alert.attempts,5))).toISOString();}
 await saveDb(db);
 }
}
function start({client,loadDb,saveDb}){let busy=false;
 async function tick(){if(busy)return;busy=true;let lock;
 try{if(process.env.DATABASE_URL){lock=await(await appStore.ready()).connect();if(!(await lock.query('SELECT pg_try_advisory_lock(221100,1718) AS locked')).rows[0].locked)return;}
 await require('./rss-dayz').poll({client,loadDb,saveDb});
 const db=await loadDb();for(const gid of Object.keys(db.guilds||{}))for(const server of rcon.getAllServers(db,gid)){if(server.enabled===false||(!server.liveEnabled&&!server.monitorEnabled))continue;const options={server:{...server,guildId:gid},loadDb,saveDb};if(server.liveEnabled)try{await poll(options);}catch(e){await failure(options).catch(()=>{});}
 if(server.monitorEnabled)await require('./server-monitor').poll(options).catch(()=>{});}
 await deliveryNotices({client,loadDb,saveDb});
 await deliver({client,loadDb,saveDb});
 }catch(e){console.error('Événements automatiques : service indisponible.');}finally{if(lock){await lock.query('SELECT pg_advisory_unlock(221100,1718)').catch(()=>{});lock.release();}busy=false;}}
 tick();const timer=setInterval(tick,30000);timer.unref();
 // Power/delivery cycle must not wait for ADM, FTP audits, Discord feeds or image generation.
 const cycle=require('./restart-cycle-lock.cjs');
 let cycleBusy=false;
 async function cycleTick(){if(cycleBusy)return;cycleBusy=true;try{await cycle.run(async()=>{
  try{await require('./treasure-position-test.cjs').tick({loadDb,saveDb});}catch(e){console.warn('SHOP TREASURE POSITION TEST ERROR',e.name);}
  await require('./restart-shop-worker').tick({loadDb,saveDb});
  try{await require('./cmd-sakhal-lock-test.cjs').tick({loadDb,saveDb});}catch(e){console.warn('SHOP OPERATOR TEST ERROR',e.name);}
  try{await require('./operations-worker').tick({loadDb,saveDb,cycleLocked:true});}catch(e){console.warn('SHOP SCHEDULE ERROR',e.name);}
 },{tryOnly:true});}catch(e){console.warn('SHOP RESTART WORKER ERROR',e.name,String(e.message||'').slice(0,120));}finally{cycleBusy=false;}}
 console.log('SHOP RESTART WORKER READY interval=15000');cycleTick();const cycleTimer=setInterval(cycleTick,15000);cycleTimer.unref();
 // Lightweight RSS player feed, independent of shop/maintenance cycles.
 let playerBusy=false;
 async function playerTick(){
  if(playerBusy)return;playerBusy=true;let conn;
  try{
   if(process.env.DATABASE_URL){
    conn=await(await appStore.ready()).connect();
    if(!(await conn.query('SELECT pg_try_advisory_lock(221100,1705) AS locked')).rows[0].locked)return;
   }
   await require('./rss-dayz').pollPlayerFeeds({loadDb,saveDb});
   await deliver({client,loadDb,saveDb});
  }catch(e){console.error('Fast RSS player feed unavailable:',e?.stack||e?.message||String(e));}
  finally{if(conn){await conn.query('SELECT pg_advisory_unlock(221100,1705)').catch(()=>{});conn.release();}playerBusy=false;}
 }
 const playerTimer=setInterval(playerTick,1000);playerTimer.unref();
 // Independent A2S notification roster; ADM remains authoritative for gameplay.
 const rosterState=new Map(),currentRosterReport=new Map();let rosterBusy=false;
 async function rosterTick(){
 if(rosterBusy)return;rosterBusy=true;
 try{
 const g=String(process.env.GUILD_ID||'');if(!g)return;
 const db=await loadDb(), servers=require('./rss-dayz').targetServers(db,g);
 const query=require('./dayz-status-panel').queryPlayers;
 if(typeof query!=='function')return;
 const snapshots=await Promise.all(servers.map(async s=>({s,q:await query(s).catch(()=>null)})));
 for(const {s,q} of snapshots){
 if(!s.rssDayzFeeds?.playerChannelId||!q||!Array.isArray(q.names)||q.names.length!==q.count){if(!currentRosterReport.has(s.id)||Date.now()-currentRosterReport.get(s.id)>30000){currentRosterReport.set(s.id,Date.now());console.log('RSS A2S roster skipped '+s.id+' feed='+Boolean(s.rssDayzFeeds?.playerChannelId)+' query='+Boolean(q));}continue;}
 const names=q.names.map(n=>String(n).trim()).filter(n=>n.length>=2&&n.length<=120&&!/^(player|survivor|unknown|anonymous|hidden|unnamed|bot|dayz|none|player[0-9]+)$/i.test(n));
 if(!currentRosterReport.has(s.id)||Date.now()-currentRosterReport.get(s.id)>30000){currentRosterReport.set(s.id,Date.now());console.log('RSS A2S roster probe '+s.id+' count='+q.count+' accepted='+names.length+' formats='+JSON.stringify(q.names.map(n=>({length:n.length,ascii:/^[A-Za-z0-9_-]+$/.test(n),placeholder:/^(player|survivor|unknown|anonymous|hidden|unnamed|bot|dayz|none|player[0-9]+)$/i.test(n.trim())}))));}
 const next=new Map(names.map(n=>[n.toLowerCase(),n]));
 if(next.size!==q.count)continue;
 const current=rosterState.get(s.id);
 if(!current){rosterState.set(s.id,{stable:next,pending:null});continue;}
 const signature=JSON.stringify([...next.keys()].sort());
 if(signature===JSON.stringify([...current.stable.keys()].sort())){current.pending=null;continue;}
 if(current.pending!==signature){current.pending=signature;continue;}
 const fresh=await loadDb(),now=new Date().toISOString();
 const changes=[...next].filter(([k])=>!current.stable.has(k)).map(([k,n])=>['connect',k,n]).concat([...current.stable].filter(([k])=>!next.has(k)).map(([k,n])=>['disconnect',k,n]));
 for(const [type,k,n] of changes){
 const matches=(fresh.livePlayers||[]).filter(p=>p.guildId===g&&p.serverId===s.id&&String(p.name).toLowerCase()===k);
 const player=matches.length===1?matches[0]:null;
 require('../dashboard/lib/faction-dayz-events.cjs').record(fresh,{...s,guildId:g},{type,player:n,playerUid:player?.uid||null,source:'a2s'},live.digest(g+':'+s.id+':a2s:'+type+':'+k+':'+now),now);
 }
 if(changes.length){await saveDb(fresh);console.log('RSS A2S roster transitions '+s.id+' count='+changes.length);}
 current.stable=next;current.pending=null;if(changes.length)await deliver({client,loadDb,saveDb});
 }
 }catch(e){console.warn('RSS A2S roster unavailable:',e?.message||String(e));}finally{rosterBusy=false;}
 }
 const rosterTimer=setInterval(rosterTick,1000);rosterTimer.unref();

 return timer;
}
module.exports={start,poll,failure,deliver,configKey,locate,state};

