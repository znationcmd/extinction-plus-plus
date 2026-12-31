'use strict';
// Exact coordinates must never be published in the public hunt/restart channel.
const crypto=require('node:crypto');
// Discord permission bitfield values (resolvable directly by PermissionsBitField.has).
const P={ViewChannel:1n<<10n,Administrator:1n<<3n};
const scope=require('../dashboard/lib/dayz-scope.cjs'),ground=require('./cmd-shop-ground-test.cjs'),faction=require('../dashboard/lib/faction-fiche.cjs'),hunt=require('./treasure-events.cjs'),events=require('./restart-events.cjs');
const CHANNEL='1508416229910646834',GUILD='1389518899107856405';
const tag=b=>'RSS STAFF TREASURE '+b.id;
const configuredId=g=>g===GUILD?CHANNEL:null;
let lastCheck='';
function report(result){if(result!==lastCheck){lastCheck=result;console.info('SHOP TREASURE STAFF CHANNEL '+result);}}
async function privateChannel(client,db,g,id=configuredId(g)){
 if(!id||id===hunt.CHANNEL||id===events.CHANNEL)return null;
 try{
  const c=await client.channels.fetch(id,{force:true}),guild=await client.guilds.fetch(g);
  if(!c||c.guildId!==g||guild.id!==g||!c.isTextBased()||!c.send||c.isThread?.()||!c.permissionOverwrites?.cache)return null;
  const roles=await guild.roles.fetch();
  if(c.permissionsFor(guild.roles.everyone)?.has(P.ViewChannel)!==false)return null;
  const staff=new Set(faction.staffRoles(db.guilds?.[g],g));
  // These are the three explicitly authorized CMD founder/admin/supervisor roles.
  if(g===GUILD)for(const r of ['1389520102646481006','1446583190432124948','1397099987258576949'])if(roles.has(r))staff.add(r);
  for(const o of c.permissionOverwrites.cache.values()){
   if(!o.allow.has(P.ViewChannel))continue;
   if(o.id===g)return null;
   if(o.id===client.user.id||o.id===guild.ownerId||staff.has(o.id)||roles.get(o.id)?.permissions.has(P.Administrator))continue;
   if(o.type!==1)return null;
   const member=await guild.members.fetch({user:o.id,force:true}).catch(()=>null);
   if(!member||!(member.permissions.has(P.Administrator)||[...staff].some(r=>member.roles.cache.has(r))))return null;
  }
  return c;
 }catch{return null;}
}
function state(db,b,now){
 const h=(db.treasureHunts||[]).find(e=>e.guildId===b.guildId&&e.batchId===b.id);
 if(h?.status==='found')return 'Coffre déclaré trouvé';
 if(h?.status==='expired'||h?.status==='active'&&Date.parse(h.expiresAt)<=now)return 'Recherche terminée';
 if(b.status==='complete')return 'Cycle terminé — présence du coffre à vérifier en jeu';
 if(b.status==='rejected')return 'Test annulé avant intervention';
 if(b.status==='uncertain')return 'Cycle incertain — vérification requise';
 if(b.status==='requested')return 'Point prévu — en attente de redémarrage';
 return 'Cycle de livraison en cours';
}
function payload(db,s,b,status){
 const coords={x:b.ceOrder.x,z:b.ceOrder.z},url=faction.locationUrl(faction.mapKey(s.map),coords),h=(db.treasureHunts||[]).find(e=>e.guildId===b.guildId&&e.batchId===b.id),expires=Date.parse(h?.expiresAt);
 const description='**Événement :** '+events.eventName(b)+'\n**Carte :** '+s.map+'\n📍 **Coordonnées du coffre : X '+coords.x+' / Z '+coords.z+'**'+(url?'\n[Voir sur iZurvive]('+url+')':'')+'\n**Statut :** '+status+(Number.isFinite(expires)?'\nFin de la recherche : <t:'+Math.floor(expires/1000)+':F>':'')+'\n*Coordonnées réservées au staff. Position CE prévue ; présence physique non garantie.*';
 return {embeds:[{title:'🔒 COFFRE MARIN — STAFF',description,color:0x9c6be8,footer:{text:tag(b)}}],allowedMentions:{parse:[]}};
}
async function tick({client,db,saveDb,now=Date.now(),owner,checkChannel=privateChannel}){
 const id=configuredId(owner);if(!id)return;
 const candidates=(db.restartBatches||[]).filter(b=>b.guildId===owner&&b.staffTreasureTest===true&&b.ceOrder&&(b.status!=='rejected'||b.staffTreasureNotice)&&(!['complete','reviewed','rejected'].includes(b.status)||(Date.parse(b.completedAt||b.createdAt)>now-hunt.HUNT_MS)||b.staffTreasureNotice));
 const c=await checkChannel(client,db,owner,id);
 if(!c){report('blocked_private_permissions_unverified');return;}
 report('verified '+c.id);
 for(const b of candidates){
  const found=scope.servers(db,owner).find(s=>s.id===b.serverId&&s.enabled!==false),s=found&&{...found,guildId:owner};
  if(!s||!scope.allowedServer(db,owner,s)||require('./treasure-position-test.cjs').hold(db,s,b))continue;
  try{if(!ground.validBatch(db,s,b))continue;}catch{continue;}
  const status=state(db,b,now),sig=[status,b.ceOrder.x,b.ceOrder.z].join(':'),old=b.staffTreasureNotice;
  if(old?.channelId===id&&old.signature===sig&&old.messageId)continue;
  try{
   let m=old?.channelId===id&&old.messageId?await c.messages.fetch(old.messageId).catch(()=>null):null;
   if(!m){const list=await c.messages.fetch({limit:50}).catch(()=>null);m=list?.find(m=>m.author.id===client.user.id&&m.embeds.some(e=>e.footer?.text===tag(b)));}
   if(m&&(m.author.id!==client.user.id||!m.embeds.some(e=>e.footer?.text===tag(b))))continue;
   const data=payload(db,s,b,status);
   if(m)await m.edit(data);else m=await c.send({...data,nonce:crypto.createHash('sha256').update(tag(b)).digest('hex').slice(0,24),enforceNonce:true});
   b.staffTreasureNotice={channelId:id,messageId:m.id,signature:sig};await saveDb(db);
   console.info('SHOP TREASURE STAFF COORDINATES POSTED batch='+b.id+' message='+m.id+' channel='+id);
  }catch(e){console.warn('SHOP TREASURE STAFF POST WAITING',e.code||e.name);}
 }
}
module.exports={CHANNEL,GUILD,privateChannel,payload,state,tick};
