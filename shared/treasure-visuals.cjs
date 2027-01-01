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
 const due=Date.parse(e.expiresAt);const details=state==='waiting'?'Le cycle de livraison du coffre est en cours de vérification automatique.':state==='countdown'?'Temps restant pour trouver le coffre (indice toutes les 15 minutes) : <t:'+Math.floor(due/1000)+':R>. Écris **trouvé** dans ce salon lorsque tu l’as découvert. Ta position sera vérifiée.':state==='found'?'Le coffre a été déclaré trouvé. La chasse est terminée.':'Les 72 heures sont écoulées. Les déclarations sont fermées.';
 const embed={title:'🏴‍☠️ '+String(e.name||'Chasse au coffre marin').slice(0,100),description:'Carte : **'+String(e.map||'DayZ').slice(0,100)+'**\n'+details,color:0x9c6be8,footer:{text:marker(e)},image:{url:'attachment://'+file.name}};
 return {embeds:[embed],files:[file],components:[],allowedMentions:{parse:[]}};
}
async function updateHunt(client,db,e,saveDb,now){
 const state=hunt.mode(e,now);if(!state||e.panel?.finalRendered===true)return;const live=state==='countdown',key='hunt:'+e.id,sig=signature(state,e.expiresAt);if(e.panel?.messageId&&!shouldRefresh(key,sig,now,live))return;
 const ch=await messageIn(client,e.guildId,e.panel?.channelId||hunt.CHANNEL);let msg=e.panel?.messageId?await ch.messages.fetch(e.panel.messageId).catch(()=>null):null;
 if(!msg){let visualExact=false;const recent=await ch.messages.fetch({limit:30}).catch(()=>null);msg=recent?.find(m=>m.author.id===client.user.id&&m.embeds.some(f=>f.footer?.text===marker(e)));}
 if(msg&&(msg.author.id!==client.user.id||!msg.embeds.some(f=>f.footer?.text===marker(e))))throw Error('Panneau coffre non reconnu.');
 const file=await art.render({kind:'hunt',map:e.map,name:e.name,state,deadline:Date.parse(e.expiresAt),now:Date.now()});const payload=huntPayload(e,state,file);
 if(msg)await msg.edit({...payload,attachments:[]});else msg=await ch.send({...payload,nonce:nonce(marker(e)),enforceNonce:true});
 const final=['found','expired'].includes(state);if(!e.panel||e.panel.messageId!==msg.id||final){e.panel={messageId:msg.id,channelId:ch.id,finalRendered:final};await saveDb(db);}remembered(key,sig,now);console.info('SHOP TREASURE COUNTDOWN '+String(e.map||'DayZ')+' state='+state+(live?' deadline='+e.expiresAt:''));
}

