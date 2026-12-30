'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const cal=require('../shared/cmd-shop-calibration.cjs'),ground=require('../shared/cmd-shop-ground-test.cjs'),positions=require('../shared/cmd-dayz-positions.cjs'),model=require('../dashboard/lib/restart-shop.cjs'),map=require('../dashboard/lib/map-model.cjs');
const meta=[{name:'sakhal',id:2968040,size:15360,zoom:8},{name:'nasdara',id:3816030,size:16384,zoom:7}];
function fixture(key='sakhal'){
 const t=positions.target(key==='sakhal'?{nitradoServiceId:'20210143',ip:'95.156.250.108',port:11900}:{nitradoServiceId:'20127649',ip:'95.156.224.175',port:10800});
 const s={id:'s',guildId:'g',game:'dayz_ps',nitradoId:t.serviceId,ip:t.ip,port:t.port,restartMissionPath:'/missions/dayzOffline.'+key,restartValidated:false,restartShopEnabled:false};
 const db={guilds:{g:{servers:[s],shop:[]}},connectedServers:[{...s}],maps:[]};return {db,s};
}
test('real map sizes, north-up projection, duplicate copies, idempotent and no enable',()=>{
 for(const key of ['sakhal','nasdara']){
  const {db,s}=fixture(key),r=cal.prepare(db,'g',s,meta);assert.equal(r.status,'calibrated');assert.equal(r.changed,true);assert.equal(db.maps.length,1);const m=db.maps[0];assert.equal(m.xMax,cal.WORLDS[key].size);assert.equal(m.sourceUrl,cal.BASE+'/'+key+'/topographic');assert.equal(m.tileTemplate,cal.BASE+'/maps/'+key+'/topographic/{z}/{x}/{y}.webp');assert.deepEqual(map.unproject(m,0,0),{x:0,y:m.yMax});assert.deepEqual(map.unproject(m,1000,1000),{x:m.xMax,y:0});assert.deepEqual(map.project(m,m.xMax/2,m.yMax/2),{x:500,y:500});assert.equal(s.restartMapId,db.connectedServers[0].restartMapId);assert.equal(s.restartBootSeconds,300);assert.equal(s.restartShopEnabled,false);assert.equal(s.restartValidated,false);assert.equal(cal.prepare(db,'g',s,meta).changed,false);
 }
});
test('bad metadata or pre-existing staff map cannot overwrite',()=>{
 const {db,s}=fixture();assert.equal(cal.prepare(db,'g',s,[{...meta[0],size:123}]).changed,false);assert.equal(cal.prepare(db,'g',s,[{...meta[0],no_topographic:true}]).changed,false);assert.equal(db.maps.length,0);s.restartMapId='staff';assert.equal(cal.prepare(db,'g',s,meta).status,'staff_map_preserved');assert.equal(db.maps.length,0);
});
test('staff test has no purchase, requires zero players, then physical confirmation enables only tested class',async()=>{
 const {db,s}=fixture();cal.prepare(db,'g',s,meta);
 await assert.rejects(ground.queue(db,'g',s,'admin',3000,4000,{panelStatus:async()=>({status:'running',players:1}),verifyClass:async()=>true}),/vide/);
 assert.equal(ground.empty({status:'running'}),false);
 const b=await ground.queue(db,'g',s,'admin',3000,4000,{panelStatus:async()=>({status:'running',players:0}),verifyClass:async()=>true});
 assert.equal(ground.validBatch(db,s,b),true);assert.equal(db.shopPurchases,undefined);assert.equal(db.deliveries[0].price,0);assert.equal(s.restartShopEnabled,false);
 assert.throws(()=>ground.confirm(db,'g',s,b.id,'admin'),/complet/);
 b.status='complete';db.deliveries[0].status='restart_spawn_unverified';ground.confirm(db,'g',s,b.id,'admin');
 assert.equal(s.restartShopEnabled,true);assert.equal(s.restartCEValidated,true);assert.deepEqual(s.restartClasses,['BandageDressing']);assert.equal(db.connectedServers[0].restartCEValidated,true);
 const p=positions.choose(db,'g',s,'user',{x:3000,z:4000,y:null});assert.equal(p.y,null);assert.equal(model.prepare(db,s,{className:'BandageDressing',quantity:1},p).y,null);assert.throws(()=>model.prepare(db,s,{className:'NailBox',quantity:1},p),/non testée/);
 assert.throws(()=>ground.confirm(db,'g',s,b.id,'admin'),/complet/);
});

