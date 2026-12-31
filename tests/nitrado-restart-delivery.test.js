'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const watch=require('../shared/nitrado-restart-delivery.cjs'),ground=require('../shared/cmd-shop-ground-test.cjs'),model=require('../dashboard/lib/restart-shop.cjs');
const t=Date.parse('2026-12-31T06:00:00Z'),g='1389518899107856405',h='1389518899107856406',u='1397096854159622285';
const status=(n,players=0,state='started')=>({source:'nitrado',status:state,players,lastStatusChange:n/1000});
const ctx={identity:'20210143|dayz_ps|sakhal',oldestOrderAt:t+1000,startedAt:t,internalAt:0};
test('Nitrado time normalization supports Unix and ISO values; invalid input is ignored',()=>{
 assert.equal(watch.epoch(t/1000),t);assert.equal(watch.epoch(String(t)),t);assert.equal(watch.epoch('2026-12-31 06:00:00'),t);assert.equal(watch.epoch('yesterday'),null);
});
test('new running timestamp or observed external stop/start creates one trigger; old boot does not',()=>{
 const first=watch.observe(null,status(t-5000),{...ctx,now:t+2000});assert.equal(first.signal,undefined);
 const next=watch.observe(first,status(t+30000),{...ctx,now:t+35000});assert.equal(next.signal.token,'nitrado:'+(t+30000));
 const same=watch.observe(next,status(t+30000),{...ctx,now:t+45000});assert.deepEqual(next.signal,same.signal);
 const a=watch.observe(first,{source:'nitrado',status:'restarting'},{...ctx,now:t+20000});
 const b=watch.observe(a,{source:'nitrado',status:'started'},{...ctx,now:t+25000});assert.equal(b.signal.token,'transition:'+(t+20000));
});
test('ignore initial old boot, consumed signal, internal delivery restarts, stale data and unknown state',()=>{
 const first=watch.observe(null,status(t+2000),{...ctx,startedAt:t+10000,now:t+15000});assert.equal(first.signal,undefined);
 const event=watch.observe(first,status(t+30000),{...ctx,now:t+35000});
 const consumed={...event,consumed:event.signal.token};delete consumed.signal;
 assert.equal(watch.observe(consumed,status(t+30000),{...ctx,now:t+50000}).signal,undefined);
 const internal=watch.observe(consumed,status(t+60000),{...ctx,now:t+180000,internalAt:t+170000});assert.equal(internal.signal,undefined);
 assert.equal(watch.observe(internal,status(t+60000),{...ctx,now:t+200000,internalAt:t+170000}).signal,undefined);
 assert.equal(watch.observe(null,status(t+10000),{...ctx,now:t+watch.MAX_WAIT+11000}).signal,undefined);
 assert.equal(watch.observe(first,{source:'nitrado',status:'unknown'},{...ctx,now:t+35000}),first);
});
function fixture(map='Sakhal'){
 const sak=map==='Sakhal',s={id:'s',guildId:g,game:'dayz_ps',map,provider:'nitrado',enabled:true,shopEnabled:true,nitradoServiceId:sak?'20210143':'20127649',ip:sak?'95.156.250.108':'95.156.224.175',port:sak?11900:10800,restartMissionPath:'/mission/dayzoffline.'+map.toLowerCase(),restartMapId:'m',restartBootSeconds:120,restartClasses:[],restartShopEnabled:false,restartValidated:false};
 const d={id:'order1',guildId:g,userId:u,serverId:s.id,map,game:s.game,deliveryMode:'dayz_restart',staffShop:true,price:0,staffCatalogTrial:true,staffTestPending:true,status:'staff_test_pending',x:5351,z:10151,y:null,items:[{className:'WeaponCleaningKit',quantity:1}],createdAt:new Date(t+1000).toISOString()};
 const db={guilds:{[g]:{servers:[s]}},maps:[{id:'m',name:map,guildId:g,serverId:s.id,game:s.game,worldCoordinates:true,public:true,cmdDzMap:map.toLowerCase(),xMin:0,yMin:0,xMax:sak?15360:16384,yMax:sak?15360:16384}],deliveries:[d],shopPurchases:[{...d}]};
 return {db,s,d};
}
test('feature on for the two owner servers; other Discords must enable explicitly; disabled server is never watched',()=>{
 const {s}=fixture();assert.equal(watch.enabled(s,g),true);assert.equal(watch.enabled(fixture('Nasdara').s,g),true);assert.equal(watch.enabled(s,h),false);assert.equal(watch.enabled({...s,externalRestartDeliveryEnabled:false},g),false);assert.equal(watch.enabled({...s,externalRestartDeliveryEnabled:true},h),true);assert.equal(watch.enabled({...s,enabled:false},g),false);
});
test('real staff catalogue test queues only after an external restart and load delay, only when empty, exactly once',async()=>{
 for(const map of ['Sakhal','Nasdara']){
  const {db,s,d}=fixture(map);let info=status(t-5000),writes=0,checks=0;
  const deps={saveDb:async()=>{writes++},status:async()=>info,findServer:(_,gid,id)=>gid===g&&id==='s'?s:null,owner:g,startedAt:t,queueTrial:(db,s,o)=>ground.queueStaffCatalogTrial(db,s,{...o,checkClasses:async()=>{checks++;return [];}})};
  await watch.poll(db,{...deps,now:t+2000});assert.equal(db.restartBatches,undefined);
  info=status(t+30000);await watch.poll(db,{...deps,now:t+31000});assert.equal(db.restartBatches,undefined);
  info=status(t+30000,2);await watch.poll(db,{...deps,now:t+151000});assert.equal(db.restartBatches,undefined);
  info=status(t+30000,0);const b=await watch.poll(db,{...deps,now:t+180000});assert.equal(b.status,'requested');assert.equal(b.externalRestart.token,'nitrado:'+(t+30000));assert.deepEqual(b.orderIds,[d.id]);assert.equal(d.status,'restart_reserved');assert.equal(checks,1);
  assert.equal(await watch.poll(db,{...deps,now:t+181000}),null);assert.equal(db.restartBatches.length,1);assert.equal(db.shopPurchases[0].price,0);assert.ok(writes>0);
  // A second queued order after the controlled cycle must not self-trigger.
  b.status='complete';b.completedAt=new Date(t+360000).toISOString();db.deliveries.push({...d,id:'order2',status:'staff_test_pending',createdAt:new Date(t+200000).toISOString()});
  info=status(t+300000);await watch.poll(db,{...deps,now:t+500000});assert.equal(db.restartBatches.length,1);
 }
});
test('new order alone cannot trigger an old boot; missing player count or absent class cannot reserve it',async()=>{
 const {db,s}=fixture();let info=status(t-10000),checks=0;
 const deps={saveDb:async()=>{},status:async()=>info,findServer:()=>s,owner:g,startedAt:t,queueTrial:(db,s,o)=>ground.queueStaffCatalogTrial(db,s,{...o,checkClasses:async(_,__,classes)=>{checks++;return classes}})};
 await watch.poll(db,{...deps,now:t+5000});assert.equal(db.restartBatches,undefined);
 info={source:'nitrado',status:'started',lastStatusChange:(t+20000)/1000};await watch.poll(db,{...deps,now:t+150000});assert.equal(checks,0);
 info=status(t+20000);await watch.poll(db,{...deps,now:t+200000});assert.equal(checks,1);assert.equal(db.restartBatches,undefined);
});
