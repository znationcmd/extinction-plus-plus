'use strict';
// Read only. The Discord panel never writes a whitelist or restarts a server.
const pos=require('./cmd-dayz-positions.cjs'),secure=require('./secure-store');
const {members,enabled}=require('./nitrado-whitelist');
const services={sakhal:'20210143',nasdara:'20127649'};
const reads=new Map();
function read({db,server,guildId,apiFactory=require('./nitrado-api').withToken}){
 const target=pos.target(server),map=target?.key;
 if(!services[map]||String(target.serviceId)!==services[map]||guildId!==String(process.env.GUILD_ID||'')||server.guildId!==guildId)throw Error('Serveur PSN non autorisé.');
 const token=secure.getGuildToken(db,guildId)||process.env.NITRADO_TOKEN;
 if(!token)throw Error('Compte Nitrado non connecté.');
 const key=guildId+':'+target.serviceId;
 if(reads.has(key))return reads.get(key);
 const promise=(async()=>{
  const api=apiFactory(token),response=await api.getGameServer(target.serviceId,{priority:true});
  const settings=response?.data?.gameserver?.settings;
  if(typeof settings?.general?.whitelist!=='string')throw Error('Liste Nitrado non reconnue.');
  const raw=members(settings.general.whitelist),unique=new Map();
  for(const name of raw)if(!unique.has(name.toLowerCase()))unique.set(name.toLowerCase(),name);
  const names=[...unique.values()].sort((a,b)=>a.localeCompare(b,'fr',{sensitivity:'base'}));
  const flag=settings?.config?.enableWhitelist;
  const active=enabled(flag)?true:[false,0,'0','false'].includes(flag)?false:null;
  return {map,active,names,checkedAt:Date.now()};
 })().finally(()=>reads.delete(key));
 reads.set(key,promise);
 return promise;
}
function format(roster){
 const title='👥 WHITELIST — '+roster.map.toUpperCase();
 const state=roster.active===true?'🟢 Whitelist activée':roster.active===false?'🔴 Whitelist désactivée (liste enregistrée)':'⚪ Activation non confirmée';
 const heading='**'+roster.names.length+' joueur'+(roster.names.length===1?'':'s')+' inscrit'+(roster.names.length===1?'':'s')+' dans la liste Nitrado**\n'+state+'\n\n';
 const safe=s=>String(s).replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\x60/g,"'");
 const lines=roster.names.map((name,i)=>String(i+1)+'. `'+safe(name)+'`');
 const full=lines.join('\n'),overflow=(heading+full).length>3900;
 const description=heading+(!lines.length?'Aucun joueur enregistré.':overflow?'La liste complète est disponible dans le fichier joint.':full);
 const result={embeds:[{title,description,color:roster.map==='sakhal'?0x64d6ff:0xffb52e,footer:{text:'Source : Nitrado · lecture à la demande'},timestamp:new Date(roster.checkedAt).toISOString()}],allowedMentions:{parse:[]},components:[]};
 if(overflow)result.files=[{attachment:Buffer.from(title+'\n'+state+'\nTotal : '+roster.names.length+'\n\n'+roster.names.map((v,i)=>(i+1)+'. '+safe(v)).join('\n'),'utf8'),name:'whitelist-'+roster.map+'.txt'}];
 return result;
}
module.exports={read,format};
