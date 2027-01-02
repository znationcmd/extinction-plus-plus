'use strict';
const {EmbedBuilder}=require('discord.js');
const fs=require('node:fs');
const path=require('node:path');
const CONFIG={
 dayz:{welcome:'1482992349205495919',leave:'1395422514536120330',interpol:'1395474258708398120',title:'EXTINCTION++ RSS · DAYZ',color:0xb32630},
 ark:{welcome:'1440684693094924288',leave:'1483444904121339984',interpol:'1417494033638359223',title:'CMD EXTINCTION · ARK',color:0x8658d6}
};
let guildSettingsLoader=null;
function setGuildSettingsLoader(fn){guildSettingsLoader=fn;}
async function guildConfig(guild,game){
 const fallback=CONFIG[game];if(!fallback)return null;
 try{
  const db=await guildSettingsLoader?.();
  const custom=db?.guilds?.[guild.id]?.eventChannels||{};
  return {...fallback,welcome:custom.welcome||fallback.welcome,leave:custom.leave||fallback.leave,interpol:custom.logs||fallback.interpol};
 }catch(e){console.warn('[community] guild config:',e.message);return fallback;}
}
async function send(guild,id,payload){const channel=await guild.channels.fetch(id).catch(e=>{console.warn('[community] fetch failed',id,e.code||e.message);return null});if(!channel?.isTextBased()||typeof channel.send!=='function')return console.warn('[community] salon indisponible',id);const sent=await channel.send({...payload,allowedMentions:{parse:[],users:id===CONFIG.dayz.welcome||id===CONFIG.ark.welcome?(payload.content?.match(/^<@(\d+)>$/)?.slice(1)||[]):[]}}).catch(e=>{console.warn('[community] send failed',id,e.code||e.message);throw e});console.info('[community] published',id,sent.id);return sent}
function card(member,cfg,kind){const user=member.user;if(kind==='leave'){const e=new EmbedBuilder().setColor(0xe6a23c).setTitle('Un membre vient de partir… 😢').setDescription('À bientôt **'+user.username+'** ! 👋').setThumbnail(user.displayAvatarURL({size:256}));if(member.joinedTimestamp){const seconds=Math.max(0,Math.floor((Date.now()-member.joinedTimestamp)/1000));const units=[[31536000,'an','ans'],[2592000,'mois','mois'],[86400,'jour','jours'],[3600,'heure','heures'],[60,'minute','minutes'],[1,'seconde','secondes']];const [div,singular,plural]=units.find(u=>seconds>=u[0])||units[5];const n=Math.floor(seconds/div);e.setFooter({text:'Avait rejoint le serveur il y a '+n+' '+(n===1?singular:plural)});}else e.setFooter({text:'Date d’arrivée indisponible'});return e;}return new EmbedBuilder().setColor(cfg.color).setAuthor({name:cfg.title}).setThumbnail(user.displayAvatarURL({size:256})).setTitle(kind==='join'?'🎉 Ho ! Un nouveau membre !':'🚪 Un membre a quitté le serveur').setDescription(kind==='join'?('🎉 Bienvenue **'+user.username+'** sur **🧟𝕔𝕞𝕕 𝕖𝕩𝕥𝕚𝕟𝕔𝕥𝕚𝕠𝕟 ™🧟🔞** !\n\nPrépare-toi à survivre, construire et explorer un monde impitoyable.\n\n👉 N’oublie pas de lire le règlement et de rejoindre la whitelist pour bien commencer l’aventure.\n\n🧟 Bonne survie à toi, survivant !'):('**'+user.username+'** a quitté la communauté.')).setFooter({text:'Identifiant Discord : '+user.id}).setTimestamp()}
async function illustrated(member,game,kind,embed){const image=await require('./community-banner').banner(game,kind==='welcome'?'Bienvenue':'Départ',0,member.client,kind).catch(e=>{console.warn('[community-assets]',e.message);return null});if(image)embed.setImage('attachment://cmd-member.gif');return {embeds:[embed],...(image?{files:[{attachment:image,name:'cmd-member.gif'}]}:{})};}
async function onJoin(member,game,check){console.info('[community] join event',game,member.id);const cfg=await guildConfig(member.guild,game);if(!cfg)return;await send(member.guild,cfg.welcome,{...await illustrated(member,game,'welcome',card(member,cfg,'join')),content:'<@'+member.id+'>'}).catch(console.error);
// Consult trusted archived reports first; no match is not proof of clearance.
let result={status:'unavailable'};try{const records=fs.existsSync(archivePath)?fs.readFileSync(archivePath,'utf8').split('\n').flatMap(line=>{try{return [JSON.parse(line)]}catch{return []}}):[];const matches=records.filter(r=>r.game===game&&r.member_ids?.includes(member.id)&&['flagged','clear'].includes(r.status)).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));if(matches.length)result={status:matches[0].status,source:matches[0].source_url};}catch(e){console.warn('[community] archive lookup failed',e.message)}
const status=result.status==='flagged'?'🚨 Signalement à examiner':result.status==='clear'?'🟢 Dernier résultat archivé : aucun bannissement':'⚪ Aucun résultat exploitable dans l’historique local';
const embed=new EmbedBuilder().setColor(result.status==='flagged'?0xe14b4b:0x718096).setTitle('🛡️ Historique BOT INTERPOL Discord · arrivée').setDescription(`Membre : **${member.user.username}**\nID : \`${member.id}\`\nCompte créé : <t:${Math.floor(member.user.createdTimestamp/1000)}:D>\n**${status}**`).setTimestamp();
if(result.status==='flagged'&&result.source)embed.addFields({name:'Source',value:String(result.source).slice(0,200)});
const image=await require('./community-banner').banner(game,result.status==='flagged'?'Signalement détecté':result.status==='clear'?'Aucun signalement trouvé':'Vérification indisponible',result.status==='flagged'?0xe14b4b:result.status==='clear'?0x2ecc71:0xe6a23c,member.client,'interpol').catch(e=>{console.warn('[community-assets]',e.message);return null});if(image)embed.setImage('attachment://cmd-interpol.gif');await send(member.guild,cfg.interpol,{embeds:[embed],...(image?{files:[{attachment:image,name:'cmd-interpol.gif'}]}:{})}).catch(console.error)}
async function onLeave(member,game){const cfg=await guildConfig(member.guild,game);if(cfg&&member.user)await send(member.guild,cfg.leave,await illustrated(member,game,'leave',card(member,cfg,'leave'))).catch(console.error)}
// Seuls les messages de l'application INTERPOL configurée sont traités.
function parseInterpol(text){
 const t=String(text||'').replace(/\s+/g,' ').trim();
 if(/une erreur s.est produite lors de l.analyse nitrado/i.test(t))return 'error';
 if(/ne fait l.objet d.aucun bannissement/i.test(t))return 'clear';
 if(/(?:fait l.objet d.un|est (?:actuellement )?banni|bannissement (?:détecté|trouvé|confirmé))/i.test(t)&&!/aucun bannissement/i.test(t))return 'flagged';
 return null;
}
// Optional durable archive: configure INTERPOL_ARCHIVE_PATH on a persistent volume.
const archivePath=process.env.INTERPOL_ARCHIVE_PATH||path.join(process.cwd(),'data','interpol-results.jsonl');
const seen=new Set();let archiveLoaded=false;
function loadArchive(){
 if(archiveLoaded)return;archiveLoaded=true;
 try{for(const line of fs.readFileSync(archivePath,'utf8').split('\n')){if(!line)continue;try{const record=JSON.parse(line);if(record.message_id)seen.add(record.message_id)}catch{}}}
 catch(e){if(e.code!=='ENOENT')console.warn('[INTERPOL] archive read:',e.message)}
}
function trusted(message,game){
 const ids=(process.env[game==='ark'?'INTERPOL_ARK_BOT_ID':'INTERPOL_DAYZ_BOT_ID']||process.env.INTERPOL_BOT_ID||'1024744092896338021').split(',').map(s=>s.trim()).filter(Boolean);
 const webhookIds=(process.env[game==='ark'?'INTERPOL_ARK_WEBHOOK_ID':'INTERPOL_DAYZ_WEBHOOK_ID']||'').split(',').map(s=>s.trim()).filter(Boolean);
 return (ids.length&&ids.includes(message.author?.id))||(webhookIds.length&&webhookIds.includes(message.webhookId));
}
async function onInterpolMessage(message,game){
 const cfg=CONFIG[game];if(!cfg||message.channelId!==cfg.interpol||!trusted(message,game))return null;
 const content=[message.content,...(message.embeds||[]).flatMap(e=>[e.title,e.description,...(e.fields||[]).flatMap(f=>[f.name,f.value])])].filter(Boolean).join(' ');
 const status=parseInterpol(content);if(!status)return null;
 loadArchive();if(seen.has(message.id))return status;
 const mentioned=[...new Set([...content.matchAll(/<@!?(\d{17,20})>/g)].map(m=>m[1]))];
 const record={message_id:message.id,guild_id:message.guildId,channel_id:message.channelId,source_author_id:message.author?.id,source_webhook_id:message.webhookId||null,game,status,member_ids:mentioned,created_at:message.createdAt?.toISOString()||null,source_url:message.url,archived_at:new Date().toISOString()};
 try{fs.mkdirSync(path.dirname(archivePath),{recursive:true});fs.appendFileSync(archivePath,JSON.stringify(record)+'\n');seen.add(message.id)}
 catch(e){console.warn('[INTERPOL] archive write failed:',e.message);return null}
 console.info('[INTERPOL]',game,status,'archived',message.id);
 return status;
}
async function backfillInterpol(client,game){
 const cfg=CONFIG[game];if(!cfg)return;
 const ids=(process.env[game==='ark'?'INTERPOL_ARK_BOT_ID':'INTERPOL_DAYZ_BOT_ID']||process.env.INTERPOL_BOT_ID||'1024744092896338021').trim();
 const hooks=(process.env[game==='ark'?'INTERPOL_ARK_WEBHOOK_ID':'INTERPOL_DAYZ_WEBHOOK_ID']||'').trim();
 if(!ids&&!hooks){console.warn('[INTERPOL] historique ignoré: identifiant bot/webhook non configuré pour',game);return}
 const channel=await client.channels.fetch(cfg.interpol).catch(()=>null);
 if(!channel?.messages?.fetch){console.warn('[INTERPOL] historique indisponible:',cfg.interpol);return}
 const limit=Math.min(10000,Math.max(1,Number(process.env.INTERPOL_BACKFILL_LIMIT)||3000));
 let before,scanned=0,saved=0;
 while(scanned<limit){
  const batch=await channel.messages.fetch({limit:Math.min(100,limit-scanned),...(before?{before}:{})});
  if(!batch.size)break;
  for(const message of batch.values()){scanned++;if(await onInterpolMessage(message,game))saved++}
  before=batch.last().id;
  if(batch.size<Math.min(100,limit-scanned+batch.size))break;
 }
 console.info('[INTERPOL] backfill',game,'scanned',scanned,'matched',saved);
}
module.exports={onJoin,onLeave,onInterpolMessage,backfillInterpol,parseInterpol,CONFIG,setGuildSettingsLoader};

