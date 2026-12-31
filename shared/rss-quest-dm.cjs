'use strict';
const {ActionRowBuilder,ButtonBuilder,ButtonStyle,EmbedBuilder}=require('discord.js');
const daily=require('../dashboard/lib/rss-daily-quests.cjs');
const CHANNEL=daily.CHANNEL_ID;
const row=(buttons)=>new ActionRowBuilder().addComponents(buttons.map(b=>new ButtonBuilder().setCustomId(b.id).setLabel(b.label).setStyle(ButtonStyle.Primary)));
async function start(interaction,{loadDb}){
 if(interaction.channelId!==CHANNEL)throw Error('Utilise /quete dans <#'+CHANNEL+'>.');
 const db=await loadDb(),servers=[...(db.guilds?.[interaction.guildId]?.servers||[]),...(db.connectedServers||[])].filter(s=>(!s.guildId||s.guildId===interaction.guildId)&&s.enabled!==false&&/dayz/i.test(String(s.game||'')));
 const unique=[...new Map(servers.map(s=>[String(s.id),s])).values()].slice(0,20);
 if(!unique.length)throw Error('Aucun serveur DayZ configuré.');
 const dm=await interaction.user.createDM();
 await dm.send({content:'🎯 **EXTINCTION++ RSS — Quêtes**\\nChoisis ton serveur DayZ :',components:unique.slice(0,5).map((s,i)=>row([{id:'rssq:server:'+interaction.guildId+':'+i,label:String(s.name||s.id).slice(0,75)}]))});
 return '📩 Je t’ai envoyé le menu des quêtes en message privé.';
}
async function button(interaction,{loadDb,saveDb}){
 if(!interaction.isButton()||!interaction.customId.startsWith('rssq:'))return false;
 const [prefix,action,gid,val,category]=interaction.customId.split(':');
 const db=await loadDb();
 const servers=[...(db.guilds?.[gid]?.servers||[]),...(db.connectedServers||[])].filter(s=>(!s.guildId||s.guildId===gid)&&s.enabled!==false&&/dayz/i.test(String(s.game||'')));
 const unique=[...new Map(servers.map(s=>[String(s.id),s])).values()].slice(0,20);
 if(action==='server'){
   const s=unique[Number(val)];if(!s)throw Error('Serveur introuvable.');
   await interaction.reply({content:'Choisis ton type de quête :',components:[row(daily.CATEGORIES.map(c=>({id:'rssq:category:'+gid+':'+val+':'+c,label:c}))) ]});return true;
 }
 if(action==='category'){
   const s=unique[Number(val)];if(!s)throw Error('Serveur introuvable.');
   const pool=(db.quests||[]).filter(q=>q.guildId===gid&&q.enabled!==false&&(!q.serverId||[s.id,s.name].includes(q.serverId))&&String(q.category||q.kind||'').toLowerCase()===category);
   if(!pool.length){await interaction.reply('Aucune mission '+category+' configurée pour ce serveur.');return true;}
   const template=pool[Math.floor(Math.random()*pool.length)];
   const objectives=Array.isArray(template.objectives)?template.objectives:(template.objective?[template.objective]:[]);
   const q=daily.assign(db,{guildId:gid,userId:interaction.user.id,serverId:s.id,map:String(s.map||s.mapName||s.name),category,objectives});
   await saveDb(db);
   await interaction.reply({content:'📜 **Mission '+category+'** — '+q.map+'\\n'+objectives.map((o,i)=>(i+1)+'. '+o).join('\\n')+'\\n📸 Réponds ici avec tes captures dans l’ordre des objectifs.\\n💰 Récompense : 5 000 € après validation.'});
   return true;
 }
 return false;
}
async function message(message,{loadDb,saveDb}){
 if(message.author.bot||message.guildId||!message.attachments.size)return;
 const db=await loadDb(),quests=(db.rssDailyQuests||[]).filter(q=>q.userId===message.author.id&&q.status==='active').sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 if(!quests.length)return;
 const q=quests[0],index=q.objectives.findIndex((_,i)=>!q.proofs.some(p=>p.objectiveIndex===i&&['pending','approved'].includes(p.status)));
 if(index<0){await message.reply('⏳ Toutes tes photos sont déjà en attente de vérification.');return;}
 const attachment=message.attachments.find(a=>a.contentType?.startsWith('image/')&&/^https:\/\/(cdn.discordapp.com|media.discordapp.net)\//.test(a.url));
 if(!attachment){await message.reply('❌ Envoie une image Discord.');return;}
 const p=daily.submitProof(db,{guildId:q.guildId,userId:q.userId,questId:q.id,objectiveIndex:index,attachmentUrl:attachment.url});
 await saveDb(db);
 await message.reply('📸 Photo '+(index+1)+'/'+q.objectives.length+' reçue. Vérification en attente (ID : '+p.id+').');
}
module.exports={start,button,message};
