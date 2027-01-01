'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const engine=require('../dashboard/lib/dayz-checkout.cjs'),cat=require('../dashboard/lib/cmd-shop.cjs'),vehicle=require('../dashboard/lib/vehicle-ce.cjs'),restart=require('../dashboard/lib/restart-shop.cjs');
const g='1389518899107856405',h='1389518899107856406',u='1397096854159622285',role='1389518899107856407',other='1389518899107856408';
const requestId='32cd454e-67ab-432b-892f-aabb13243567',newId='12345678-67ab-432b-892f-aabb13243567';
function fixture({game='dayz_xbox',car=false,cmd=false}={}){
 const s={id:'s',guildId:g,game,map:'Sakhal',enabled:true,restartShopEnabled:true,restartValidated:true,restartCEValidated:cmd,restartMissionPath:'/mission',restartMapId:'m',restartBootSeconds:120,restartClasses:['BandageDressing']};
 if(cmd)Object.assign(s,{game:'dayz_ps',nitradoServiceId:'20210143',ip:'95.156.250.108',port:11900});
 const item=cat.rowsFor(g,s).find(x=>x.className===(car?'OffroadHatchback':'BandageDressing'));Object.assign(item,{enabled:true,price:200,cmdPricePending:false});
 const db={guilds:{[g]:{servers:[s],shop:[item],adminShop:{roleIds:[role]}},[h]:{servers:[],shop:[]}},maps:[{id:'m',name:'Sakhal',guildId:g,serverId:s.id,game:s.game,worldCoordinates:true,xMin:0,xMax:10000,yMin:0,yMax:10000}],bank:{accounts:[{guildId:g,userId:u,bank:1000},{guildId:h,userId:u,bank:9999}]},playerLinks:[{guildId:g,serverId:s.id,userId:u,verified:true,uid:'123456789012345'}],deliveries:[],shopPurchases:[]};
 const data={guildId:g,userId:u,roles:[],staff:false,itemId:item.id,quantity:car?1:2,expectedTotal:car?200:400,expectedServer:s.id,expectedMapId:'m',position:{x:100,y:cmd||car?null:50,z:200},requestId,source:'web'};
 return {db,s,item,data};
}
test('web paid order uses exact quantity, total, coordinates and same restart queue',()=>{
 const {db,s,data}=fixture();const o=engine.checkout(db,data);
 assert.equal(o.price,400);assert.equal(o.quantity,2);assert.equal(o.status,'restart_queued');assert.equal(o.x,100);assert.equal(o.z,200);assert.equal(db.bank.accounts[0].bank,600);assert.equal(db.bank.accounts[1].bank,9999);
 assert.equal(db.shopPurchases.length,1);assert.equal(db.deliveries.length,1);assert.deepEqual(db.deliveries[0].items,[{className:'BandageDressing',quantity:2}]);assert.equal(db.economy.transactions[0].amount,-400);assert.equal(db.economy.transactions[0].orderId,o.id);
 assert.deepEqual(restart.begin(db,s,u).orderIds,[o.id]);
});
test('same confirmation or network retry never charges twice; changed request reference refused',()=>{
 const {db,data}=fixture(),o=engine.checkout(db,data),again=engine.checkout(db,data);assert.equal(again.id,o.id);assert.equal(again.alreadyRecorded,true);assert.equal(db.shopPurchases.length,1);assert.equal(db.bank.accounts[0].bank,600);assert.throws(()=>engine.checkout(db,{...data,quantity:1,expectedTotal:200}),/autre commande/);
 const second=engine.checkout(db,{...data,requestId:newId});assert.notEqual(second.id,o.id);assert.equal(db.bank.accounts[0].bank,200);assert.equal(db.economy.transactions.length,2);
});
test('stale prices, pending prices, wrong maps, banned scope and insufficient funds never debit',()=>{
 for(const bad of [
   f=>{f.data.expectedTotal=1;},f=>{f.item.cmdPricePending=true;},f=>{f.data.expectedMapId='wrong';},f=>{f.data.position.x=100000;},f=>{f.data.expectedServer='another';},f=>{f.data.guildId=h;},f=>{f.db.bank.accounts[0].bank=1;},f=>{f.item.enabled=false;},f=>{f.s.restartClasses=['Wrong'];},f=>{f.s.restartValidated=false;},f=>{f.data.quantity=0;}
 ]){
   const f=fixture();bad(f);const before=structuredClone(f.db);assert.throws(()=>engine.checkout(f.db,f.data));assert.deepEqual(f.db,before);
 }
});
test('staff free order requires role in exact Discord, no ledger or bank change',()=>{
 const {db,data}=fixture();assert.throws(()=>engine.checkout(db,{...data,staff:true,expectedTotal:0,roles:[other]}),/rôles/);
 const before=structuredClone(db.bank);const o=engine.checkout(db,{...data,staff:true,expectedTotal:0,roles:[role]});
 assert.equal(o.price,0);assert.equal(db.shopPurchases[0].listPrice,400);assert.equal(db.shopPurchases[0].staffShopRoleId,role);assert.deepEqual(db.bank,before);assert.equal(db.economy,undefined);
});
test('PlayStation certified explicit point supports Discord-only users; last position requires verified link',()=>{
 const f=fixture({cmd:true});const o=engine.checkout(f.db,f.data);assert.equal(o.y,null);assert.equal(f.db.deliveries[0].positionMode,'ce_ground');
 const b=fixture({cmd:true});b.db.playerLinks=[];assert.throws(()=>engine.checkout(b.db,{...b.data,position:{}}),/vérifier/);assert.equal(b.db.bank.accounts[0].bank,1000);assert.equal(b.db.shopPurchases.length,0);const point=engine.checkout(b.db,b.data);assert.equal(point.x,100);assert.equal(point.z,200);assert.equal(b.db.bank.accounts[0].bank,600);
 const c=fixture({cmd:true});c.s.restartCEValidated=false;assert.throws(()=>engine.checkout(c.db,c.data));assert.equal(c.db.shopPurchases.length,0);
});
test('vehicle requires physical test and initial map point, then queues one permanent event',()=>{
 const f=fixture({car:true});assert.throws(()=>engine.checkout(f.db,f.data),/test/);
 const t=vehicle.queueTest(f.db,f.s,f.item,other,{x:10,z:20});Object.assign(t,{status:'vehicle_cancelled',vehicleTestConfirmedAt:new Date().toISOString()});
 assert.throws(()=>engine.checkout(f.db,{...f.data,position:{}}),/point/);
 const o=engine.checkout(f.db,f.data);assert.equal(o.status,'vehicle_queued');assert.equal(o.y,null);assert.equal(f.db.shopPurchases.length,1);
 const d=f.db.deliveries.find(d=>d.id===o.id);assert.match(d.vehicleEvent,/^VehicleCMD/);assert.equal(d.x,100);assert.equal(d.z,200);
});
test('Discord uses the same canonical checkout and preserves an already purchased button order',()=>{
 const f=fixture(),data={...f.data,source:'discord',orderId:'cmd-order-abcdef123456',expectedTotal:undefined,expectedUnitPrice:200};
 const o=engine.checkout(f.db,data);assert.equal(o.price,400);assert.equal(engine.checkout(f.db,data).alreadyRecorded,true);
 assert.equal(f.db.shopPurchases.length,1);assert.equal(f.db.bank.accounts[0].bank,600);
});
function basketFixture(options={}){
 const f=fixture(options),second=cat.rowsFor(g,f.s).find(x=>x.className==='WoodenLog');Object.assign(second,{enabled:true,price:150,cmdPricePending:false});
 f.s.restartClasses.push('WoodenLog');f.db.guilds[g].shop.push(second);
 const {itemId,quantity,expectedTotal,...base}=f.data;
 const cart={...base,lines:[{itemId,quantity,expectedTotal},{itemId:second.id,quantity:2,expectedTotal:300}],expectedTotal:expectedTotal+300};
 return {...f,second,cart};
}
test('multi-item basket charges a single confirmed total and queues both lines for the same point',()=>{
 const f=basketFixture(),r=engine.checkoutCart(f.db,f.cart);
 assert.equal(r.price,700);assert.equal(r.orders.length,2);assert.equal(f.db.bank.accounts[0].bank,300);
 assert.ok(f.db.deliveries.every(d=>d.cartId===r.id&&d.x===100&&d.z===200));
 assert.equal(f.db.economy.transactions.reduce((n,t)=>n+t.amount,0),-700);
 assert.deepEqual(restart.begin(f.db,f.s,u).orderIds,r.orders.map(o=>o.id));
 assert.equal(engine.checkoutCart(f.db,f.cart).alreadyRecorded,true);assert.equal(f.db.bank.accounts[0].bank,300);
});
test('basket rejected as a whole if last line unavailable, balance too small or total forged',()=>{
 for(const bad of [f=>{f.second.cmdPricePending=true;},f=>{f.db.bank.accounts[0].bank=500;},f=>{f.cart.expectedTotal=0;},f=>{f.second.serverId='different';},f=>{f.db.maps[0].name='Chernarus';}]){
  const f=basketFixture();bad(f);const before=structuredClone(f.db);assert.throws(()=>engine.checkoutCart(f.db,f.cart));assert.deepEqual(f.db,before);
 }
});
test('staff basket is fully free and cannot be replayed with modified quantities',()=>{
 const f=basketFixture(),cart={...f.cart,staff:true,roles:[role],lines:f.cart.lines.map(l=>({...l,expectedTotal:0})),expectedTotal:0};const r=engine.checkoutCart(f.db,cart);
 assert.equal(r.price,0);assert.equal(f.db.bank.accounts[0].bank,1000);assert.equal(f.db.economy,undefined);
 assert.ok(f.db.deliveries.every(d=>d.staffShop===true&&d.cartId===r.id));
 assert.throws(()=>engine.checkoutCart(f.db,{...cart,lines:[{...cart.lines[0],quantity:3},cart.lines[1]]}),/autre panier/);
});
test('validated CE ground basket groups multiple object lines in the same CE batch',()=>{
 const f=basketFixture({cmd:true}),r=engine.checkoutCart(f.db,f.cart),b=restart.begin(f.db,f.s,u);
 assert.deepEqual(b.orderIds,r.orders.map(o=>o.id));assert.equal(b.ceOrder.items.length,2);
 assert.equal(require('../shared/ce-shop-ground.js').build(b.ceOrder).count,4);
});

