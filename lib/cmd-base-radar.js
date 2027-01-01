'use strict';
function baseAlerts(events,{guildId,serverId,bases}){
 if(!guildId||!serverId||!Array.isArray(bases))throw Error('Invalid scope');
 return events.filter(e=>e.guildId===guildId&&e.serverId===serverId&&e.id&&Number.isFinite(e.x)&&Number.isFinite(e.z)).flatMap(e=>bases.filter(b=>b.guildId===guildId&&b.serverId===serverId&&Number.isFinite(b.x)&&Number.isFinite(b.z)&&Number.isFinite(b.radius)&&b.radius>0&&Math.hypot(e.x-b.x,e.z-b.z)<=b.radius).map(b=>({baseId:b.id,eventId:e.id,kind:e.kind,status:'observed'})));
}
module.exports={baseAlerts};
