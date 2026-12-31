'use strict';
const crypto=require('node:crypto'),events=require('./restart-events.cjs'),hunt=require('./treasure-events.cjs'),art=require('./treasure-art.cjs');
const scope=require('../dashboard/lib/dayz-scope.cjs');
const refresh=new Map(),PREFIX='treasure-confirm:';let busy=false;
const nonce=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,24),marker=e=>'RSS TREASURE HUNT '+e.id;
const signature=(state,due)=>state+':'+String(due||'');
function shouldRefresh(key,sig,now,live){const prev=refresh.get(key);return !prev||prev.sig!==sig||live&&now-prev.at>=55000;}
function remembered(key,sig,now){refresh.set(key,{sig,at:now});}
async function messageIn(client,g,id){const c=await client.channels.fetch(id);if(c?.guildId!==g||!c.isTextBased()||!c.send)throw Error('Salon événement inaccessible.');return c;}
async function updateNotice(client,db,b,cleanup,saveDb,now){
 const n=b[events.noticeKey(cleanup)],state=events.noticeMode(b,cleanup,now);if(!n||!n.messageId||!n.channelId||!state||n.finalRendered===true)return;
 const live=state==='countdown',key='notice:'+b.id+':'+cleanup,sig=signature(state,n.dueAt);if(!shouldRefresh(key,sig,now,live))return;
 const s=scope.servers(db,b.guildId).find(s=>s.id===b.serverId);if(!s)return;
 const ch=await messageIn(client,b.guildId,n.channelId),msg=await ch.messages.fetch(n.messageId);if(msg.author.id!==client.user.id||!msg.embeds.some(e=>e.footer?.text===events.marker(b,cleanup)))throw Error('Annonce événement non reconnue.');
 const file=await art.render({kind:'notice',map:s.map||s.name,name:events.eventName(b),state,deadline:Date.parse(n.dueAt),now:Date.now()});
 const {nonce:_n,enforceNonce:_e,...payload}=events.message(s,b,cleanup,{dueAt:Date.parse(n.dueAt),state,file});await msg.edit({...payload,attachments:[]});remembered(key,sig,now);
 if(['launched','cancelled','failed'].includes(state)){n.finalRendered=true;await saveDb(db);}console.info('SHOP EVENT COUNTDOWN UPDATED '+String(s.map||s.id)+' phase='+(cleanup?'cleanup':'start')+' state='+state);
}
function huntPayload(e,state,file){
 const due=Date.parse(e.expiresAt);const details=state==='waiting'?'Le cycle de livraison du coffre est terminé. Le staff doit confirmer sa présence en jeu pour ouvrir les 72 heures de recherche.':state==='countdown'?'Temps restant pour trouver le coffre : <t:'+Math.floor(due/1000)+':R>. Écris **trouvé** dans ce salon lorsque tu l’as découvert. Ta position sera vérifiée.':state==='found'?'Le coffre a été déclaré trouvé. La chasse est terminée.':'Les 72 heures sont écoulées. Les déclarations sont fermées.';
 const embed={title:'🏴‍☠️ '+String(e.name||'Chasse au coffre marin').slice(0,100),description:'Carte : **'+String(e.map||'DayZ').slice(0,100)+'**\n'+details,color:0x9c6be8,footer:{text:marker(e)},image:{url:'attachment://'+file.name}};
 const components=state==='waiting'?[{type:1,components:[{type:2,style:3,label:'Confirmer le coffre en jeu (staff)',custom_id:PREFIX+e.id}]}]:[];return {embeds:[embed],files:[file],components,allowedMentions:{parse:[]}};
}
async function updateHunt(client,db,e,saveDb,now){
 const state=hunt.mode(e,now);if(!state||e.panel?.finalRendered===true)return;const live=state==='countdown',key='hunt:'+e.id,sig=signature(state,e.expiresAt);if(e.panel?.messageId&&!shouldRefresh(key,sig,now,live))return;
 const ch=await messageIn(client,e.guildId,e.panel?.channelId||hunt.CHANNEL);let msg=e.panel?.messageId?await ch.messages.fetch(e.panel.messageId).catch(()=>null):null;
 if(!msg){const recent=await ch.messages.fetch({limit:30}).catch(()=>null);msg=recent?.find(m=>m.author.id===client.user.id&&m.embeds.some(f=>f.footer?.text===marker(e)));}
 if(msg&&(msg.author.id!==client.user.id||!msg.embeds.some(f=>f.footer?.text===marker(e))))throw Error('Panneau coffre non reconnu.');
 const file=await art.render({kind:'hunt',map:e.map,name:e.name,state,deadline:Date.parse(e.expiresAt),now:Date.now()});const payload=huntPayload(e,state,file);
 if(msg)await msg.edit({...payload,attachments:[]});else msg=await ch.send({...payload,nonce:nonce(marker(e)),enforceNonce:true});
 const final=['found','expired'].includes(state);if(!e.panel||e.panel.messageId!==msg.id||final){e.panel={messageId:msg.id,channelId:ch.id,finalRendered:final};await saveDb(db);}remembered(key,sig,now);console.info('SHOP TREASURE COUNTDOWN '+String(e.map||'DayZ')+' state='+state+(live?' deadline='+e.expiresAt:''));
}
async function tick({client,loadDb,saveDb,now=Date.now(),owner=process.env.GUILD_ID}){
 if(!owner)return;const db=await loadDb();if(hunt.ensure(db,now,owner))await saveDb(db);
 // Notices are emitted independently of panel/FTP status, even if the game server is busy.
 // The power worker only proceeds after reading the persisted 15-minute deadline.
 for(const b of db.restartBatches||[]){if(b.guildId!==owner)continue;
  if(events.eventName(b)){const s=scope.servers(db,b.guildId).find(s=>s.id===b.serverId&&s.enabled!==false);const cleanup=b.status==='loading'&&b.ceOrder&&Number.isFinite(b.startedObservedAt)&&now-b.startedObservedAt>=b.bootSeconds*1000;
   if(s&&(b.status==='requested'||cleanup)){const key=events.noticeKey(Boolean(cleanup)),note=b[key];if(!note||!Number.isFinite(Date.parse(note.announcedAt))||Date.parse(note.dueAt)-Date.parse(note.announcedAt)<events.NOTICE_MS||!Number.isFinite(Date.parse(note.dueAt))){await events.beforeStop({db,s,b,now,saveDb,cleanup:Boolean(cleanup),announce:args=>events.announceDiscord(client,args)});if(b[key]?.messageId)remembered('notice:'+b.id+':'+Boolean(cleanup),signature('countdown',b[key].dueAt),now);}}
  }
  for(const cleanup of [false,true])try{await updateNotice(client,db,b,cleanup,saveDb,now);}catch(e){console.warn('SHOP EVENT COUNTDOWN WAITING',e.code||e.name);}
 }
 for(const e of db.treasureHunts||[]){if(e.guildId!==owner)continue;try{await updateHunt(client,db,e,saveDb,now);}catch(error){console.warn('SHOP TREASURE PANEL WAITING',error.code||error.name);}}
}
function start(options){async function run(){if(busy)return;busy=true;let conn,locked=false;try{if(process.env.DATABASE_URL){conn=await(await require('../dashboard/lib/app-store.cjs').ready()).connect();locked=Boolean((await conn.query('SELECT pg_try_advisory_lock(221100,1722) AS locked')).rows[0]?.locked);if(!locked)return;}await tick(options);}catch(e){console.warn('SHOP TREASURE VISUALS ERROR',e.code||e.name);}finally{if(conn){if(locked)try{await conn.query('SELECT pg_advisory_unlock(221100,1722)');}catch(e){conn.release(e);conn=null;}if(conn)conn.release();}busy=false;}}
 console.info('SHOP TREASURE VISUALS READY interval=60000 duration=72h notice=15min');run();const timer=setInterval(run,60000);timer.unref();}