test('migrates only the bot-created legacy Chernarus-default link',()=>{
 const {db,s}=fixture();cal.prepare(db,'g',s,meta);
 db.maps[0].sourceUrl=cal.BASE+'/?map=sakhal';
 assert.equal(cal.prepare(db,'g',s,meta).changed,true);
 assert.equal(db.maps[0].sourceUrl,cal.BASE+'/sakhal/topographic');
 db.maps[0].sourceUrl='https://example.org/staff-map';
 assert.equal(cal.prepare(db,'g',s,meta).status,'staff_map_preserved');
});

test('all pass items are tested together, missing class stops preparation, only confirmation activates them',async()=>{
 for(const key of ['sakhal','nasdara']){
  const {db,s}=fixture(key);cal.prepare(db,'g',s,meta);
  const items=require('../dashboard/lib/cmd-dayz-pass-items.cjs').testItems();
  assert.equal(items.length,10);
  const opts={fullPass:true,panelStatus:async()=>({status:'running',players:0}),verifyClass:async()=>true};
  await assert.rejects(ground.queue(db,'g',s,'admin',3000,4000,{...opts,verifyClass:async(d,s,c)=>c!=='BandageDressing'}),/BandageDressing/);
  assert.equal(db.restartBatches,undefined);
  const b=await ground.queue(db,'g',s,'admin',3000,4000,opts);
  assert.equal(b.staffPassTest,true);assert.equal(b.ceOrder.items.length,10);
  assert.equal(ground.validBatch(db,s,b),true);assert.equal(s.restartShopEnabled,false);
  b.status='complete';db.deliveries[0].status='restart_spawn_unverified';
  assert.throws(()=>ground.confirm(db,'g',s,b.id,'admin'),/complet/);
  ground.confirm(db,'g',s,b.id,'admin',{fullPass:true});
  assert.deepEqual(s.restartClasses,items.map(i=>i.className));
  assert.deepEqual(db.connectedServers[0].restartClasses,s.restartClasses);assert.equal(s.restartShopEnabled,true);
 }
});

test('ten digital locks: only the verified class is activated after physical confirmation',async()=>{
 const {db,s}=fixture();cal.prepare(db,'g',s,meta);
 const opts={locks:true,panelStatus:async()=>({status:'running',players:0}),verifyClass:async(d,s,c)=>c==='DigitalCodeLock'};
 await assert.rejects(ground.queue(db,'g',s,'admin',3000,4000,{...opts,panelStatus:async()=>({status:'running',players:1})}),/vide/);
 await assert.rejects(ground.queue(db,'g',s,'admin',3000,4000,{...opts,verifyClass:async()=>false}),/DigitalCodeLock/);
 const b=await ground.queue(db,'g',s,'admin',3000,4000,opts);
 assert.deepEqual(b.ceOrder.items,[{className:'DigitalCodeLock',quantity:10}]);
 assert.equal(ground.validBatch(db,s,b),true);assert.equal(db.deliveries[0].price,0);
 await assert.rejects(ground.queue(db,'g',s,'admin',3000,4000,opts),/lot/);
 b.ceOrder.items[0].quantity=11;assert.equal(ground.validBatch(db,s,b),false);b.ceOrder.items[0].quantity=10;
 assert.throws(()=>ground.confirm(db,'g',s,b.id,'admin',{locks:true}),/complet/);
 b.status='complete';db.deliveries[0].status='restart_spawn_unverified';
 assert.throws(()=>ground.confirm(db,'g',s,b.id,'admin',{fullPass:true}),/complet/);
 ground.confirm(db,'g',s,b.id,'admin',{locks:true});assert.deepEqual(s.restartClasses,['DigitalCodeLock']);
});
