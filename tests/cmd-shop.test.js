const test=require('node:test'),assert=require('node:assert/strict');
const cat=require('../dashboard/lib/cmd-shop.cjs');
const g='guild',s={id:'s',guildId:g,game:'dayz_ps',map:'Sakhal',name:'Sakhal'},n={...s,id:'n',map:'Nasdara',name:'Nasdara'};
function db(){return {guilds:{[g]:{shop:[{id:'legacy',name:'Existant',price:12,enabled:true}],servers:[{...s},{...n}]}},maps:[]};}
test('prix, lots, classes et variations issus du catalogue',()=>{
 assert.equal(cat.source.groups.length,354);assert.equal(cat.rowsFor(g,s).length,825);
 const rows=cat.rowsFor(g,s),find=name=>rows.find(x=>x.groupName===name);
 assert.equal(find('Rondin de bois').price,10000);assert.equal(find('Planches (x10)').quantity,10);
 assert.equal(find('Tôles (x10)').quantity,10);assert.equal(find('Tétracycline').price,200);
 assert.equal(find('DMR').price,90000);assert.equal(find('Chalumeau + bouteille de gaz').price,15000);
 assert.deepEqual(JSON.parse(find('Chalumeau + bouteille de gaz').kitItems),[{className:'Blowtorch',quantity:1},{className:'MediumGasCanister',quantity:1}]);
 assert.equal(find('Bandage').imageUrl,'https://dayz.zipang.games/thumbs/items/BandageDressing.webp');
 assert.equal(find('Gants de combat (noir)').className,'');
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
});
test('import par carte sans doublon et sans écraser un article existant',()=>{
 const d=db(),first=cat.sync(d,g,[s,n]);assert.equal(first.added,1650);assert.equal(first.ready,0);
 assert.equal(d.guilds[g].shop[0].price,12);assert.equal(d.guilds[g].shop.filter(x=>x.cmdCatalog&&x.enabled).length,0);
 assert.equal(cat.sync(d,g,[s,n]).changed,false);assert.equal(d.guilds[g].shop.length,1651);
 const a=d.guilds[g].shop.find(x=>x.cmdCatalog&&x.map==='Sakhal'),b=d.guilds[g].shop.find(x=>x.cmdSku===a.cmdSku&&x.map==='Nasdara');
 assert.notEqual(a.id,b.id);assert.equal(a.price,b.price);
});
test('activation limitée au serveur calibré et aux classes testées',()=>{
 const d=db(),server=d.guilds[g].servers[0];Object.assign(server,{restartShopEnabled:true,restartValidated:true,restartMissionPath:'/mission',restartMapId:'m',restartBootSeconds:180,restartClasses:['WoodenLog']});
 d.maps.push({id:'m',guildId:g,serverId:'s',game:'dayz_ps',worldCoordinates:true,xMin:0,xMax:100,yMin:0,yMax:100});
 cat.sync(d,g,[server,n]);const rows=d.guilds[g].shop.filter(x=>x.cmdCatalog),live=rows.filter(x=>x.enabled);
 assert.equal(live.length,1);assert.equal(live[0].className,'WoodenLog');assert.equal(cat.effective(d,g,live[0]).available,true);
 assert.equal(cat.effective(d,g,rows.find(x=>x.map==='Nasdara'&&x.className==='WoodenLog')).available,false);
 live[0].enabled=false;assert.equal(cat.sync(d,g,[server,n]).changed,false);assert.equal(cat.effective(d,g,live[0]).available,false);
});
test('nouveautés 1.30 : classes exactes, prix proposés et blocage avant validation',()=>{
 const rows=cat.rowsFor(g,s),items=rows.filter(i=>i.cmdPricePending&&!i.cmdVehicle);
 assert.equal(items.length,239);
 assert.equal(new Set(items.map(i=>i.className.toLowerCase())).size,items.length);
 const old=new Set(rows.filter(i=>!i.cmdPricePending).map(i=>i.className.toLowerCase()));
 assert.ok(items.every(i=>!old.has(i.className.toLowerCase())&&i.price>0&&i.category==='Nouveautés 1.30 / Badlands'));
 for(const cls of ['DigitalCodeLock','SCARL','KameezShirt_Red','NBCPack_Grey','Waterskin_Natural','MortarMix','Luger','MP18','Achar'])assert.ok(items.some(i=>i.className===cls),cls);
 const d=db(),server=d.guilds[g].servers[0];Object.assign(server,{restartShopEnabled:true,restartValidated:true,restartMissionPath:'/mission',restartMapId:'m',restartBootSeconds:180,restartClasses:['DigitalCodeLock']});d.maps.push({id:'m',guildId:g,serverId:'s',game:'dayz_ps',worldCoordinates:true,xMin:0,xMax:100,yMin:0,yMax:100});
 cat.sync(d,g,[server,n]);const item=d.guilds[g].shop.find(i=>i.map==='Sakhal'&&i.className==='DigitalCodeLock');assert.equal(item.enabled,false);assert.match(cat.effective(d,g,item).reason,/Prix proposé/);
 item.cmdPricePending=false;item.price=24000;cat.sync(d,g,[server,n]);assert.equal(cat.effective(d,g,item).available,true);assert.equal(item.price,24000);assert.equal(cat.sync(d,g,[server,n]).changed,false);
});

