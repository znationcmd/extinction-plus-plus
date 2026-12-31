'use strict';
const scope=require('../dashboard/lib/dayz-scope.cjs'),position=require('../dashboard/lib/dayz-positions.cjs');
const CHANNEL='1459577822006743131',HUNT_MS=72*60*60*1000;
function serverFor(db,e){return scope.servers(db,e.guildId).find(s=>s.id===e.serverId&&s.enabled!==false&&position.target(s)&&scope.allowedServer(db,e.guildId,s));}
function completedTreasure(b){return b?.staffTreasureTest===true&&b.status==='complete'&&Array.isArray(b.ceOrder?.treasureLoot)&&Number.isFinite(b.ceOrder.x)&&Number.isFinite(b.ceOrder.z)&&Number.isFinite(Date.parse(b.completedAt));}
function ensure(db,now=Date.now(),owner=process.env.GUILD_ID){
 if(!owner)return false;let changed=false;const all=db.restartBatches||[],latest=new Map();
 for(const b of all){if(b.guildId!==owner||b.staffTreasureTest!==true)continue;const key=b.guildId+':'+b.serverId,at=Date.parse(b.createdAt)||0;const prev=latest.get(key);if(!prev||at>Date.parse(prev.createdAt))latest.set(key,b);}
 for(const b of latest.values()){
  if(!completedTreasure(b)||Date.parse(b.completedAt)>now||now-Date.parse(b.completedAt)>HUNT_MS)continue;
  const s=serverFor(db,b);if(!s)continue;try{if(!require('./cmd-shop-ground-test.cjs').validBatch(db,s,b))continue;}catch{continue;}
  if((db.treasureHunts||[]).some(e=>e.guildId===b.guildId&&e.serverId===b.serverId&&(e.batchId===b.id||e.restartBatchId===b.id||['active','awaiting_verification'].includes(e.status))))continue;
  (db.treasureHunts||=[]).push({id:'hunt-'+b.id,guildId:b.guildId,serverId:b.serverId,batchId:b.id,map:s.map,game:s.game,name:b.eventName||'Chasse au coffre marin',position:{x:b.ceOrder.x,z:b.ceOrder.z},status:'awaiting_verification',spawnVerified:false,huntDurationHours:72,createdAt:b.completedAt});changed=true;
  console.info('SHOP TREASURE HUNT WAITING VERIFICATION '+String(s.map||s.id)+' batch='+b.id);
 }
 for(const e of db.treasureHunts||[]){if(e.guildId===owner&&e.status==='active'&&Number.isFinite(Date.parse(e.expiresAt))&&Date.parse(e.expiresAt)<=now){e.status='expired';e.expiredAt=new Date(now).toISOString();changed=true;}}
 return changed;
}
function confirm(db,g,id,actor,now=Date.now()){
 const e=(db.treasureHunts||[]).find(e=>e.id===id&&e.guildId===g);if(!e||e.status!=='awaiting_verification'||e.spawnVerified)throw Error('Chasse déjà ouverte ou introuvable.');
 const b=(db.restartBatches||[]).find(b=>b.id===e.batchId&&b.guildId===g&&b.serverId===e.serverId),s=serverFor(db,e);
 if(!s||s.map!==e.map||s.game!==e.game||!completedTreasure(b)||b.ceOrder.x!==e.position?.x||b.ceOrder.z!==e.position?.z||!require('./cmd-shop-ground-test.cjs').validBatch(db,s,b))throw Error('Cycle de coffre non confirmé ou identité de carte modifiée.');
 Object.assign(e,{status:'active',spawnVerified:true,spawnVerifiedBy:actor,spawnVerifiedAt:new Date(now).toISOString(),openedAt:new Date(now).toISOString(),expiresAt:new Date(now+HUNT_MS).toISOString(),huntDurationHours:72});
 return e;
}
function mode(e,now=Date.now()){if(e.status==='found')return 'found';if(e.status==='expired'||e.status==='active'&&Number.isFinite(Date.parse(e.expiresAt))&&Date.parse(e.expiresAt)<=now)return 'expired';if(e.status==='active'&&e.spawnVerified===true&&Number.isFinite(Date.parse(e.expiresAt)))return 'countdown';if(e.status==='awaiting_verification')return 'waiting';return null;}
module.exports={CHANNEL,HUNT_MS,ensure,confirm,mode,serverFor};
