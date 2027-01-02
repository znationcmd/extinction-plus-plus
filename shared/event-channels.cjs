'use strict';
const {SlashCommandBuilder,ChannelType,PermissionFlagsBits}=require('discord.js');
const fields=['welcome','leave','logs','killfeed','build','alerts','restart'];
const labels={welcome:'Bienvenue',leave:'Départ',logs:'Logs',killfeed:'Killfeed',build:'Constructions',alerts:'Alertes',restart:'Redémarrages'};
function settings(db,guildId){return db.guilds?.[guildId]?.eventChannels||{};}
async function register(client){
 const command=new SlashCommandBuilder().setName('salons-auto').setDescription('Configurer les salons automatiques de ce Discord')
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addStringOption(o=>o.setName('fonction').setDescription('Fonction à configurer').setRequired(true)
 .addChoices(...fields.map(f=>({name:labels[f],value:f})),{name:'Image de redémarrage',value:'restart_image'}))
 .addChannelOption(o=>o.setName('salon').setDescription('Salon de publication').addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement))
 .addStringOption(o=>o.setName('image').setDescription('URL HTTPS de votre image (redémarrages uniquement)'));
 await client.application.commands.create(command.toJSON());
}
async function handle(i,{loadDb,saveDb}){
 if(!i.isChatInputCommand?.()||i.commandName!=='salons-auto')return false;
 if(!i.guildId||!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)){
  await i.reply({content:'Permission Gérer le serveur requise.',ephemeral:true});return true;
 }
 const field=i.options.getString('fonction'),channel=i.options.getChannel('salon'),image=i.options.getString('image');
 if(field==='restart_image'){
  if(!image||!/^https:\/\/[^\s]+$/i.test(image)||image.length>1500){await i.reply({content:'Fournis une URL HTTPS valide vers une image.',ephemeral:true});return true;}
 }else if(!channel){await i.reply({content:'Choisis un salon pour cette fonction.',ephemeral:true});return true;}
 const db=await loadDb();db.guilds||={};db.guilds[i.guildId]||={};
 const current=db.guilds[i.guildId].eventChannels||{};
 if(field==='restart_image')current.restartImageUrl=image;else current[field]=channel.id;
 db.guilds[i.guildId].eventChannels=current;await saveDb(db);
 await i.reply({content:'✅ '+(field==='restart_image'?'Image de redémarrage':labels[field])+' configuré'+(channel?' dans <#'+channel.id+'>':'')+'.',ephemeral:true});return true;
}
module.exports={fields,settings,register,handle};
