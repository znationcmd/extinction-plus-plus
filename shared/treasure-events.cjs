'use strict';
const scope=require('../dashboard/lib/dayz-scope.cjs'),position=require('../dashboard/lib/dayz-positions.cjs');
const CHANNEL='1459577822006743131',HUNT_MS=72*60*60*1000,HINT_MS=15*60*1000;
function serverFor(db,e){return scope.servers(db,e.guildId).find(s=>s.id===e.serverId&&s.enabled!==false&&position.target(s)&&scope.allowedServer(db,e.guildId,s));}
function completedTreasure(b){return b?.staffTreasureTest===true&&b.status==='complete'&&Array.isArray(b.ceOrder?.treasureLoot)&&Number.isFinite(b.ceOrder.x)&&Number.isFinite(b.ceOrder.z)&&Number.isFinite(Date.parse(b.completedAt));}
function confirmedCycle(db,e){const s=serverFor(db,e),b=(db.restartBatches||[]).find(b=>b.id===e.batchId&&b.guildId===e.guildId&&b.serverId===e.serverId);try{return Boolean(s&&s.map===e.map&&s.game===e.game&&completedTreasure(b)&&b.ceOrder.x===e.position?.x&&b.ceOrder.z===e.position?.z&&require('./cmd-shop-ground-test.cjs').validBatch(db,s,b));}catch{return false;}}
function open(e,at,now){
 Object.assign(e,{status:at+HUNT_MS<=now?'expired':'active',cycleConfirmed:true,spawnVerified:false,openedAt:new Date(at).toISOString(),expiresAt:new Date(at+HUNT_MS).toISOString(),huntDurationHours:72});
 if(e.status==='expired')e.expiredAt=new Date(now).toISOString();
}
function ensure(db,now=Date.now(),owner=process.env.GUILD_ID){
 if(!owner)return false;let changed=false;const all=db.restartBatches||[],latest=new Map();
 for(const e of db.treasureHunts||[]){if(e.guildId!==owner)continue;if(e.status==='awaiting_verification'&&confirmedCycle(db,e)){const b=all.find(b=>b.id===e.batchId&&b.guildId===e.guildId&&b.serverId===e.serverId),at=Date.parse(b.completedAt);if(at<=now){open(e,at,now);changed=true;}}if(e.status==='active'&&Number.isFinite(Date.parse(e.expiresAt))&&Date.parse(e.expiresAt)<=now){e.status='expired';e.expiredAt=new Date(now).toISOString();changed=true;}}
 for(const b of all){if(b.guildId!==owner||!completedTreasure(b))continue;const key=b.guildId+':'+b.serverId,at=Date.parse(b.completedAt),prev=latest.get(key);if(!prev||at>Date.parse(prev.completedAt))latest.set(key,b);}
 for(const b of latest.values()){
  const at=Date.parse(b.completedAt);if(at>now||now-at>=HUNT_MS)continue;
  const s=serverFor(db,b);if(!s)continue;
  if((db.treasureHunts||[]).some(e=>e.guildId===b.guildId&&e.serverId===b.serverId&&(e.batchId===b.id||e.restartBatchId===b.id||['active','awaiting_verification'].includes(e.status))))continue;
  const e={id:'hunt-'+b.id,guildId:b.guildId,serverId:b.serverId,batchId:b.id,map:s.map,game:s.game,name:b.eventName||'Chasse au coffre marin',position:{x:b.ceOrder.x,z:b.ceOrder.z},createdAt:b.completedAt};
  if(!confirmedCycle(db,e))continue;open(e,at,now);(db.treasureHunts||=[]).push(e);changed=true;
  console.info('SHOP TREASURE HUNT AUTO OPEN '+String(s.map||s.id)+' batch='+b.id+' deadline='+e.expiresAt);
 }
 return changed;
}
function mode(e,now=Date.now()){if(e.status==='found')return 'found';if(e.status==='expired'||e.status==='active'&&Number.isFinite(Date.parse(e.expiresAt))&&Date.parse(e.expiresAt)<=now)return 'expired';if(e.status==='active'&&(e.spawnVerified===true||e.cycleConfirmed===true)&&Number.isFinite(Date.parse(e.expiresAt)))return 'countdown';if(e.status==='active'&&e.spawnVerified!==true)return 'waiting';if(e.status==='awaiting_verification')return 'waiting';return null;}
function hint(db,e,now=Date.now()){
 if(mode(e,now)!=='countdown')return null;const elapsed=now-Date.parse(e.openedAt);if(!Number.isFinite(elapsed)||elapsed<HINT_MS)return null;
 const s=serverFor(db,e),world=require('./cmd-shop-calibration.cjs').WORLDS[position.target(s||{})?.key];if(!world||![e.position?.x,e.position?.z].every(v=>Number.isFinite(v)&&v>0&&v<world.size))return null;
 const index=Math.floor(elapsed/HINT_MS),size=[8000,4000,2000,1000,500,500,250][Math.min(6,Math.floor((index-1)/8))];
 // Rotate the grid origin while keeping at least 250 m of uncertainty on each axis.
 const range=(v,shift)=>{let lo=Math.floor((v+shift)/size)*size-shift;lo=Math.max(0,Math.min(world.size-size,lo));return [lo,lo+size];};
 const shift=Math.floor((index%4)*size/4),x=range(e.position.x,shift),z=range(e.position.z,Math.floor(((index+2)%4)*size/4));
 return {index,text:'🧭 Indice '+index+' — **'+e.map+'** : cherche dans un secteur de '+size+' m × '+size+' m. X : '+x[0]+'–'+x[1]+' ; Z : '+z[0]+'–'+z[1]+'.'};
}
module.exports={CHANNEL,HUNT_MS,HINT_MS,ensure,mode,serverFor,confirmedCycle,hint};
