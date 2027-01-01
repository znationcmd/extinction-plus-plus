'use strict';
const {EmbedBuilder}=require('discord.js');
const CONFIG={
 dayz:{welcome:'1482992349205495919',leave:'1395422514536120330',interpol:'1395474258708398120',title:'EXTINCTION++ RSS · DAYZ',color:0xb32630},
 ark:{welcome:'1440684693094924288',leave:'1483444904121339984',interpol:'1417494033638359223',title:'CMD EXTINCTION · ARK',color:0x8658d6}
};
async function send(guild,id,payload){const channel=await guild.channels.fetch(id).catch(()=>null);if(!channel?.isTextBased()||typeof channel.send!=='function')return console.warn('[community] salon indisponible',id);return channel.send({...payload,allowedMentions:{parse:[],users:[]}})}
function card(member,cfg,kind){const user=member.user;return new EmbedBuilder().setColor(cfg.color).setAuthor({name:cfg.title}).setThumbnail(user.displayAvatarURL({size:256})).setTitle(kind==='join'?'👋 Bienvenue dans la communauté !':'🚪 Un membre a quitté le serveur').setDescription(kind==='join'?`**${user.username}** vient de nous rejoindre !\n\n📜 Merci de **lire et valider le règlement** de ce salon avant de commencer.\n🎮 Bon jeu et bonne aventure !`:`**${user.username}** a quitté la communauté.`).setFooter({text:`Identifiant Discord : ${user.id}`}).setTimestamp()}
async function onJoin(member,game,check){if(member.user?.bot)return;const cfg=CONFIG[game];if(!cfg)return;await send(member.guild,cfg.welcome,{embeds:[card(member,cfg,'join')]}).catch(console.error);
if(typeof check!=='function')return; // INTERPOL officiel publie lui-même le résultat dans ce salon. Ne pas dupliquer une fausse vérification.
let result={status:'unavailable'};try{result=await check(member)||result}catch(e){console.warn('[community] interpol check failed',e.message)}
const status=result.status==='flagged'?'🚨 Signalement à examiner':result.status==='clear'?'🟢 Aucun signalement dans la source consultée':'⚪ Vérification indisponible / aucune source connectée';
const embed=new EmbedBuilder().setColor(result.status==='flagged'?0xe14b4b:0x718096).setTitle('🛡️ Contrôle INTERPOL · arrivée').setDescription(`Membre : **${member.user.username}**\nID : \`${member.id}\`\nCompte créé : <t:${Math.floor(member.user.createdTimestamp/1000)}:D>\n**${status}**`).setTimestamp();
if(result.status==='flagged'&&result.source)embed.addFields({name:'Source',value:String(result.source).slice(0,200)});
await send(member.guild,cfg.interpol,{embeds:[embed]}).catch(console.error)}
async function onLeave(member,game){if(member.user?.bot)return;const cfg=CONFIG[game];if(cfg&&member.user)await send(member.guild,cfg.leave,{embeds:[card(member,cfg,'leave')]}).catch(console.error)}
// Seuls les messages de l'application INTERPOL configurée sont traités.
function parseInterpol(text){
 const t=String(text||'').replace(/\\s+/g,' ').trim();
 if(/une erreur s.est produite lors de l.analyse nitrado/i.test(t))return 'error';
 if(/ne fait l.objet d.aucun bannissement/i.test(t))return 'clear';
 if(/(?:fait l.objet d.un|est (?:actuellement )?banni|bannissement (?:détecté|trouvé|confirmé))/i.test(t)&&!/aucun bannissement/i.test(t))return 'flagged';
 return null;
}
async function onInterpolMessage(message,game){
 const cfg=CONFIG[game];if(!cfg||message.channelId!==cfg.interpol)return null;
 const authorizedId=process.env.INTERPOL_BOT_ID;
 if(!authorizedId||message.author?.id!==authorizedId)return null;
 const text=[message.content,...(message.embeds||[]).flatMap(e=>[e.title,e.description,...(e.fields||[]).map(f=>f.value)])].filter(Boolean).join(' ');
 const status=parseInterpol(text);if(!status)return null;
 // Journalisation uniquement : INTERPOL a déjà publié le message original dans le salon staff.
 console.info('[INTERPOL]',game,status,'message',message.id,'channel',message.channelId);
 return status;
}
module.exports={onJoin,onLeave,onInterpolMessage,parseInterpol,CONFIG};
