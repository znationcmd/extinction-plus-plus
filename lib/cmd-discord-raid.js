'use strict';
function detectJoinBurst(events,{guildId,now=Date.now(),windowMs=60000,threshold=10}={}){
 if(!guildId||!Number.isSafeInteger(threshold)||threshold<2||!Number.isFinite(windowMs)||windowMs<=0)throw Error('Invalid settings');
 const ids=new Set(events.filter(e=>e.guildId===guildId&&e.kind==='member_join'&&e.memberId&&Date.parse(e.occurredAt)>=now-windowMs&&Date.parse(e.occurredAt)<=now).map(e=>e.memberId));
 return {guildId,count:ids.size,alert:ids.size>=threshold,action:'notify_staff'};
}
module.exports={detectJoinBurst};
