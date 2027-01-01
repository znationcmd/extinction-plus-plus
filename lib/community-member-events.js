'use strict';
const {EmbedBuilder}=require('discord.js');
const fs=require('node:fs');
const path=require('node:path');
const CONFIG={
 dayz:{welcome:'1482992349205495919',leave:'1395422514536120330',interpol:'1395474258708398120',title:'EXTINCTION++ RSS · DAYZ',color:0xb32630},
 ark:{welcome:'1440684693094924288',leave:'1483444904121339984',interpol:'1417494033638359223',title:'CMD EXTINCTION · ARK',color:0x8658d6}
};
async function send(guild,id,payload){const channel=await guild.channels.fetch(id).catch(e=>{console.warn('[community] fetch failed',id,e.code||e.message);return null});if(!channel?.isTextBased()||typeof channel.send!=='function')return console.warn('[community] salon indisponible',id);const sent=await channel.send({...payload,allowedMentions:{parse:[],users:[]}}).catch(e=>{console.warn('[community] send failed',id,e.code||e.message);throw e});console.info('[community] published',id,sent.id);return sent}
function card(member,cfg,kind){const user=member.user;return new EmbedBuilder().setColor(cfg.color).setAuthor({name:cfg.title}).setThumbnail(user.displayAvatarURL({size:256})).setTitle(kind==='join'?'👋 Bienvenue dans la communauté !':'🚪 Un membre a quitté le serveur').setDescription(kind==='join'?`**${user.username}** vient de nous rejoindre !\n\n📜 Merci de **lire et valider le règlement** de ce salon avant de commencer.\n🎮 Bon jeu et bonne aventure !`:`**${user.username}** a quitté la communauté.`).setFooter({text:`Identifiant Discord : ${user.id}`}).setTimestamp()}
async function illustrated(member,game,kind,embed){const image=await require('./community-banner').banner(game,kind==='welcome'?'Bienvenue':'Départ',0,member.client,kind).catch(e=>{console.warn('[community-assets]',e.message);return null});if(image)embed.setImage('attachment://cmd-member.png');return {embeds:[embed],...(image?{files:[{attachment:image,name:'cmd-member.png'}]}:{})};}
async function onJoin(member,game,check){console.info('[community] join event',game,member.id);const cfg=CONFIG[game];if(!cfg)return;await send(member.guild,cfg.welcome,await illustrated(member,game,'welcome',card(member,cfg,'join'))).catch(console.error);
// Consult trusted archived reports first; no match is not proof of clearance.
let result={status:'unavailable'};try{const records=fs.existsSync(archivePath)?fs.readFileSync(archivePath,'utf8').split('\n').flatMap(line=>{try{return [JSON.parse(line)]}catch{return []}}):[];const matches=records.filter(r=>r.game===game&&r.member_ids?.includes(member.id)&&['flagged','clear'].includes(r.status)).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));if(matches.length)result={status:matches[0].status,source:matches[0].source_url};}catch(e){console.warn('[community] archive lookup failed',e.message)}
const status=result.status==='flagged'?'🚨 Signalement à examiner':result.status==='clear'?'🟢 Dernier résultat archivé : aucun bannissement':'⚪ Aucun résultat exploitable dans l’historique local';
const embed=new EmbedBuilder().setColor(result.status==='flagged'?0xe14b4b:0x718096).setTitle('🛡️ Historique BOT INTERPOL Discord · arrivée').setDescription(`Membre : **${member.user.username}**\nID : \`${member.id}\`\nCompte créé : <t:${Math.floor(member.user.createdTimestamp/1000)}:D>\n**${status}**`).setTimestamp();
if(result.status==='flagged'&&result.source)embed.addFields({name:'Source',value:String(result.source).slice(0,200)});
const image=await require('./community-banner').banner(game,result.status==='flagged'?'Signalement détecté':result.status==='clear'?'Aucun signalement trouvé':'Vérification indisponible',result.status==='flagged'?0xe14b4b:result.status==='clear'?0x2ecc71:0xe6a23c,member.client,'interpol').catch(e=>{console.warn('[community-assets]',e.message);return null});if(image)embed.setImage('attachment://cmd-interpol.png');await send(member.guild,cfg.interpol,{embeds:[embed],...(image?{files:[{attachment:image,name:'cmd-interpol.png'}]}:{})}).catch(console.error)}
async function onLeave(member,game){const cfg=CONFIG[game];if(cfg&&member.user)await send(member.guild,cfg.leave,await illustrated(member,game,'leave',card(member,cfg,'leave'))).catch(console.error)}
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
module.exports={onJoin,onLeave,onInterpolMessage,backfillInterpol,parseInterpol,CONFIG};

async function selfTest(client,game){const cfg=CONFIG[game];if(!cfg)return;const audit=game==='ark'?'1484178948178055368':'1486609558204973066';const cases=[[cfg.welcome,'Bienvenue',0x2ecc71],[cfg.leave,'Départ',0xe74c3c],[cfg.interpol,'Aucun signalement trouvé',0x2ecc71],[cfg.interpol,'Signalement détecté',0xe74c3c],[cfg.interpol,'Vérification indisponible',0xe6a23c],...['Membre arrivé','Membre parti','Message supprimé','Message modifié','Suppression groupée','Rôle créé','Rôle modifié','Rôle supprimé','Salon créé','Salon supprimé','Salon déplacé','Salon modifié'].map(t=>[audit,t,/supprim|parti/i.test(t)?0xe74c3c:/créé|arrivé/i.test(t)?0x2ecc71:0xe6a23c])];for(const [id,title,color] of cases){try{const ch=await client.channels.fetch(id);const marker='CMD TEST IMAGE V4 '+title;const recent=await ch.messages.fetch({limit:100});if(recent.some(m=>m.author.id===client.user.id&&m.content===marker&&m.attachments.size))continue;const image=await require('./community-banner').banner(game,title,color,client,id===audit?'audit':id===cfg.interpol?'interpol':id===cfg.welcome?'welcome':'leave');const embed=new EmbedBuilder().setTitle('TEST TECHNIQUE · '+title).setDescription('Simulation uniquement, aucun membre réel ni résultat de bannissement.').setColor(color).setImage('attachment://cmd-test.png');const payload={content:marker,embeds:[embed],files:[{attachment:image,name:'cmd-test.png'}],allowedMentions:{parse:[]}};const sent=await ch.send(payload);const stored=await ch.messages.fetch({message:sent.id,force:true});const attachment=stored.attachments.find(a=>a.name==='cmd-test.png');console.info('[community-image-test]',title,id,attachment?.size>0?'PASS '+stored.id+' bytes='+attachment.size:'FAIL attachment missing '+stored.id);}catch(e){console.warn('[community-image-test]',title,id,'FAIL',e.code||e.message)}}}
module.exports.selfTest=selfTest;
