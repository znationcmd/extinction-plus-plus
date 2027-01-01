'use strict';
const model=require('./faction-fiche.cjs');
const crypto=require('node:crypto');
const hash=v=>crypto.createHash('sha256').update(v).digest('hex');
function nearestSettlement(db,map,x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return null;
 const collections=[db.dayzSettlements?.[map],db.mapSettlements?.[map],db.rssMapSettlements?.[map]];
 const places=collections.find(Array.isArray);
 if(!places?.length)return null;
 let best=null;
 for(const p of places){
  const px=Number(p.x),pz=Number(p.z),name=String(p.name||p.label||'').trim();
  if(!name||!Number.isFinite(px)||!Number.isFinite(pz))continue;
  const distance=Math.hypot(x-px,z-pz);
  if(!best||distance<best.distance)best={name,distance};
 }
 return best;
}
function playerDescription(db,s,e,now){
 const actor=e.actors?.[0];
 const cached=(db.livePlayers||[]).find(p=>p.guildId===s.guildId&&p.serverId===s.id&&p.uid===e.playerUid);
 const x=Number.isFinite(actor?.x)?actor.x:cached?.x;
 const z=Number.isFinite(actor?.z)?actor.z:cached?.z;
 const y=Number.isFinite(actor?.y)?actor.y:cached?.y;
 const map=model.mapKey(s.map);
 let description='Joueur : **'+e.player.slice(0,120)+'**\nHeure du journal : '+(e.logTime||'—');
 if(Number.isFinite(x)&&Number.isFinite(z)){
  description+='\n📍 **Position du joueur** : X '+x.toFixed(1)+' / Z '+z.toFixed(1)+(Number.isFinite(y)?' / Altitude '+y.toFixed(1):'');
  const url=model.locationUrl(map,{x,z});
  const nearest=nearestSettlement(db,map,x,z);if(nearest)description+='\n🏘️ **Ville ou village le plus proche** : '+nearest.name+' ('+Math.round(nearest.distance)+' m)';
  if(url)description+='\n[Voir sur iZurvive]('+url+')';
  if(!Number.isFinite(actor?.x))description+='\n*Dernière position connue (journal ADM)*';
 }else description+='\n📍 Position indisponible dans les logs ADM';
 return description;
}
function positionForEvent(db,s,e){
 const actor=(e.actors||[]).find(a=>a.uid===e.playerUid)||(e.actors||[])[0];
 const cached=(db.livePlayers||[]).find(p=>p.guildId===s.guildId&&p.serverId===s.id&&p.uid===e.playerUid);
 const x=Number.isFinite(actor?.x)?actor.x:cached?.x;
 const z=Number.isFinite(actor?.z)?actor.z:cached?.z;
 const y=Number.isFinite(actor?.y)?actor.y:cached?.y;
 if(!Number.isFinite(x)||!Number.isFinite(z))return '\n📍 Position indisponible dans les logs ADM';
 const map=model.mapKey(s.map);
 let result='\n📍 **Position du joueur** : X '+x.toFixed(1)+' / Z '+z.toFixed(1)+(Number.isFinite(y)?' / Altitude '+y.toFixed(1):'');
 const url=model.locationUrl(map,{x,z});
 if(url)result+='\n[Voir sur iZurvive]('+url+')';
 if(!Number.isFinite(actor?.x))result+='\n*Dernière position connue (journal ADM)*';
 return result;
}
function record(db,s,e,id,now){const map=model.mapKey(s.map),g=s.guildId;if(!g||(!s.customFeeds&&!s.rssDayzFeeds))return false;const settings=s.customFeeds?{playerChannelId:s.playerChannelId,deathChannelId:s.deathChannelId,buildChannelId:s.buildChannelId,buildPrivate:false,buildShowPosition:s.buildShowPosition!==false}:s.rssDayzFeeds,info=model.MAPS[map]||{name:s.map||s.name},a=e.actors?.[0];db.liveAlerts||=[];
 if(e.type==='construction'){
 const stats=db.rssConstructionStats||={},key=hash(g+':'+s.id+':'+e.playerUid);
 const count=stats[key]||={guildId:g,serverId:s.id,builds:0,placements:0};if(e.action==='built')count.builds++;if(e.action==='placed')count.placements++;
 const action={built:'Construction',placed:'Placement',dismantled:'Démontage',destroyed:'Destruction'}[e.action]||'Action';
 const coords=Number.isFinite(a?.x)&&Number.isFinite(a?.z);
 if(settings.buildChannelId)db.liveAlerts.push({id:hash(id+':rss-build'),guildId:g,serverId:s.id,channelId:settings.buildChannelId,privateStaff:settings.buildPrivate===true,kind:'construction',embed:{title:'🛠️ '+action+' · '+info.name,description:'Joueur : **'+e.player.slice(0,120)+'**\nObjet : '+e.item+'\n'+(e.tool?'Outil : '+e.tool+'\n':'')+'Constructions observées : '+count.builds+' · Placements : '+count.placements+((settings.buildPrivate===true||settings.buildShowPosition===true)?positionForEvent(db,s,e):'')+'\nHeure du journal : '+(e.logTime||'—'),color:0xBD8B36},content:'Journal de construction',createdAt:now});
 if(e.action==='built'&&coords){const links=(db.playerLinks||[]).filter(l=>l.guildId===g&&l.serverId===s.id&&l.uid===e.playerUid&&l.verified===true);if(links.length===1){const fs=(db.factions||[]).filter(f=>f.guildId===g&&f.profile&&f.members?.includes(links[0].userId));if(fs.length===1){const f=fs[0];f.profile.observations||={};f.profile.observations[map]={x:a.x,z:a.z,item:e.item,at:now};}}}
 return true;
 }
 if(['connect','disconnect'].includes(e.type)&&settings.playerChannelId){const key=String(e.player).toLowerCase();const prior=(db.liveAlerts||[]).find(a=>a.guildId===g&&a.serverId===s.id&&a.rosterEvent?.name===key&&a.rosterEvent?.type===e.type&&!a.rosterEvent.matched&&a.rosterEvent.source!==(e.source==='a2s'?'a2s':'adm')&&Math.abs(Date.parse(now)-Date.parse(a.createdAt))<900000);if(prior){prior.rosterEvent.matched=true;return true;}db.liveAlerts.push({id:hash(id+':rss-player'),guildId:g,serverId:s.id,channelId:settings.playerChannelId,privateStaff:false,kind:'player',rosterEvent:{name:key,type:e.type,source:e.source==='a2s'?'a2s':'adm'},embed:{title:(e.type==='connect'?'🟢 Connexion':'🔴 Déconnexion')+' · '+info.name,description:e.source==='a2s'?playerDescription(db,s,e,now).replace('Heure du journal : —','Heure de détection : '+new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date(now))+' (Paris)'):playerDescription(db,s,e,now),color:e.type==='connect'?0x299969:0xC44A4A},content:'Événement joueur',createdAt:now});return true;}
 if(['death','kill','suicide'].includes(e.type)&&settings.deathChannelId){if(!db.liveAlerts.some(a=>a.id===hash(id+':rss-death')))db.liveAlerts.push({id:hash(id+':rss-death'),guildId:g,serverId:s.id,channelId:settings.deathChannelId,kind:'death',embed:{title:'☠️ '+(e.type==='kill'?'Joueur éliminé':e.type==='suicide'?'Suicide':'Décès')+' · '+info.name,description:'Joueur : **'+e.player.slice(0,120)+'**'+(e.killer?'\nCause : '+e.killer.slice(0,120):'')+'\nHeure du journal : '+(e.logTime||'—')+positionForEvent(db,s,e),color:0xC44A4A},content:'Décès en jeu',createdAt:now});return true;}
 return false;
}
module.exports={record};
