'use strict';
const {EmbedBuilder}=require('discord.js');
const CHANNELS={dayz:'1486609558204973066',ark:'1484178948178055368'};
const clip=(s,n=950)=>String(s??'Non disponible').slice(0,n)||'Vide';
function start(client,game){
 const id=CHANNELS[game];if(!id||client.__cmdAuditStarted)return;client.__cmdAuditStarted=true;
 async function log(guild,title,color,fields,user){if(!guild)return;try{const ch=await guild.channels.fetch(id).catch(()=>null);if(!ch?.isTextBased()||!ch.send)return;const e=new EmbedBuilder().setTitle(title).setColor(color).setTimestamp().addFields(fields.map(([name,value])=>({name,value:clip(value)})));if(user?.displayAvatarURL)e.setThumbnail(user.displayAvatarURL());const image=await require('./community-banner').banner(game,title,color,client,'audit').catch(()=>null);if(image)e.setImage('attachment://cmd-audit.gif');await ch.send({embeds:[e],...(image?{files:[{attachment:image,name:'cmd-audit.gif'}]}:{}),allowedMentions:{parse:[]}});}catch(e){console.warn('[CMD AUDIT]',game,title,e.code||e.message)}}
 const member=m=>m.user?.tag+' ('+m.id+')'+(m.user?.bot?' · BOT':'');
 client.on('guildMemberAdd',m=>log(m.guild,'📥 Membre arrivé',0x2ecc71,[['Membre',member(m)],['Compte créé','<t:'+Math.floor(m.user.createdTimestamp/1000)+':F>']],m.user));
 client.on('guildMemberRemove',m=>log(m.guild,'📤 Membre parti',0xe74c3c,[['Membre',member(m)]],m.user));
 client.on('messageDelete',m=>{if(m.channelId===id||m.author?.bot)return;return log(m.guild,'🗑️ Message supprimé',0xe74c3c,[['Auteur',m.author?.tag||'Inconnu'],['Salon','<#'+m.channelId+'>'],['Message',m.content||'Contenu non disponible (cache ou permissions)'],['ID',m.id]],m.author)});
 client.on('messageUpdate',(a,b)=>{if(b.channelId===id||b.author?.bot||a.content===b.content||b.partial)return;return log(b.guild,'✏️ Message modifié',0xf1c40f,[['Auteur',b.author?.tag],['Salon','<#'+b.channelId+'>'],['Avant',a.content],['Après',b.content],['Lien',b.url]],b.author)});
 client.on('messageDeleteBulk',(ms,ch)=>{if(ch.id===id)return;return log(ch.guild,'🗑️ Suppression groupée',0xe74c3c,[['Salon','<#'+ch.id+'>'],['Messages',ms.size]])});
 for(const [event,title,color] of [['roleCreate','👤 Rôle créé',0x2ecc71],['roleDelete','👤 Rôle supprimé',0xe74c3c]])client.on(event,r=>log(r.guild,title,color,[['Rôle',r.name+' ('+r.id+')']]));
 client.on('roleUpdate',(a,b)=>{if(a.name===b.name&&a.color===b.color&&a.permissions.bitfield===b.permissions.bitfield&&a.position===b.position)return;return log(b.guild,'👤 Rôle modifié',0xf1c40f,[['Rôle',b.name+' ('+b.id+')'],['Avant',a.name+' · position '+a.position],['Après',b.name+' · position '+b.position],['Permissions modifiées',a.permissions.bitfield!==b.permissions.bitfield?'Oui':'Non']])});
 for(const [event,title,color] of [['channelCreate','📁 Salon créé',0x2ecc71],['channelDelete','📁 Salon supprimé',0xe74c3c]])client.on(event,c=>log(c.guild,title,color,[['Salon',c.name+' ('+c.id+')']]));
 client.on('channelUpdate',(a,b)=>{if(!b.guild)return;const moved=a.parentId!==b.parentId||a.rawPosition!==b.rawPosition;const changed=a.name!==b.name||a.topic!==b.topic||a.rateLimitPerUser!==b.rateLimitPerUser||a.permissionOverwrites?.cache?.size!==b.permissionOverwrites?.cache?.size;if(!moved&&!changed)return;return log(b.guild,moved?'↔️ Salon déplacé':'⚙️ Salon modifié',0xf1c40f,[['Salon',b.name+' ('+b.id+')'],['Avant',a.name+' · catégorie '+(a.parent?.name||'Aucune')+' · position '+a.rawPosition],['Après',b.name+' · catégorie '+(b.parent?.name||'Aucune')+' · position '+b.rawPosition]])});
 console.info('[CMD AUDIT] enabled',game,id);
}
module.exports={start};