function staffTrialFixture(){
 const f=basketFixture({cmd:true});
 Object.assign(f.s,{restartShopEnabled:false,restartValidated:false,restartCEValidated:false,restartMissionPath:'/mission/dayzoffline.sakhal',restartClasses:[]});
 Object.assign(f.db.maps[0],{cmdDzMap:'sakhal',public:true,xMax:15360,yMax:15360});
 for(const i of [f.item,f.second])Object.assign(i,{enabled:false,cmdCatalogReady:false});
 const cart={...f.cart,staff:true,roles:[role],lines:f.cart.lines.map(l=>({...l,expectedTotal:0})),expectedTotal:0};
 return {...f,cart};
}
test('unvalidated catalogue stays closed to players, but authorized staff can reserve a zero euro test basket',()=>{
 const f=staffTrialFixture();
 for(const i of [f.item,f.second]){assert.equal(cat.effective(f.db,g,i).available,false);assert.equal(cat.staffEffective(f.db,g,i).staffCatalogTrial,true);}
 assert.throws(()=>engine.checkoutCart(f.db,{...f.cart,roles:[]}),/rôles/);
 const earlier=structuredClone(f.db.bank),r=engine.checkoutCart(f.db,f.cart);
 assert.equal(r.price,0);assert.equal(r.orders.length,2);
 assert.ok(r.orders.every(o=>o.status==='staff_test_pending'));
 assert.ok(f.db.deliveries.every(d=>d.staffCatalogTrial&&d.staffShop&&d.price===0));
 assert.deepEqual(f.db.bank,earlier);assert.equal(f.db.economy,undefined);
 assert.equal(f.s.restartValidated,false);assert.equal(f.s.restartClasses.length,0);
 assert.equal(engine.checkoutCart(f.db,f.cart).alreadyRecorded,true);
});
test('staff catalogue trial preserves scope, explicit disable and vehicle validation',()=>{
 const f=staffTrialFixture();
 assert.equal(cat.staffEffective(f.db,g,{...f.item,cmdCatalogReady:true}).available,false);
 assert.equal(cat.staffEffective(f.db,g,{...f.item,hidden:true}).available,false);
 assert.equal(cat.staffEffective(f.db,g,{...f.item,serverId:'other'}).available,false);
 const vehicle=cat.rowsFor(g,f.s).find(i=>i.cmdVehicle);
 assert.equal(cat.staffEffective(f.db,g,vehicle).available,false);
});
test('staff trial group requires empty server, mission classes and exact cart coordinates',async()=>{
 const f=staffTrialFixture(),r=engine.checkoutCart(f.db,f.cart),ground=require('../shared/cmd-shop-ground-test.cjs');
 const review=require('../dashboard/lib/delivery-review.cjs');
 assert.throws(()=>review.review(f.db,g,r.orders[0].id,'delivered','test premature',u),/fin du cycle/);
 assert.equal(await ground.queueStaffCatalogTrial(f.db,f.s,{panelStatus:async()=>({status:'started',players:1}),checkClasses:async()=>[]}),null);
 assert.equal(await ground.queueStaffCatalogTrial(f.db,f.s,{panelStatus:async()=>({status:'started',players:0}),checkClasses:async(d,s,c)=>c}),null);
 const b=await ground.queueStaffCatalogTrial(f.db,f.s,{panelStatus:async()=>({status:'started',players:0}),checkClasses:async()=>[]});
 assert.deepEqual(b.orderIds,r.orders.map(o=>o.id));assert.equal(ground.validBatch(f.db,f.s,b),true);
 assert.equal(require('../shared/ce-shop-ground.js').build(b.ceOrder).count,4);
 assert.equal(ground.validBatch(f.db,f.s,{...b,ceOrder:{...b.ceOrder,x:999}}),false);
 assert.equal(f.s.restartValidated,false);
});
