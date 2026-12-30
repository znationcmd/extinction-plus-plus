'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vehicle=require('../dashboard/lib/vehicle-ce.cjs'),model=require('../dashboard/lib/restart-shop.cjs'),catalog=require('../dashboard/lib/cmd-shop.cjs'),ce=require('../shared/ce-shop-ftp'),worker=require('../shared/restart-shop-worker');
const g='123456789012345678',user='123456789012345679',admin='123456789012345680',foreign='123456789012345681';
function fixture(game='dayz_ps'){
 const s={id:'s',guildId:g,game,map:'Sakhal',enabled:true,restartShopEnabled:true,restartValidated:true,restartCEValidated:true,restartMissionPath:'/mission',restartMapId:'m',restartBootSeconds:120,restartClasses:['BandageDressing']};
 const item={id:'item',name:'ADA',cmdCatalog:true,cmdVehicle:true,deliveryMode:vehicle.MODE,game,serverId:'s',map:s.map,className:'OffroadHatchback',vehicleRestockSeconds:300,vehicleRespawn:true,price:100};
 const db={guilds:{[g]:{servers:[s],shop:[item]}},maps:[{id:'m',name:'Sakhal',guildId:g,serverId:'s',game,worldCoordinates:true,xMin:0,xMax:10000,yMin:0,yMax:10000}],deliveries:[],shopPurchases:[],bank:{accounts:[{guildId:g,userId:user,bank:20}]}};
 return {s,item,db};
}
function cert(db,s,item){const d=vehicle.queueTest(db,s,item,admin,{x:10,z:20});Object.assign(d,{status:'vehicle_cancelled',vehicleTestConfirmedAt:new Date().toISOString()});return d;}
function order(db,s,item,id='a',position={x:100,z:200}){const d={id,guildId:g,userId:user,itemName:item.name,price:item.price,...vehicle.prepare(db,s,item,position,id)};db.deliveries.push(d);db.shopPurchases.push({...d});return d;}
const initial=['<events><event name="Existing"><active>1</active></event></events>','<eventposdef><event name="Existing"><pos x="5" z="5"/></event></eventposdef>'];
test('test physique obligatoire par classe, carte, serveur et Discord sur toutes plateformes',()=>{
 for(const game of ['dayz_ps','dayz_xbox','dayz_pc']){
 const {db,s,item}=fixture(game);assert.equal(catalog.ready(db,g,s,item).ok,false);const t=vehicle.queueTest(db,s,item,admin,{x:100,z:200});assert.equal(db.shopPurchases.length,0);assert.throws(()=>vehicle.confirmTest(db,g,t.id,admin,{persisted:true,respawned:true}));t.status='vehicle_active';assert.throws(()=>vehicle.confirmTest(db,g,t.id,admin,{persisted:true,respawned:false}));vehicle.confirmTest(db,g,t.id,admin,{persisted:true,respawned:true});assert.equal(catalog.ready(db,g,s,item).ok,false);t.status='vehicle_cancelled';assert.equal(catalog.ready(db,g,s,item).ok,true);assert.equal(vehicle.certified(db,{...s,game:'dayz_other'},item.className),false);assert.equal(vehicle.certified(db,{...s,guildId:foreign},item.className),false);assert.equal(vehicle.certified(db,{...s,restartMissionPath:'/new'},item.className),false);assert.throws(()=>order(db,s,item,'bad',{x:20000,z:20}));}
});
test('un seul événement permanent par commande, préserve les autres et désactive seulement le bon respawn',()=>{
 const {db,s,item}=fixture();cert(db,s,item);let d=order(db,s,item,'a'),other=order(db,s,item,'b',{x:300,z:400}),a=vehicle.operation(db,s,d),b=vehicle.operation(db,s,other);
 assert.notEqual(a.name,b.name);assert.match(a.events,/<nominal>1<\/nominal><min>1<\/min><max>1<\/max>/);assert.match(a.events,/deletable="0".*remove_damaged="1"/);assert.match(a.spawns,/x="100" z="200"/);
 const installed=ce.vehicleXml(initial,[a,b]);assert.throws(()=>ce.vehicleXml(installed,[a]),/already exists/);d.status='vehicle_active';vehicle.cancel(db,g,d.id,{actorId:user});let c=vehicle.operation(db,s,d);const stopped=ce.vehicleXml(installed,[c]);assert.equal(stopped[1],installed[1]);assert.equal(stopped[0],installed[0].replace(a.events,a.events.replace('<active>1</active>','<active>0</active>')));assert.ok(stopped[0].includes(b.events));assert.ok(stopped[0].includes('<event name="Existing"><active>1</active></event>'));assert.throws(()=>ce.vehicleXml(stopped,[c]));
});
test('annulation propriétaire/admin isolée et remboursement unique avant installation',()=>{
 const {db,s,item}=fixture();cert(db,s,item);let a=order(db,s,item,'a');assert.throws(()=>vehicle.cancel(db,g,a.id,{actorId:foreign}));assert.throws(()=>vehicle.cancel(db,foreign,a.id,{actorId:admin,admin:true}));vehicle.cancel(db,g,a.id,{actorId:user});vehicle.cancel(db,g,a.id,{actorId:user});assert.equal(a.status,'cancelled');assert.equal(db.bank.accounts[0].bank,120);assert.equal(db.economy.transactions.length,1);
 let b=order(db,s,item,'b');b.status='vehicle_active';vehicle.cancel(db,g,b.id,{actorId:admin,admin:true});assert.equal(b.status,'vehicle_cancel_queued');assert.equal(db.bank.accounts[0].bank,120);assert.equal(vehicle.list(db,g,foreign).length,0);assert.throws(()=>vehicle.cancel(db,g,db.deliveries[0].id,{actorId:user}));
});
test('production cycle persiste après chargement et chaque redémarrage sans recréation, annulation au suivant',async()=>{
 const {db,s,item}=fixture();cert(db,s,item);const d=order(db,s,item);let state='started',xml=initial,plan=null,calls=[];
 const deps={loadDb:async()=>db,saveDb:async()=>{},status:async()=>({status:state,players:0}),power:async(_,__,action)=>{calls.push(action)},planVehicles:async(_,__,ops)=>({updated:ce.vehicleXml(xml,ops),vehiclePlan:true}),applyCE:async(_,__,p)=>{calls.push('apply');xml=p.updated;plan=p;},verifyVehicles:async(_,__,p)=>{assert.equal(p,plan);calls.push('verify')},write:async()=>{throw Error('temporary item writer called')}};
 async function cycle(t){await worker.tick({...deps,now:t});state='stopped';await worker.tick({...deps,now:t+1000});state='started';await worker.tick({...deps,now:t+2000});await worker.tick({...deps,now:t+122000});}
 const first=model.begin(db,s,admin);assert.equal(d.status,'vehicle_install_reserved');assert.throws(()=>vehicle.cancel(db,g,d.id,{actorId:user}),/cours|incertain|Installation/);
 await cycle(0);assert.equal(first.status,'complete');assert.equal(d.status,'vehicle_active');assert.deepEqual(calls,['stop','apply','start','verify']);assert.ok(xml[0].includes(d.vehicleEvent));assert.equal(model.begin(db,s,admin),null);await worker.tick({...deps,now:200000});assert.equal(calls.filter(x=>x==='apply').length,1);
 vehicle.cancel(db,g,d.id,{actorId:user});const second=model.begin(db,s,admin);assert.equal(second.vehicleOps[0].action,'cancel');await cycle(300000);assert.equal(d.status,'vehicle_cancelled');assert.equal(second.status,'complete');assert.equal(model.begin(db,s,admin),null);assert.ok(xml[0].includes('<active>0</active>'));assert.equal(db.bank.accounts[0].bank,20);
});
test('préparation rejetée et écriture incertaine bloquent le respawn sans relivrer',async()=>{
 const {db,s,item}=fixture();cert(db,s,item);const d=order(db,s,item);let b=model.begin(db,s,admin),calls=0;
 const deps={loadDb:async()=>db,saveDb:async()=>{},status:async()=>({status:'started',players:0}),planVehicles:async()=>{throw Error('class missing')},power:async()=>calls++};
 await worker.tick(deps);assert.equal(b.status,'rejected');assert.equal(d.status,'vehicle_queued');assert.equal(calls,0);
 b=model.begin(db,s,admin);b.status='writing';await worker.tick(deps);assert.equal(b.status,'uncertain');assert.equal(d.status,'vehicle_uncertain');assert.throws(()=>vehicle.cancel(db,g,d.id,{actorId:user}));await worker.tick(deps);assert.equal(calls,0);
});
test('test avec joueurs connectés n’arrête pas le serveur',async()=>{
 const {db,s,item}=fixture(),d=vehicle.queueTest(db,s,item,admin,{x:10,z:20});const b=model.begin(db,s,admin);let powers=0;await worker.tick({loadDb:async()=>db,saveDb:async()=>{},status:async()=>({status:'started',players:1}),power:async()=>powers++});assert.equal(powers,0);assert.equal(b.status,'rejected');assert.equal(d.status,'vehicle_queued');
});
