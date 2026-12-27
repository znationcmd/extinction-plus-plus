const test=require('node:test'),assert=require('node:assert/strict');
const cat=require('../dashboard/lib/cmd-shop.cjs');
const g='guild',s={id:'s',guildId:g,game:'dayz_ps',map:'Sakhal',name:'Sakhal'},n={...s,id:'n',map:'Nasdara',name:'Nasdara'};
function db(){return {guilds:{[g]:{shop:[{id:'legacy',name:'Existant',price:12,enabled:true}],servers:[{...s},{...n}]}},maps:[]};}
test('prix, lots, classes et variations issus du catalogue',()=>{
 assert.equal(cat.source.groups.length,345);assert.equal(cat.rowsFor(g,s).length,803);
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
 const d=db(),first=cat.sync(d,g,[s,n]);assert.equal(first.added,1606);assert.equal(first.ready,0);
 assert.equal(d.guilds[g].shop[0].price,12);assert.equal(d.guilds[g].shop.filter(x=>x.cmdCatalog&&x.enabled).length,0);
 assert.equal(cat.sync(d,g,[s,n]).changed,false);assert.equal(d.guilds[g].shop.length,1607);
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
 const rows=cat.rowsFor(g,s),items=rows.filter(i=>i.cmdPricePending);
 assert.equal(items.length,247);
 assert.equal(new Set(items.map(i=>i.className.toLowerCase())).size,items.length);
 const old=new Set(rows.filter(i=>!i.cmdPricePending).map(i=>i.className.toLowerCase()));
 assert.ok(items.every(i=>!old.has(i.className.toLowerCase())&&i.price>0&&i.category==='Nouveautés 1.30 / Badlands'));
 for(const cls of ['DigitalCodeLock','Motorbike_01_Blue','Motorbike_02_Green','SCARL','KameezShirt_Red','NBCPack_Grey','Waterskin_Natural','MortarMix','Luger','MP18','Achar'])assert.ok(items.some(i=>i.className===cls),cls);
 const d=db(),server=d.guilds[g].servers[0];Object.assign(server,{restartShopEnabled:true,restartValidated:true,restartMissionPath:'/mission',restartMapId:'m',restartBootSeconds:180,restartClasses:['DigitalCodeLock']});d.maps.push({id:'m',guildId:g,serverId:'s',game:'dayz_ps',worldCoordinates:true,xMin:0,xMax:100,yMin:0,yMax:100});
 cat.sync(d,g,[server,n]);const item=d.guilds[g].shop.find(i=>i.map==='Sakhal'&&i.className==='DigitalCodeLock');assert.equal(item.enabled,false);assert.match(cat.effective(d,g,item).reason,/Prix proposé/);
 item.cmdPricePending=false;item.price=24000;cat.sync(d,g,[server,n]);assert.equal(cat.effective(d,g,item).available,true);assert.equal(item.price,24000);assert.equal(cat.sync(d,g,[server,n]).changed,false);
});
