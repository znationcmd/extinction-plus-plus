'use strict';
const dgram = require('node:dgram');
const net = require('node:net');
// Limit native image cache and parallelism on the 500 MB Railway bot.
const sharp = require('sharp');
sharp.cache(false);
sharp.concurrency(1);
const {randomUUID} = require('node:crypto');
const {performance} = require('node:perf_hooks');
const {ActionRowBuilder:Row, ButtonBuilder:Button, ButtonStyle:Style, PermissionFlagsBits:P} = require('discord.js');
const rcon = require('./rcon-tools');
const panel = require('../dashboard/lib/panel-api.cjs');
const jobs = require('../dashboard/lib/bot-jobs.cjs');
const targets=require('./cmd-dayz-positions.cjs');
const roster=require('./whitelist-roster.cjs');
const CHANNEL = '1508416117788639272';
const TITLE='☣️ CMD EXTINCTION — STATUT DAYZ';
const PREFIX='cmd-dayz-status:';
const INTERVAL=60000;
const confirmations=new Map();
const knownQueryPorts={'95.156.224.175:10800':10803,'95.156.250.108:11900':11903};
let busy=null, timer=null, lastSuccess=0, messageId=null;
function guildId(){return String(process.env.GUILD_ID||'');}
function isDayz(s){return /^dayz(?:_pc|_ps|_xbox)?$/i.test(String(s?.game||''));}
function staff(guild, member, actor){
 if(!guild||guild.id!==guildId()||!member)return false;
 const founders=String(process.env.CMD_FOUNDER_DISCORD_IDS||'').split(',').map(x=>x.trim());
 return guild.ownerId===actor||founders.includes(actor)||member.permissions?.has?.(P.Administrator)===true;
}
function servers(db,gid){
 const rows=rcon.getAllServers(db,gid).filter(s=>isDayz(s)&&s.enabled!==false&&s.id&&targets.target(s)&&(panel.configured(s)||endpoint(s)));
 const map=new Map();
 for(const s of rows){
  const k=s.nitradoServiceId||s.nitradoId;
  const key=k?'nitrado:'+k:'id:'+s.id;
  if(!map.has(key))map.set(key,{...s,guildId:gid});
 }
 return [...map.values()].sort((a,b)=>String(a.map||a.name).localeCompare(String(b.map||b.name),'fr'));
}
function isAuthorized(i){return i.guildId===guildId()&&i.channelId===CHANNEL&&staff(i.guild,i.member,i.user?.id);}
function canViewWhitelist(i,db){
 if(i.guildId!==guildId()||i.guild?.id!==i.guildId||i.channelId!==CHANNEL||!i.member)return false;
 const cfg=db.guilds?.[i.guildId];
 return isAuthorized(i)||i.memberPermissions?.has?.(P.ManageGuild)===true||require('../dashboard/lib/faction-fiche.cjs').staffRoles(cfg,i.guildId).some(id=>i.member.roles?.cache?.has?.(id)===true||Array.isArray(i.member.roles)&&i.member.roles.includes(id));
}
function validInt(v,max=10000){if(v===null||v===undefined||v==='')return null;const n=Number(v);return Number.isInteger(n)&&n>=0&&n<=max?n:null;}
function normalizeStatus(v){
 const s=String(v||'').toLowerCase();
 if(['started','running','online','up'].includes(s))return 'online';
 if(['stopped','offline','down'].includes(s))return 'offline';
 if(/restart|starting|stopping|loading|install|updat/.test(s))return 'transition';
 return 'unknown';
}
function publicIPv4(ip){
 if(net.isIP(ip)!==4)return false;
 const [a,b]=ip.split('.').map(Number);
 return a>0&&a<224&&a!==10&&a!==127&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&!(a===192&&b===168)&&!(a===100&&b>=64&&b<=127);
}
function endpoint(s){
 const raw=String(s.ip||s.host||'');
 const match=raw.match(/^(\d+\.\d+\.\d+\.\d+)(?::(\d+))?$/);
 if(!match||!publicIPv4(match[1]))return null;
 const gamePort=Number(s.port||match[2]);
 const explicit=Number(s.queryPort||s.query_port||knownQueryPorts[match[1]+':'+gamePort]);
 if(!Number.isInteger(explicit)||explicit<1||explicit>65535)return null;
 return {ip:match[1],port:explicit};
}
function parseInfo(buf){
 if(buf.length<7||buf.readInt32LE(0)!==-1||buf[4]!==0x49)return null;
 let offset=6;
 const read=()=>{const j=buf.indexOf(0,offset);if(j<0||j-offset>512)throw Error('query');const v=buf.toString('utf8',offset,j);offset=j+1;return v;};
 try{read();read();read();read();offset+=2;if(offset+2>buf.length)return null;return {players:buf[offset],slots:buf[offset+1]};}catch{return null;}
}
function query(s){
 const ep=endpoint(s);if(!ep)return Promise.resolve(null);
 return new Promise(resolve=>{
  const sock=dgram.createSocket('udp4');let done=false,challenge=false,first=0;
  const finish=v=>{if(done)return;done=true;clearTimeout(timeout);try{sock.close();}catch{}resolve(v);};
  const timeout=setTimeout(()=>finish(null),2500);
  const req=Buffer.concat([Buffer.from([255,255,255,255,0x54]),Buffer.from('Source Engine Query\0')]);
  sock.on('error',()=>finish(null));
  sock.on('message',buf=>{
   if(buf.length>=9&&buf.readInt32LE(0)===-1&&buf[4]===0x41&&!challenge){challenge=true;sock.send(Buffer.concat([req,buf.subarray(5,9)]),err=>{if(err)finish(null);});return;}
   const q=parseInfo(buf);if(q)finish({...q,ping:Math.max(1,Math.round(performance.now()-first))});
  });
  sock.connect(ep.port,ep.ip,()=>{first=performance.now();sock.send(req,err=>{if(err)finish(null);});});
 });
}
function queryPlayers(s){
 const ep=endpoint(s);if(!ep)return Promise.resolve(null);
 return new Promise(resolve=>{
 const sock=dgram.createSocket('udp4');let done=false,challenge=false;
 const finish=v=>{if(done)return;done=true;clearTimeout(timeout);try{sock.close();}catch{}resolve(v);};
 const timeout=setTimeout(()=>finish(null),2500);
 const req=Buffer.from([255,255,255,255,0x55,255,255,255,255]);
 sock.on('error',()=>finish(null));
 sock.on('message',buf=>{
 if(buf.length>=9&&buf.readInt32LE(0)===-1&&buf[4]===0x41&&!challenge){challenge=true;buf.copy(req,5,5,9);sock.send(req,e=>{if(e)finish(null);});return;}
 if(buf.length<6||buf.readInt32LE(0)!==-1||buf[4]!==0x44)return;
 let off=6,named=0,names=[];for(let i=0;i<buf[5];i++){if(off>=buf.length)return finish(null);off++;const end=buf.indexOf(0,off);if(end<0||end+9>buf.length)return finish(null);if(end>off){named++;names.push(buf.toString('utf8',off,end));}off=end+9;}finish({count:buf[5],named,names});
 });
 sock.connect(ep.port,ep.ip,()=>sock.send(req,e=>{if(e)finish(null);}));
 });
}
async function inspect(db,s,deps={}){
 const service=deps.panel||panel, probe=deps.query||query;
 const [api,udp,roster,stats]=await Promise.all([
  service.configured(s)?service.status(db,s).catch(()=>null):Promise.resolve(null),
  probe(s).catch(()=>null),queryPlayers(s).catch(()=>null),service.stats?service.stats(db,s).catch(e=>{console.warn('DAYZ STATS '+String(e.message));return null;}):null
 ]);
 console.log('RSS A2S PLAYER '+targets.target(s)?.key+' '+JSON.stringify(roster&&{count:roster.count,named:roster.named})+' info='+String(udp?.players)+' api='+String(api?.players));
 const state=normalizeStatus(api?.status);
 const up=state==='unknown'&&udp?'online':state;
 const players=up==='offline'||up==='transition'?null:(validInt(udp?.players)??validInt(api?.players));
 const slots=validInt(api?.slots)||validInt(udp?.slots)||validInt(s.slots)||null;
 const latest=v=>{if(Array.isArray(v)){if(v.length===2&&v.every(x=>typeof x==='number')){const a=v[0],b=v[1];if(a>=1000000000&&a<=9999999999999)return latest(b);if(b>=1000000000&&b<=9999999999999)return latest(a);}for(let i=v.length-1;i>=0;i--){const n=latest(v[i]);if(n!==null)return n;}return null;}if(v&&typeof v==='object')return latest(v.value??v.y??v.usage);if(v===null||v===undefined||v==='')return null;const n=Number(v);return Number.isFinite(n)&&n>=0?n:null;};const st=stats?.stats||stats?.gameserver||stats||{};const ram=latest(st.memoryUsage),cpu=latest(st.cpuUsage);console.log('DAYZ STATS '+targets.target(s)?.key+' fields='+Object.keys(st).join(',')+' ram='+ram+' cpu='+cpu);return {s,status:up,players,slots,ram,cpu,ping:validInt(udp?.ping,60000),canRestart:service.configured(s)&&Boolean(api),source:api?'panel':udp?'query':'unavailable'};
}
function label(s){return String(s.name||s.map||'DayZ').replace(/[\r\n]/g,' ').slice(0,88);}
function platform(s){return s.platform||({dayz_ps:'PlayStation',dayz_xbox:'Xbox',dayz_pc:'PC'}[s.game]||'DayZ');}
function visibleRows(rows){
 // A stale alias of a verified map must not produce a second unverified card or restart control.
 const mapKey=r=>String(r.s.map||'').trim().toLowerCase()+':'+(r.s.game==='dayz'?(/ps|playstation/i.test(r.s.platform||'')?'dayz_ps':/xbox/i.test(r.s.platform||'')?'dayz_xbox':'dayz_pc'):String(r.s.game||'').toLowerCase());
 const verified=new Set(rows.filter(r=>r.source!=='unavailable'&&r.s.map).map(mapKey));
 return rows.filter(r=>r.source!=='unavailable'||!r.s.map||!verified.has(mapKey(r)));
}
const statusHistory=new Map();
function trend(values,max){const chars='▁▂▃▄▅▆▇█';return values.map(v=>chars[Math.max(0,Math.min(7,Math.round(v/Math.max(1,max)*7)))]).join('');}
function payload(rows){
 const names={online:'🟢 En ligne',offline:'🔴 Hors ligne',transition:'🟠 En cours',unknown:'⚪ Non vérifié'};
 const parts=[{type:10,content:'## ☣️ CMD EXTINCTION\n-# ÉTAT DES SERVEURS DAYZ · PLAYSTATION'}];
 for(const r of rows.slice(0,2)){
  const player=r.players===null?'—':r.players+(r.slots!==null?' / '+r.slots:'');
  const ping=r.ping===null?'Indisponible':r.ping+' ms';
  const key=String(r.s.id),history=statusHistory.get(key)||[];
  history.push({players:r.players,ping:r.ping,ram:r.ram,cpu:r.cpu});if(history.length>60)history.shift();statusHistory.set(key,history);
  const counts=history.map(x=>x.players).filter(Number.isFinite),pings=history.map(x=>x.ping).filter(Number.isFinite);
  const filled=r.players===null?0:Math.min(10,Math.round(10*r.players/Math.max(1,r.slots||10)));
  const meter=r.players===null?'Indisponible':'▰'.repeat(filled)+'▱'.repeat(10-filled);
  const graph='\n-# Occupation\n'+meter+'\n-# Joueurs · historique '+counts.length+' min\n`'+(trend(counts,r.slots||10)||'—')+'`\n-# Ping · historique '+pings.length+' min\n`'+(trend(pings,Math.max(1,...pings))||'—')+'`';

  const map=targets.target(r.s)?.key||String(r.s.map||'DayZ');
  parts.push({type:14,divider:true,spacing:1},{type:10,content:'**'+map.toUpperCase()+'** · '+names[r.status]+'\n👥 **'+player+'** joueurs  ·  📶 **'+ping+'**\n🧠 RAM : **'+(r.ram??'Indisponible')+'** · ⚙️ CPU : **'+(r.cpu??'Indisponible')+'**'});
  parts.push({type:1,components:[{type:2,style:4,label:'Redémarrer',emoji:{name:'🔄'},custom_id:PREFIX+'restart:'+String(r.s.id),disabled:!r.canRestart},{type:2,style:1,label:'Whitelist',emoji:{name:'👥'},custom_id:PREFIX+'whitelist:'+String(r.s.id)}]});
 }
 if(!rows.length)parts.push({type:10,content:'Aucun des deux serveurs PlayStation n’est actuellement lié.'});
 parts.push({type:14,divider:true,spacing:1},{type:10,content:'-# Actualisation 60 s · A2S · <t:'+Math.floor(Date.now()/1000)+':R>'});
 return {flags:32768,components:[{type:17,accent_color:0x64748b,components:parts}],allowed_mentions:{parse:[]}};
}
async function renderStatusChart(rows){
 const sharp=require('sharp'),W=900,H=rows.length*430+65;
 const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'"><rect width="100%" height="100%" rx="18" fill="#111820"/><g font-family="sans-serif" fill="#e5e7eb"><text x="30" y="40" font-size="24" font-weight="bold">CMD EXTINCTION | LIVE MONITOR</text>';
 rows.forEach((r,i)=>{
 const y=65+i*430,key=targets.target(r.s)?.key||'dayz',color=key==='sakhal'?'#64d6ff':'#ffb52e',h=statusHistory.get(String(r.s.id))||[];
 svg+='<rect x="20" y="'+y+'" width="860" height="415" rx="12" fill="#1c2530"/><text x="40" y="'+(y+32)+'" font-size="24" fill="'+color+'">'+esc(key.toUpperCase())+'</text><text x="860" y="'+(y+32)+'" text-anchor="end" font-size="20">'+esc(r.players??'—')+'/'+esc(r.slots??'—')+' joueurs | '+esc(r.ping??'—')+' ms</text>';
 for(const [j,field,label,max] of [[0,'players','JOUEURS',Math.max(1,r.slots||10)],[1,'ping','PING (ms)',Math.max(1,...h.map(v=>v.ping||0))],[2,'ram','RAM (NITRADO)',Math.max(1,...h.map(v=>v.ram||0))],[3,'cpu','CPU (NITRADO)',Math.max(1,...h.map(v=>v.cpu||0))]]){
 const x=45+(j%2)*430,top=y+85+Math.floor(j/2)*180,w=380,height=115;
 svg+='<text x="'+x+'" y="'+(top-12)+'" font-size="16">'+label+'</text>';
 for(let k=0;k<=4;k++){const gy=top+k*height/4;svg+='<path d="M'+x+' '+gy+' h'+w+'" stroke="#43505d" stroke-dasharray="4 5"/>';}
 const pts=h.map((v,k)=>Number.isFinite(v[field])?[x+(h.length===1?w:k*w/Math.max(1,h.length-1)),top+height-Math.min(1,v[field]/max)*height]:null);
 let run=[];const flush=()=>{if(!run.length)return;const d=run.map((p,k)=>(k?'L':'M')+p.join(' ')).join(' ');svg+='<path d="'+d+' L'+run[run.length-1][0]+' '+(top+height)+' L'+run[0][0]+' '+(top+height)+' Z" fill="'+color+'" opacity=".15"/><path d="'+d+'" stroke="'+color+'" stroke-width="3" fill="none"/>';const p=run[run.length-1];svg+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="'+color+'"/>';run=[];};for(const p of pts){if(p)run.push(p);else flush();}flush();
 }
 });return sharp(Buffer.from(svg+'</g></svg>')).png().toBuffer();
}
function isStatusMessage(m,client){
 return m?.author?.id===client.user.id&&(m.embeds?.some(e=>e.title===TITLE)||JSON.stringify(m.components||[]).includes('ÉTAT DES SERVEURS DAYZ'));
}
async function publish(client,loadDb){
 if(busy)return busy;
 busy=(async()=>{
  const channel=await client.channels.fetch(CHANNEL);
  if(!channel?.guildId||channel.guildId!==guildId()||!channel.isTextBased()||typeof channel.send!=='function')throw Error('Salon statut DayZ inaccessible ou hors Discord configuré.');
  const db=await loadDb(), list=servers(db,channel.guildId).slice(0,25), rows=[];
  for(let i=0;i<list.length;i+=5)rows.push(...await Promise.all(list.slice(i,i+5).map(s=>inspect(db,s))));
  const visible=visibleRows(rows);
  const data=payload(visible);const files=[];data.attachments=[];
  const parts=data.components[0].components;
  try{
   const pool=await jobs.ready();
   await pool.query('CREATE TABLE IF NOT EXISTS cmd_artwork_archive (source_id text PRIMARY KEY, channel_id text NOT NULL, mime text NOT NULL, image bytea NOT NULL)');
   const sources={...require('./rss-artwork-archive.cjs').SOURCES,[CHANNEL]:'1587902435567870004','1517230501360963676':'1587813655989457029'};
   for(const [cid,mid] of Object.entries(sources)){
    try{
     let entry=(await pool.query('SELECT mime,image FROM cmd_artwork_archive WHERE source_id=$1',[mid])).rows[0];
     if(!entry){const c=cid===CHANNEL?channel:await client.channels.fetch(cid);if(c.guildId!==channel.guildId)continue;const m=await c.messages.fetch(mid);const att=m.attachments.find(a=>a.contentType?.startsWith('image/')||/\.(png|jpe?g|gif|webp)$/i.test(a.name||''));const url=att?.url||m.embeds.find(e=>e.image?.url)?.image?.url;if(!url)continue;const res=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('HTTP '+res.status);const image=Buffer.from(await res.arrayBuffer());if(!image.length||image.length>12*1024*1024)throw Error('image size');const meta=await require('sharp')(image).metadata();const mime='image/'+meta.format;await pool.query('INSERT INTO cmd_artwork_archive(source_id,channel_id,mime,image) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[mid,cid,mime,image]);entry=(await pool.query('SELECT mime,image FROM cmd_artwork_archive WHERE source_id=$1',[mid])).rows[0];console.log('DAYZ ARTWORK ARCHIVED '+mid+' bytes='+entry.image.length);}
     if(cid===CHANNEL&&entry){const name='dayz-logo.'+entry.mime.split('/')[1];data.attachments.push({id:files.length,filename:name});files.push({name,data:entry.image});for(let i=1;i<parts.length;i++){const part=parts[i];if(part.type===10&&part.content.includes('joueurs')&&part.content.includes('📶'))parts[i]={type:9,components:[part],accessory:{type:11,media:{url:'attachment://'+name}}};}}
    }catch(e){console.warn('DAYZ ARTWORK '+mid+' '+String(e.code||e.message));}
   }
  }catch(e){console.warn('DAYZ ARTWORK DB '+String(e.code||e.message));}

  for(let i=0;i<Math.min(2,visible.length);i++){try{
   const name='dayz-'+(targets.target(visible[i].s)?.key||i)+'.png';
   const png=await renderStatusChart([visible[i]]);
   const id=files.length;files.push({name,data:png});data.attachments.push({id,filename:name});
   const buttonIndex=parts.findIndex(p=>p.type===1&&p.components?.some(c=>c.custom_id===PREFIX+'restart:'+String(visible[i].s.id)));
   if(buttonIndex>=0)parts.splice(buttonIndex,0,{type:12,items:[{media:{url:'attachment://'+name}}]});
  }catch(e){console.warn('DAYZ CHART '+e.message);}}

  const route='/channels/'+channel.id+'/messages';
  if(!messageId){
   const recent=await channel.messages.fetch({limit:100});
   let previous=recent.find(m=>isStatusMessage(m,client));
   if(!previous){
    const original=await channel.messages.fetch('1587049417385582613').catch(()=>null);
    if(isStatusMessage(original,client))previous=original;
   }
   if(!previous&&typeof channel.messages.fetchPins==='function'){
    const pinned=await channel.messages.fetchPins().catch(()=>null);
    previous=pinned?.items?.map(x=>x.message)?.find(m=>isStatusMessage(m,client));
   }
   messageId=previous?.id||null;
  }
  let raw;
  if(messageId){
   try{raw=await client.rest.patch(route+'/'+messageId,{body:{...data,embeds:[],content:null},files});}
   catch(e){if(e.code!==10008)throw e;messageId=null;}
  }
  if(!messageId){raw=await client.rest.post(route,{body:data,files});messageId=raw.id;}
  const verified=await client.rest.get(route+'/'+messageId);
  console.info('DAYZ PANEL AUTHOR '+JSON.stringify({messageId,authorId:verified.author?.id,applicationId:verified.application_id||null,botUserId:client.user?.id,authorMatchesBot:verified.author?.id===client.user?.id}));
  console.log('DAYZ CHART VERIFY attachments='+JSON.stringify((verified.attachments||[]).map(a=>({filename:a.filename,size:a.size})))+' media='+JSON.stringify(verified.components||[]).includes('dayz-nasdara.png')&&JSON.stringify(verified.components||[]).includes('dayz-sakhal.png'));if(!(verified.flags&32768)||!JSON.stringify(verified.components).includes('ÉTAT DES SERVEURS DAYZ'))throw Error('Panneau non confirmé.');
  const paired=(verified.components||[]).flatMap(c=>c.components||[]).filter(c=>c.type===1&&c.components?.some(b=>b.custom_id?.startsWith(PREFIX+'restart:'))&&c.components?.some(b=>b.custom_id?.startsWith(PREFIX+'whitelist:'))).length;
  if(paired!==Math.min(visible.length,2))throw Error('Boutons whitelist non confirmés.');
  if(!lastSuccess)console.log('DAYZ WHITELIST BUTTONS VERIFIED channel='+channel.id+' message='+messageId+' paired='+paired);

  if(!verified.pinned)await channel.messages.fetch(messageId).then(m=>m.pin()).catch(()=>{});
  if(!lastSuccess)console.log('DAYZ STATUS V2 publié et vérifié dans '+channel.id+' / '+messageId+' ; serveurs='+visible.map(r=>String(r.s.map||r.s.name)+':'+r.status+' joueurs='+String(r.players)+'/'+String(r.slots)+' ping='+String(r.ping)).join(',')+' ; ping_mesure='+visible.filter(r=>r.ping!==null).length+' ; restart_disponible='+visible.filter(r=>r.canRestart).length);
  lastSuccess=Date.now();
  return visible;
 })().finally(()=>{busy=null;});
 return busy;
}
async function enqueue(gid,user,s){
 const p=await jobs.ready(), conn=await p.connect(), jobId=randomUUID();
 try{
  await conn.query('BEGIN');
  await conn.query('SELECT pg_advisory_xact_lock(221100,1703)');
  const prior=await conn.query("SELECT id FROM extinction_bot_jobs WHERE guild_id=$1 AND kind IN ('power','dayz_panel_restart') AND payload->>'serverId'=$2 AND (status IN ('queued','running') OR updated_at>NOW()-INTERVAL '2 minutes') LIMIT 1",[gid,String(s.id)]);
  if(prior.rows.length)throw Error('Une action récente est déjà en cours pour ce serveur. Attends deux minutes.');
  await conn.query("INSERT INTO extinction_bot_jobs(id,guild_id,actor_id,kind,payload) VALUES($1,$2,$3,'dayz_panel_restart',$4)",[jobId,gid,user,JSON.stringify({serverId:String(s.id),action:'restart',channelId:CHANNEL})]);
  await conn.query('COMMIT');
 }catch(e){await conn.query('ROLLBACK').catch(()=>{});throw e;}finally{conn.release();}
 return jobId;
}
function start({client,loadDb}){
 if(timer)return;
 const tick=()=>publish(client,loadDb).catch(e=>console.warn('DAYZ STATUS : '+String(e.code||e.message).slice(0,160)));
 setTimeout(tick,12000).unref();
 timer=setInterval(tick,INTERVAL);timer.unref();
}
async function handle(i,{client,loadDb}){
 const id=String(i.customId||'');if(!id.startsWith(PREFIX))return false;
 // Acknowledge before any permission checks or database work: Discord's deadline is 3 seconds.
 if(i.isButton())await i.deferReply({ephemeral:true});
 console.info('DAYZ STATUS BUTTON ACK '+id.split(':')[1]+' guild='+String(i.guildId||'')+' channel='+String(i.channelId||''));
 if(i.guildId!==guildId()||i.channelId!==CHANNEL){await i.editReply('Salon non autorisé.');return true;}
 if(i.isButton()&&id.startsWith(PREFIX+'whitelist:')){
  try{
   const db=await loadDb();
   if(!canViewWhitelist(i,db)){await i.editReply('🔒 Liste whitelist réservée au staff de CMD EXTINCTION.');return true;}
   const s=servers(db,i.guildId).find(s=>String(s.id)===id.slice((PREFIX+'whitelist:').length));
   if(!s){await i.editReply('Serveur introuvable ou non lié.');return true;}
   const list=await roster.read({db,server:s,guildId:i.guildId});
   await i.editReply(roster.format(list));
   console.log('DAYZ WHITELIST READ verified map='+list.map+' count='+list.names.length+' active='+list.active);
  }catch(e){const limited=e?.status===429||e?.code===429;console.warn('DAYZ WHITELIST READ unavailable code='+(e?.status||e?.code||e?.name||'unknown'));await i.editReply(limited?'⏳ Nitrado limite temporairement les requêtes. Réessaie dans quelques instants.':'⚠️ Liste Nitrado non disponible ou non vérifiée. Aucune liste estimée n’est affichée.');}
  return true;
 }
 if(!isAuthorized(i)){await i.editReply('🔒 Redémarrage réservé aux administrateurs de CMD EXTINCTION.');return true;}
 if(id.startsWith(PREFIX+'restart:')&&i.isButton()){
  const db=await loadDb(), s=servers(db,i.guildId).find(s=>String(s.id)===id.slice((PREFIX+'restart:').length));
  if(!s||!panel.configured(s)){await i.editReply('Serveur non lié ou redémarrage non configuré.');return true;}
  for(const [key,c] of confirmations)if(c.expires<Date.now())confirmations.delete(key);
  const nonce=randomUUID(),expires=Date.now()+60000;
  confirmations.set(nonce,{user:i.user.id,guild:i.guildId,serverId:String(s.id),expires});
  await i.editReply({content:'⚠️ Confirmer le redémarrage de **'+label(s)+'** ? Les joueurs seront déconnectés temporairement.',components:[new Row().addComponents(new Button().setCustomId(PREFIX+'confirm:'+nonce).setLabel('Confirmer le redémarrage').setStyle(Style.Danger),new Button().setCustomId(PREFIX+'cancel:'+nonce).setLabel('Annuler').setStyle(Style.Secondary))]});
  return true;
 }
 if(i.isButton()&&(id.startsWith(PREFIX+'confirm:')||id.startsWith(PREFIX+'cancel:'))){
  const nonce=id.split(':').pop(),c=confirmations.get(nonce);
  if(!c||c.user!==i.user.id||c.guild!==i.guildId||c.expires<Date.now()){await i.editReply({content:'Confirmation expirée ou non autorisée. Ouvre une nouvelle confirmation.',components:[]});return true;}
  confirmations.delete(nonce);
  if(id.startsWith(PREFIX+'cancel:')){await i.editReply({content:'Redémarrage annulé.',components:[]});return true;}
  try{
   const db=await loadDb(),s=servers(db,i.guildId).find(s=>String(s.id)===c.serverId);
   if(!s||!panel.configured(s))throw Error('Serveur non lié ou redémarrage non configuré.');
   await enqueue(i.guildId,i.user.id,s);
   await i.editReply({content:'✅ Demande de redémarrage de **'+label(s)+'** mise en file. Le bot vérifie les droits et les livraisons du shop avant l’action. Surveille le statut.',components:[]});
  }catch(e){await i.editReply({content:'❌ Demande non enregistrée : '+String(e.message).slice(0,200),components:[]});}
  return true;
 }
 await i.editReply({content:'Commande inconnue.'});return true;
}
module.exports={queryPlayers,start,handle,canViewWhitelist,staff,isDayz,servers,inspect,parseInfo,endpoint,normalizeStatus,visibleRows,payload,CHANNEL};