async function handle(i,{loadDb,saveDb,isAdmin}){
 if(!i.isButton()||!String(i.customId||'').startsWith(PREFIX))return false;
 const g=i.guildId;if(g!==String(process.env.GUILD_ID||'')||i.channelId!==hunt.CHANNEL){await i.reply({ephemeral:true,content:'Ce bouton est réservé au salon officiel de la chasse.'});return true;}
 await i.deferReply({ephemeral:true});const db=await loadDb(),id=i.customId.slice(PREFIX.length),row=(db.treasureHunts||[]).find(e=>e.id===id&&e.guildId===g);
 const staffRoles=require('../dashboard/lib/faction-fiche.cjs').staffRoles(db.guilds?.[g],g),adminShop=require('../dashboard/lib/admin-shop.cjs');
 const authorized=isAdmin(i)||staffRoles.some(r=>i.member?.roles?.cache?.has(r))||Boolean(adminShop.accessRole(db,g,adminShop.memberRoles(i.member)));
 if(!authorized||!row||row.panel?.messageId!==i.message?.id){await i.editReply('Réservé au staff du serveur et au panneau de chasse officiel.');return true;}
 try{const e=hunt.confirm(db,g,id,i.user.id);await saveDb(db);console.info('SHOP TREASURE HUNT OPEN '+e.map+' deadline='+e.expiresAt);await i.editReply('✅ Coffre confirmé. Les 72 heures de recherche commencent maintenant. Le panneau se met à jour automatiquement.');}catch(e){await i.editReply(String(e.message||'Confirmation impossible.').slice(0,200));}return true;
}
module.exports={start,tick,handle,huntPayload};
