'use strict';
function planEvent(config,{guildId,serverId,mapId,cycleId}){
 if(!guildId||!serverId||!mapId||!cycleId||config.guildId!==guildId||config.serverId!==serverId||config.mapId!==mapId||!['convoy','airdrop'].includes(config.kind)||!config.id)throw Error('Invalid event scope');
 const points=config.points;if(!Array.isArray(points)||points.length<(config.kind==='convoy'?2:1)||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.z)))throw Error('Invalid event positions');
 if(!Array.isArray(config.loot)||!config.loot.length||config.loot.some(l=>typeof l.type!=='string'||!l.type||!Number.isSafeInteger(l.quantity)||l.quantity<1))throw Error('Invalid loot');
 return {guildId,serverId,mapId,eventKey:JSON.stringify([guildId,serverId,mapId,config.id,cycleId]),kind:config.kind,points:points.map(p=>({x:p.x,z:p.z})),loot:config.loot.map(l=>({type:l.type,quantity:l.quantity})),status:'pending_validation'};
}
module.exports={planEvent};
