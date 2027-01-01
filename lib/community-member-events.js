'use strict';
const {EmbedBuilder}=require('discord.js');
const CONFIG={
 dayz:{welcome:'1482992349205495919',leave:'1395422514536120330',interpol:'1395474258708398120',title:'EXTINCTION++ RSS · DAYZ',color:0xb32630},
 ark:{welcome:'1440684693094924288',leave:'1483444904121339984',interpol:'1417494033638359223',title:'CMD EXTINCTION · ARK',color:0x8658d6}
};
async function send(guild,id,payload){const channel=await guild.channels.fetch(id).catch(()=>null);if(!channel?.isTextBased()||typeof channel.send!=='function')return console.warn('[community] salon indisponible',id);return channel.send({...payload,allowedMentions:{parse:[],users:[]}})}
function card(member,cfg,kind){const user=member.user;return new EmbedBuilder().setColor(cfg.color).setAuthor({name:cfg.title}).setThumbnail(user.displayAvatarURL({size:256})).setTitle(kind==='join'?'👋 Bienvenue dans la communauté !':'🚪 Un membre a quitté le serveur').setDescription(kind==='join'?`**${user.username}** vient de nous rejoindre !\n\n📜 Merci de **lire et valider le règlement** de ce salon avant de commencer.\n🎮 Bon jeu et bonne aventure !`:`**${user.username}** a quitté la communauté.`).setFooter({text:`Identifiant Discord : ${user.id}`}).setTimestamp()}
async function onJoin(member,game,check){if(member.user?.bot)return;const cfg=CONFIG[game];if(!cfg)return;await send(member.guild,cfg.welcome,{embeds:[card(member,cfg,'join')]}).catch(console.error);
let result={status:'unavailable'};try{if(typeof check==='function')result=await check(member)||result}catch(e){console.warn('[community] interpol check failed',e.message)}
const status=result.status==='flagged'?'🚨 Signalement à examiner':result.status==='clear'?'🟢 Aucun signalement dans la source consultée':'⚪ Vérification indisponible / aucune source connectée';
const embed=new EmbedBuilder().setColor(result.status==='flagged'?0xe14b4b:0x718096).setTitle('🛡️ Contrôle INTERPOL · arrivée').setDescription(`Membre : **${member.user.username}**\nID : \`${member.id}\`\nCompte créé : <t:${Math.floor(member.user.createdTimestamp/1000)}:D>\n**${status}**`).setTimestamp();
if(result.status==='flagged'&&result.source)embed.addFields({name:'Source',value:String(result.source).slice(0,200)});
await send(member.guild,cfg.interpol,{embeds:[embed]}).catch(console.error)}
async function onLeave(member,game){if(member.user?.bot)return;const cfg=CONFIG[game];if(cfg&&member.user)await send(member.guild,cfg.leave,{embeds:[card(member,cfg,'leave')]}).catch(console.error)}
module.exports={onJoin,onLeave,CONFIG};