async function mapHint(db,e,clue){
 const sharp=require('sharp'),s=hunt.serverFor(db,e),cal=require('./cmd-shop-calibration.cjs'),target=require('../dashboard/lib/dayz-positions.cjs').target(s||{}),world=cal.WORLDS[target?.key];
 const m=(db.maps||[]).find(m=>m.id===s?.restartMapId&&m.guildId===e.guildId&&m.serverId===e.serverId);
 if(!world||!m||m.cmdDzMap!==target.key||m.xMin!==0||m.yMin!==0||m.xMax!==world.size||m.yMax!==world.size||m.flipY!==true||m.tileBaseGrid!==1||m.tileTemplate!==cal.BASE+'/maps/'+target.key+'/topographic/{z}/{x}/{y}.webp')throw Error('Shop map calibration unavailable');
 const exact=clue.exact===true;
 const radii=[3000,2000,1500,1000,750,500,300,200,100],radius=radii[Math.min(radii.length-1,Math.floor((clue.index-1)/8))];
 // Stable secret offset prevents intersecting successive circles to recover the exact position.
 const seed=crypto.createHmac('sha256',process.env.DISCORD_TOKEN||process.env.DATABASE_URL||'').update(e.id).digest();
 if(!process.env.DISCORD_TOKEN&&!process.env.DATABASE_URL)throw Error('Hint secret unavailable');
 const angle=seed.readUInt32BE(0)/4294967296*Math.PI*2,offset=35+seed.readUInt32BE(4)/4294967296*50;
 const cx=e.position.x+(exact?0:Math.cos(angle)*offset),cy=world.size-e.position.z+(exact?0:Math.sin(angle)*offset);
 const zoom=Math.max(0,Math.min(m.tileMaxZoom,Math.floor(Math.log2(world.size/(radius*2.5)))+1)),n=2**zoom,tile=256,scale=n*tile/world.size;
 const span=Math.min(n*tile,Math.max(256,Math.ceil(radius*2.8*scale))),left=Math.max(0,Math.min(n*tile-span,Math.floor(cx*scale-span/2))),top=Math.max(0,Math.min(n*tile-span,Math.floor(cy*scale-span/2)));
 const x0=Math.floor(left/tile),y0=Math.floor(top/tile),x1=Math.floor((left+span-1)/tile),y1=Math.floor((top+span-1)/tile);
 const jobs=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)jobs.push((async()=>{const url=m.tileTemplate.replace('{z}',zoom).replace('{x}',x).replace('{y}',y),res=await fetch(url,{signal:AbortSignal.timeout(10000),redirect:'error'});if(!res.ok)throw Error('Map tile unavailable');const bytes=Buffer.from(await res.arrayBuffer());if(bytes.length>2000000)throw Error('Map tile too large');return {input:await sharp(bytes).resize(tile,tile).png().toBuffer(),left:(x-x0)*tile,top:(y-y0)*tile};})());
 const tiles=await Promise.all(jobs),mosaic=await sharp({create:{width:(x1-x0+1)*tile,height:(y1-y0+1)*tile,channels:3,background:'#253344'}}).composite(tiles).png().toBuffer();
 const bg=await sharp(mosaic).extract({left:left-x0*tile,top:top-y0*tile,width:span,height:span}).resize(768,768).png().toBuffer(),factor=768/span,col=radius>1500?'#ef4444':radius>300?'#f59e0b':'#22c55e';
 const overlay=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768"><circle cx="'+((cx*scale-left)*factor)+'" cy="'+((cy*scale-top)*factor)+'" r="'+(exact?9:radius*scale*factor)+'" fill="'+(exact?'#ef4444':col)+'" fill-opacity="'+(exact?'1':'.20')+'" stroke="'+(exact?'#ffffff':col)+'" stroke-width="5"/><rect x="0" y="0" width="768" height="44" fill="#101820" fill-opacity=".88"/><text x="16" y="29" font-size="21" fill="white">'+(exact?'POSITION EXACTE DU COFFRE':'ZONE DE RECHERCHE — '+radius+' m')+'</text><text x="12" y="754" font-size="14" fill="white" stroke="#111" stroke-width=".4">DZMap / auteurs des cartes DayZ</text></svg>');
 return {radius,exact,file:{attachment:await sharp(bg).composite([{input:overlay}]).png().toBuffer(),name:'zone-recherche.png'}};
}