async function selfTest(client,game){await require('./community-banner').backup(client,game);const cfg=CONFIG[game];if(!cfg)return;const audit=game==='ark'?'1484178948178055368':'1486609558204973066';for(const id of [cfg.welcome,cfg.leave,cfg.interpol,audit]){try{const ch=await client.channels.fetch(id);let before,removed=0;for(let page=0;page<20;page++){const batch=await ch.messages.fetch({limit:100,...(before?{before}:{})});if(!batch.size)break;for(const m of batch.values()){if(m.author.id===client.user.id&&/^CMD TEST (?:TECHNIQUE|IMAGE V[234])\b/.test(m.content||'')){await m.delete().then(()=>removed++).catch(e=>console.warn('[community-cleanup]',m.id,e.message));}}before=batch.last().id;if(batch.size<100)break;}console.info('[community-cleanup]',game,id,removed);if(id===cfg.leave){const marker=path.join(process.env.RAILWAY_VOLUME_MOUNT_PATH||'/cmd-assets',game+'-leave-test-v2');if(!fs.existsSync(marker)){const fake={id:client.user.id,user:client.user,client,joinedTimestamp:Date.now()-180*86400000};const payload=await illustrated(fake,game,'leave',card(fake,cfg,'leave'));const sent=await ch.send({...payload,content:'CMD TEST DÉPART — simulation',allowedMentions:{parse:[]}});fs.writeFileSync(marker,sent.id);console.info('[leave-final-test]',game,sent.id,sent.attachments.size);}}}catch(e){console.warn('[community-cleanup]',game,id,e.message)}}}
module.exports.selfTest=selfTest;
