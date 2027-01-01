'use strict';
// Evidence-only raid alerts: no inference of unseen player actions.
function detectRaid(events,{windowMs=300000,threshold=3,now=Date.now()}={}){
 if(!Number.isSafeInteger(threshold)||threshold<1||!Number.isFinite(windowMs)||windowMs<=0)throw Error('Invalid raid settings');
 const groups=new Map(),seen=new Set();
 for(const e of events){if(!e||e.kind!=='structure_destroyed'||!e.guildId||!e.serverId||!e.baseId||!e.id||e.hostile!==true)continue;const t=Date.parse(e.occurredAt);if(!Number.isFinite(t)||t<now-windowMs||t>now)continue;const key=JSON.stringify([e.guildId,e.serverId,e.baseId]),id=JSON.stringify([e.guildId,e.serverId,e.id]);if(seen.has(id))continue;seen.add(id);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e);}
 return [...groups.values()].filter(g=>g.length>=threshold).map(g=>({guildId:g[0].guildId,serverId:g[0].serverId,baseId:g[0].baseId,count:g.length,evidence:g.map(e=>e.id),status:'suspected_raid'}));
}
module.exports={detectRaid};
