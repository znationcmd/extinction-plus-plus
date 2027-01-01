'use strict';
function observedMap(events,{guildId,serverId,since=0,limit=1000}={}){
 if(!guildId||!serverId||!Number.isSafeInteger(limit)||limit<1||limit>5000||!Number.isFinite(since))throw new Error('Invalid map scope');
 const seen=new Set(),points=[];
 for(const e of events){if(e.guildId!==guildId||e.serverId!==serverId||!e.id||seen.has(e.id)||!['movement','combat','kill'].includes(e.kind)||!Number.isFinite(e.x)||!Number.isFinite(e.z)||!Number.isFinite(e.timestamp)||e.timestamp<since)continue;seen.add(e.id);points.push({id:e.id,kind:e.kind,x:e.x,z:e.z,timestamp:e.timestamp});}
 return points.sort((a,b)=>b.timestamp-a.timestamp).slice(0,limit);
}
module.exports={observedMap};