test('quantités : prix total et lots exacts, limite 100 objets, pas de véhicule multiple',()=>{
 const rows=cat.rowsFor(g,s),planks=rows.find(r=>r.groupName==='Planches (x10)'),kit=rows.find(r=>r.groupName==='Chalumeau + bouteille de gaz');
 assert.equal(cat.maxQuantity(planks),10);const q=cat.withQuantity(planks,3);assert.equal(q.quantity,30);assert.equal(q.price,15000);assert.equal(planks.quantity,10);
 assert.throws(()=>cat.withQuantity(planks,11));assert.throws(()=>cat.withQuantity(planks,0));assert.throws(()=>cat.withQuantity(planks,1.5));
 const k=cat.withQuantity(kit,2);assert.equal(k.price,30000);assert.deepEqual(JSON.parse(k.kitItems),[{className:'Blowtorch',quantity:2},{className:'MediumGasCanister',quantity:2}]);assert.throws(()=>cat.withQuantity(rows.find(r=>r.cmdVehicle),2));
});
test('28 variantes véhicules, migration sans modifier les prix et aucune vente CE prématurée',()=>{
 const d=db(),rows=cat.rowsFor(g,s),v=rows.filter(r=>r.cmdVehicle);assert.equal(v.length,28);assert.equal(new Set(v.map(i=>i.className)).size,28);
 for(const cls of ['Motorbike_01_Blue','Motorbike_02_Green','Truck_01_Covered','Boat_01_Camo','OffroadHatchback','CivilianSedan','Hatchback_02','Sedan_02','Offroad_02_Beige'])assert.ok(v.some(r=>r.className===cls),cls);
 const a=v.find(r=>r.className==='Motorbike_01_Blue');const saved={...a,price:12345,enabled:true,category:'Nouveautés 1.30 / Badlands',deliveryMode:'dayz_restart'};delete saved.cmdVehicle;d.guilds[g].shop.push(saved);cat.sync(d,g,[s,n]);assert.equal(saved.category,'Véhicules');assert.equal(saved.price,12345);assert.equal(saved.enabled,false);assert.equal(cat.effective(d,g,saved).available,false);
 const ce=require('../dashboard/lib/vehicle-ce.cjs'),plan=ce.plan(saved,{id:'abcdef123456',x:200,z:300});assert.match(plan.events,/<flags deletable="0" init_random="0" remove_damaged="1"\/>/);assert.match(plan.events,/<nominal>1<\/nominal><min>1<\/min><max>1<\/max>/);assert.match(plan.events,/Motorbike_01_Blue/);assert.match(plan.spawns,/x="200" z="300"/);assert.throws(()=>ce.plan({...saved,className:'bad'},{id:'abcdef123456',x:200,z:300}));assert.throws(()=>ce.plan({...saved,vehicleRespawn:false},{id:'abcdef123456',x:200,z:300}));
});
