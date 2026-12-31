'use strict';
// An explicit, expiring operator request; never substitute a guessed or another player's position.
const pos=require('../dashboard/lib/dayz-positions.cjs'),scope=require('../dashboard/lib/dayz-scope.cjs'),ground=require('./cmd-shop-ground-test.cjs'),model=require('../dashboard/lib/restart-shop.cjs');
const norm=v=>String(v||'').trim().toLowerCase();
let lastReport='',lastOrderReport='';
function request(raw=process.env.CMD_TREASURE_POSITION_TEST){
 try{const r=JSON.parse(raw||'{}');return /^[a-z0-9-]{12,64}$/.test(r.id||'')&&/^\d{15,22}$/.test(r.guildId||'')&&/^[A-Za-z0-9_][A-Za-z0-9_-]{2,15}$/.test(r.psn||'')&&r.map==='sakhal'&&Number.isFinite(r.requestedAt)&&Number.isFinite(r.expiresAt)&&r.expiresAt>r.requestedAt&&r.expiresAt-r.requestedAt<=2*3600000?r:null;}catch{return null;}
}
function match(s,r){return r&&s.guildId===r.guildId&&pos.target(s)?.key===r.map;}
function hold(db,s,b,r=request()){
 return Boolean(match(s,r)&&b.staffTreasureTest===true&&b.status==='requested'&&b.operatorRequestId!==r.id&&!b.startedObservedAt&&((db.cmdTreasurePositionTest?.id!==r.id||db.cmdTreasurePositionTest?.status!=='queued')||b.positionTestPendingId===r.id));
}
function latest(db,s,r,now){
 const types=['connect','position','disconnect','death','kill','suicide'];
 const rows=(db.events||[]).filter(e=>e.guildId===s.guildId&&e.serverId===s.id&&e.source==='dayz_adm'&&norm(e.player)===norm(r.psn)&&types.includes(e.type)&&Number.isFinite(Date.parse(e.createdAt))&&Date.parse(e.createdAt)<=now&&now-Date.parse(e.createdAt)<=25*60000).reverse().sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
 const e=rows.find(e=>e.type!=='position');
 if(!e||e.type!=='disconnect'||!e.playerUid||Date.parse(e.createdAt)<r.requestedAt-25*60000||rows.some(a=>a.playerUid!==e.playerUid))return null;
 const i=rows.indexOf(e);if(rows.slice(0,i).some(e=>e.type==='position'&&Date.parse(e.createdAt)>Date.parse(rows[i].createdAt)))return null;
 for(const row of rows.slice(i)){
  if(row!==e&&row.type!=='position')break;
  if(Date.parse(e.createdAt)-Date.parse(row.createdAt)>15*60000)break;
  const a=row.actors?.find(a=>a.uid===e.playerUid&&norm(a.name)===norm(r.psn));
  if(a&&[a.x,a.y,a.z].every(Number.isFinite)&&!(a.x===0&&a.z===0))return {x:Math.round(a.x),z:Math.round(a.z),positionAt:row.createdAt,disconnectAt:e.createdAt};
 }
 return null;
}
async function tick({loadDb,saveDb,now=Date.now(),raw=process.env.CMD_TREASURE_POSITION_TEST,queueGround=ground.queue}){
 const r=request(raw);if(!r||r.guildId!==String(process.env.GUILD_ID||r.guildId))return;
 let db=await loadDb();
 if(/^web-order-[a-f0-9]{32}$/.test(r.orderStatusId||'')){
  const row=(db.deliveries||[]).find(d=>d.id===r.orderStatusId&&d.guildId===r.guildId);
  const own=row&&scope.servers(db,r.guildId).find(s=>s.id===row.serverId&&pos.target(s)?.key==='sakhal');
  const label=row&&own?'status='+row.status+' map=Sakhal point_matches='+Boolean(Number.isFinite(r.orderX)&&Number.isFinite(r.orderZ)&&Math.abs(row.x-r.orderX)<=1&&Math.abs(row.z-r.orderZ)<=1):'not_found_on_sakhal';
  if(label!==lastOrderReport){lastOrderReport=label;console.info('SHOP OPERATOR ORDER STATUS '+r.orderStatusId+' '+label);}
 }
 if((db.restartBatches||[]).some(b=>b.operatorRequestId===r.id))return;
 const s=scope.servers(db,r.guildId).map(s=>({...s,guildId:r.guildId})).find(s=>match(s,r)&&s.enabled!==false&&scope.allowedServer(db,r.guildId,s));
 const report=async(status,reason)=>{const label=r.id+' '+status+' '+reason;if(label!==lastReport){lastReport=label;console.info('SHOP TREASURE POSITION TEST '+label);}const state=db.cmdTreasurePositionTest;if(state?.id!==r.id||state.status!==status||state.reason!==reason){db.cmdTreasurePositionTest={id:r.id,status,reason,at:new Date(now).toISOString()};await saveDb(db);}};
 if(!s)return report('blocked','sakhal_not_verified');
 if(now>r.expiresAt)return report('expired','no_position_test_started');
 const b=model.active(db,s);
 if(b&&!(b.staffTreasureTest===true&&b.status==='requested'&&!b.startedObservedAt))return report('waiting_active','existing_cycle_'+b.status);
 if((db.treasureHunts||[]).some(e=>e.guildId===r.guildId&&e.serverId===s.id&&e.status==='active'&&Date.parse(e.expiresAt)>now))return report('waiting_active','existing_hunt');
 // An explicit operator-provided point (e.g. the player's last ADM screenshot) is
 // not misrepresented as a newly observed position. Preserve source and bounds.
 const supplied=r.point?.source==='user_supplied_adm_screenshot'&&[r.point.x,r.point.z].every(Number.isFinite)&&r.point.x>0&&r.point.z>0;
 const p=supplied?{x:Math.round(r.point.x),z:Math.round(r.point.z),positionAt:null,source:r.point.source}:latest(db,s,r,now);
 if(!p)return report('waiting_position','recent_verified_disconnect_or_position_missing');
 try{
  const m=ground.validServer(db,r.guildId,s);if(!ground.validCoordinates(m,p.x,p.z))return report('blocked','position_outside_map');
  let batch=b;
  if(batch){
   if(!ground.validBatch(db,s,batch)){
    // Only replace an unstarted, free operator treasure reservation, never a
    // normal order or a batch that might already have changed game files.
    const d=(db.deliveries||[]).find(d=>d.id===batch.orderIds?.[0]&&d.guildId===r.guildId&&d.serverId===s.id);
    if(!batch.staffGroundTest||batch.status!=='requested'||batch.startedObservedAt||batch.changedAt||batch.cePlan||batch.orderIds?.length!==1||!d||d.staffGroundTest!==true||d.price!==0||d.status!=='restart_reserved'||(db.shopPurchases||[]).some(a=>a.id===d.id))return report('blocked','existing_batch_invalid_not_safe_to_replace');
    batch.status='rejected';batch.error='Ancien test non commencé remplacé par le point explicitement demandé.';batch.reviewedAt=new Date(now).toISOString();
    model.updateOrder(db,d.id,r.guildId,{status:'cancelled'});
    // queueGround revalidates the map, mission, empty server and real classes.
    // Neither change is saved unless the fresh preflight succeeds.
    batch=await queueGround(db,r.guildId,s,/^\d{15,22}$/.test(r.actorId||'')?r.actorId:'railway-operator',p.x,p.z,{treasure:true});
   }else{
    // The old batch must still be wholly unstarted. Replace only the test's coordinates.
    batch.ceOrder={...batch.ceOrder,x:p.x,z:p.z};delete batch.cePlan;delete batch.positionTestPendingId;
    model.updateOrder(db,batch.orderIds[0],r.guildId,{x:p.x,z:p.z,y:null});
   }
  }else{
   batch=await queueGround(db,r.guildId,s,/^\d{15,22}$/.test(r.actorId||'')?r.actorId:'railway-operator',p.x,p.z,{treasure:true});
  }
  batch.operatorRequestId=r.id;batch.operatorSource=p.source||'railway-authorized-position-test';batch.operatorPositionAt=p.positionAt;
  db.cmdTreasurePositionTest={id:r.id,status:'queued',batchId:batch.id,at:new Date(now).toISOString(),positionAt:p.positionAt,positionSource:p.source||'dayz_adm'};
  await saveDb(db);console.info('SHOP TREASURE POSITION TEST '+r.id+' queued batch='+batch.id);
 }catch(e){db=await loadDb();if((db.restartBatches||[]).some(b=>b.operatorRequestId===r.id))return;return report('waiting_safe',/serveur doit être vide/.test(String(e.message))?'server_not_empty':'queue_preflight_unavailable');}
}
module.exports={request,hold,latest,tick};