async function updateHint(client,db,e,saveDb,now){
 if(hunt.mode(e,now)!=='countdown')return;const clue=hunt.hint(db,e,now);if(!clue)return;clue.exact=Date.parse(e.expiresAt)-now<=3600000;if(clue.index<=Number(e.lastHintIndex||0)&&(!clue.exact||e.exactHintSent===true))return;
 const ch=await messageIn(client,e.guildId,e.panel?.channelId||hunt.CHANNEL),tag='RSS TREASURE HINT '+e.id+' '+clue.index+(clue.exact?' exact':'');
 const recent=await ch.messages.fetch({limit:30}).catch(()=>null);
 if(!recent?.find(m=>m.author.id===client.user.id&&m.embeds.some(f=>f.footer?.text===tag))){
  let visual;try{visual=await mapHint(db,e,clue);}catch(err){console.warn('SHOP TREASURE MAP HINT FALLBACK',err.code||err.name);await ch.send({embeds:[{title:'🏴‍☠️ '+e.name,description:clue.text,color:0xe6b94a,footer:{text:tag}}],allowedMentions:{parse:[]},nonce:nonce(tag),enforceNonce:true});}if(visual){visualExact=visual.exact;await ch.send({embeds:[{title:'🏴‍☠️ '+e.name,description:'🧭 Indice '+clue.index+' — **'+e.map+'** : cherche dans le cercle de '+visual.radius+' m de rayon.',color:0xe6b94a,footer:{text:tag},image:{url:'attachment://'+visual.file.name}}],files:[visual.file],allowedMentions:{parse:[]},nonce:nonce(tag),enforceNonce:true});}
 }
 e.lastHintIndex=clue.index;if(clue.exact&&visualExact)e.exactHintSent=true;await saveDb(db);console.info('SHOP TREASURE HINT '+e.map+' index='+clue.index);
}
async function tick({client,loadDb,saveDb,now=Date.now(),owner=process.env.GUILD_ID}){
 if(!owner)return;const db=await loadDb();if(hunt.ensure(db,now,owner))await saveDb(db);
 try{await require('./treasure-staff.cjs').tick({client,db,saveDb,now,owner});}catch(e){console.warn('SHOP TREASURE STAFF WAITING',e.code||e.name);}
 // Notices are emitted independently of panel/FTP status, even if the game server is busy.
 // The power worker only proceeds after reading the persisted 15-minute deadline.
 for(const b of db.restartBatches||[]){if(b.guildId!==owner)continue;
  if(events.eventName(b)){const s=scope.servers(db,b.guildId).find(s=>s.id===b.serverId&&s.enabled!==false);const cleanup=b.status==='loading'&&b.ceOrder&&Number.isFinite(b.startedObservedAt)&&now-b.startedObservedAt>=b.bootSeconds*1000;
   if(s&&(b.status==='requested'||cleanup)&&!require('./treasure-position-test.cjs').hold(db,{...s,guildId:b.guildId},b)){const key=events.noticeKey(Boolean(cleanup)),note=b[key];if(!note||!Number.isFinite(Date.parse(note.announcedAt))||Date.parse(note.dueAt)-Date.parse(note.announcedAt)<events.NOTICE_MS||!Number.isFinite(Date.parse(note.dueAt))){await events.beforeStop({db,s,b,now,saveDb,cleanup:Boolean(cleanup),announce:args=>events.announceDiscord(client,args)});if(b[key]?.messageId)remembered('notice:'+b.id+':'+Boolean(cleanup),signature('countdown',b[key].dueAt),now);}}
  }
  for(const cleanup of [false,true])try{await updateNotice(client,db,b,cleanup,saveDb,now);}catch(e){console.warn('SHOP EVENT COUNTDOWN WAITING',e.code||e.name);}
 }
 for(const e of db.treasureHunts||[]){if(e.guildId!==owner)continue;try{await updateHint(client,db,e,saveDb,now);}catch(error){console.warn('SHOP TREASURE HINT WAITING',error.code||error.name);}try{await updateHunt(client,db,e,saveDb,now);}catch(error){console.warn('SHOP TREASURE PANEL WAITING',error.code||error.name);}}
}
function start(options){async function run(){if(busy)return;busy=true;let conn,locked=false;try{if(process.env.DATABASE_URL){conn=await(await require('../dashboard/lib/app-store.cjs').ready()).connect();locked=Boolean((await conn.query('SELECT pg_try_advisory_lock(221100,1722) AS locked')).rows[0]?.locked);if(!locked)return;}await tick(options);}catch(e){console.warn('SHOP TREASURE VISUALS ERROR',e.code||e.name);}finally{if(conn){if(locked)try{await conn.query('SELECT pg_advisory_unlock(221100,1722)');}catch(e){conn.release(e);conn=null;}if(conn)conn.release();}busy=false;}}
 console.info('SHOP TREASURE VISUALS READY interval=60000 duration=72h notice=15min hints=15min automatic=true');run();const timer=setInterval(run,60000);timer.unref();}
async function handle(i){
 if(!i.isButton()||!String(i.customId||'').startsWith(PREFIX))return false;
 await i.reply({ephemeral:true,content:'La chasse démarre automatiquement dès la fin du cycle confirmé du serveur. Aucun bouton du staff nécessaire.'});return true;
}
module.exports={start,tick,handle,huntPayload,updateHint};
