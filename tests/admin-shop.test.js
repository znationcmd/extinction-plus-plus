const test=require('node:test');
const assert=require('node:assert/strict');
const staff=require('../dashboard/lib/admin-shop.cjs');
const g='1389518899107856405',h='1389518899107856406',role='1389518899107856407',actor='1389518899107856408',other='1389518899107856409';
const sample=()=>({guilds:{[g]:{shop:[{id:'item',cmdCatalog:true,price:200,unitPrice:200},{id:'private',price:100}]},[h]:{shop:[]}}});
test('closed by default, configurable actual guild roles only',()=>{
 const db=sample();assert.equal(staff.accessRole(db,g,[role]),null);
 for(const r of [{id:g,guild:{id:g}},{id:role,guild:{id:h}},{id:role,guild:{id:g},managed:true}])assert.throws(()=>staff.setRole(db,g,r,true,actor));
 staff.setRole(db,g,{id:role,guild:{id:g}},true,actor);
 assert.equal(staff.accessRole(db,g,[role]),role);
 assert.equal(staff.accessRole(db,h,[role]),null);
 assert.equal(staff.accessRole(db,g,[other]),null);
 staff.setRole(db,g,{id:role,guild:{id:g}},false,actor);
 assert.equal(staff.accessRole(db,g,[role]),null);
});
test('zero priced catalogue is isolated from player catalogue and other Discords',()=>{
 const db=sample(),view=staff.staffView(db,g);
 assert.equal(view.guilds[g].shop.length,1);assert.equal(view.guilds[g].shop[0].price,0);
 assert.equal(db.guilds[g].shop[0].price,200);assert.equal(db.guilds[g].shop.length,2);
 assert.deepEqual(view.guilds[h],db.guilds[h]);
});
test('free purchase records original total, verified role and actor; never a negative price',()=>{
 const db=sample(),item=db.guilds[g].shop[0],order=staff.freeOrder({...item,price:600,orderQuantity:3},role,actor);
 assert.equal(order.item.price,0);assert.equal(order.item.unitPrice,0);assert.equal(order.item.orderQuantity,3);
 assert.deepEqual(order.audit,{staffShop:true,staffShopRoleId:role,staffShopActorId:actor,listPrice:600});
 assert.equal(item.price,200);assert.throws(()=>staff.freeOrder({...item,price:-1},role,actor));
 assert.throws(()=>staff.freeOrder(db.guilds[g].shop[1],role,actor));
});
test('Discord member role IDs supported without conflating role names',()=>{
 assert.deepEqual(staff.memberRoles({roles:[role]}),[role]);
 assert.deepEqual(staff.memberRoles({roles:{cache:new Map([[role,{}]])}}),[role]);
 assert.deepEqual(staff.memberRoles(null),[]);
});
test('free manual order cancellation does not create bank or refund transactions',()=>{
 const db={deliveries:[{id:'one',guildId:g,userId:actor,price:0,staffShop:true,status:'awaiting_staff'}],shopPurchases:[{id:'one',guildId:g,userId:actor,price:0,staffShop:true}]};
 require('../dashboard/lib/delivery-review.cjs').review(db,g,'one','cancelled','Annulation staff',actor);
 assert.equal(db.deliveries[0].status,'cancelled');assert.equal(db.shopPurchases[0].status,'cancelled');
 assert.equal(db.bank,undefined);assert.equal(db.economy,undefined);
});
test('free vehicle cancellation before installation does not create bank or refund transactions',()=>{
 const db={deliveries:[{id:'two',guildId:g,userId:actor,price:0,staffShop:true,status:'vehicle_queued',deliveryMode:'dayz_vehicle_ce'}],shopPurchases:[{id:'two',guildId:g,userId:actor,price:0,staffShop:true}]};
 require('../dashboard/lib/vehicle-ce.cjs').cancel(db,g,'two',{actorId:actor});
 assert.equal(db.deliveries[0].status,'cancelled');assert.equal(db.shopPurchases[0].status,'cancelled');
 assert.equal(db.bank,undefined);assert.equal(db.economy,undefined);
});
