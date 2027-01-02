'use strict';
// The legacy seed entry was created before the Nitrado service was linked.
// Never relink or delete a record based only on a map name.
const scope=require('./dayz-scope.cjs');
const positions=require('./dayz-positions.cjs');
const LEGACY={guild:'1389518899107856405',id:'1782598780440'};
const authorized=(s,g)=>s&&s.id!=null&&(!s.guildId||String(s.guildId)===g);
function isLegacy(s,g){
 return g===LEGACY.guild&&String(s?.id)===LEGACY.id&&scope.game(s)==='dayz_ps'&&scope.mapKey(s.map)==='sakhal'&&
 ![s.nitradoId,s.nitradoServiceId,s.ip,s.port,s.host,s.panelServerId,s.rconHost,s.ftpHost,s.bridgeSecret].some(v=>v!=null&&String(v).trim())&&
 (!s.provider||s.provider==='other'||s.provider==='nitrado');
}
function verifiedSakhal(s,g){
 return authorized(s,g)&&g===LEGACY.guild&&scope.game(s)==='dayz_ps'&&scope.mapKey(s.map)==='sakhal'&&s.enabled!==false&&
 (!s.provider||s.provider==='nitrado')&&positions.target(s)?.key==='sakhal';
}
function primary(db,g){
 const out=new Map();
 for(const s of [...(db.connectedServers||[]).filter(s=>String(s.guildId)===g),...(db.guilds?.[g]?.servers||[]).filter(s=>authorized(s,g))]){
  if(!authorized(s,g))continue;
  const k=String(s.id),old=out.get(k),row={...s,guildId:g};
  // Guild settings normally win. Only an exact historical placeholder must
  // not overwrite the already verified live connection sharing that ID.
  if(old&&isLegacy(row,g)&&verifiedSakhal(old,g))continue;
  out.set(k,row);
 }
 return [...out.values()];
}
function display(db,g,{includeLegacySources=false}={}){
 const byId=new Map(primary(db,g).map(s=>[String(s.id),s]));
 if(includeLegacySources){
  const extras=[...(db.servers||[]).filter(s=>String(s.guildId)===g),...(db.ownerConfigs?.[g]?.servers||[]).filter(s=>authorized(s,g))];
  for(const s of extras)if(authorized(s,g)&&!byId.has(String(s.id)))byId.set(String(s.id),{...s,guildId:g});
 }
 const rows=[...byId.values()].filter(s=>scope.allowedServer(db,g,s));
 // Hide only the explicitly identified empty seed, and only if a real
 // matching Sakhal service remains in this same Discord. No writes or ID changes.
 const hasLive=primary(db,g).some(s=>scope.allowedServer(db,g,s)&&verifiedSakhal(s,g));
 const archived=hasLive?rows.filter(s=>isLegacy(s,g)):[];
 return {servers:rows.filter(s=>!archived.includes(s)),archivedCount:archived.length};
}
function liveAdm(db,g,s,now=Date.now()){
 if(!authorized(s,g)||String(s.guildId||g)!==g||scope.game(s)!=='dayz_ps'||!positions.target(s))return null;
 const p=db.cmdDayzPositionFeeds?.[g+':'+s.id];if(!p)return null;
 const at=Date.parse(p.checkedAt||'');
 const fresh=Number.isFinite(at)&&at<=now+10000&&now-at<=120000;
 const active=fresh&&['reading','waiting_events'].includes(p.status);
 return {active,checkedAt:Number.isFinite(at)?new Date(at).toISOString():null,status:!fresh?'stale':p.status==='reading'?'reading':p.status==='waiting_events'?'waiting_events':'unavailable',source:String(p.file||'').startsWith('api:')?'Nitrado API':'ADM'};
}
module.exports={primary,display,liveAdm,isLegacy,verifiedSakhal};
