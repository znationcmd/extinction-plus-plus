'use strict';
const crypto=require('node:crypto');
const {isDeepStrictEqual:same}=require('node:util');
const pos=require('./cmd-dayz-positions.cjs');
const cal=require('./cmd-shop-calibration.cjs');
const model=require('../dashboard/lib/restart-shop.cjs');
const TEST_CLASS='BandageDressing';
const treasureItems=[{className:'SeaChest',quantity:1},{className:'DigitalCodeLock',quantity:10}];
const treasureLoot=[{className:'DigitalCodeLock',quantity:10}];
const isTreasure=b=>b.staffTreasureTest===true;
const passItems=()=>require('../dashboard/lib/cmd-dayz-pass-items.cjs').testItems();
const expectedItems=(full,locks=false)=>locks?[{className:'DigitalCodeLock',quantity:10}]:full?passItems():[{className:TEST_CLASS,quantity:1}];
function validServer(db,g,s){
 if(!g||s.guildId!==g||s.game!=='dayz_ps'||s.enabled===false||s.shopEnabled===false||!pos.target(s))throw Error('Serveur CMD DayZ PlayStation requis.');
 const m=model.map(db,s),key=pos.target(s).key,w=cal.WORLDS[key];
 if(!m||m.cmdDzMap!==key||m.worldCoordinates!==true||m.public!==true||m.xMin!==0||m.yMin!==0||m.xMax!==w.size||m.yMax!==w.size)throw Error('Carte CMD calibrée requise.');
 if(!/^\/[A-Za-z0-9_./-]{1,220}$/.test(s.restartMissionPath||'')||s.restartMissionPath.includes('..')||s.restartMissionPath.endsWith('/')||s.restartMissionPath.split('/').at(-1).toLowerCase()!=='dayzoffline.'+key)throw Error('Mission Nitrado non validée.');
 if(!Number.isInteger(s.restartBootSeconds)||s.restartBootSeconds<120||s.restartBootSeconds>3600)throw Error('Délai de chargement invalide.');
 return m;
}
function empty(status){
 return ['stopped','offline'].includes(status?.status)||(['started','running','online'].includes(status?.status)&&status.players!==undefined&&status.players!==null&&status.players!==''&&Number(status.players)===0);
}
function validCoordinates(m,x,z){return Number.isSafeInteger(x)&&Number.isSafeInteger(z)&&x>=m.xMin+1&&x<=m.xMax-1&&z>=m.yMin+1&&z<=m.yMax-1;}
function validBatch(db,s,b){
 if(b.staffCatalogTrial){
   const m=validServer(db,s.guildId,s);
   if(!b.staffGroundTest||b.guildId!==s.guildId||b.serverId!==s.id||b.testMapId!==m.id||b.missionPath!==s.restartMissionPath||b.bootSeconds!==s.restartBootSeconds||!Array.isArray(b.orderIds)||!b.orderIds.length||b.orderIds.length>20||new Set(b.orderIds).size!==b.orderIds.length)return false;
   const rows=b.orderIds.map(id=>(db.deliveries||[]).find(d=>d.id===id&&d.guildId===s.guildId&&d.serverId===s.id)),first=rows[0];
   if(!first||!first.userId||!validCoordinates(m,first.x,first.z)||first.x>=m.xMax-4||first.z>=m.yMax-4||b.ceOrder?.id!==first.id||b.ceOrder.x!==first.x||b.ceOrder.z!==first.z)return false;
   if(rows.some(d=>!d||d.staffShop!==true||d.price!==0||d.staffCatalogTrial!==true||d.staffTestPending!==true||d.userId!==first.userId||d.x!==first.x||d.z!==first.z||(rows.length>1&&(!first.cartId||d.cartId!==first.cartId))||!Array.isArray(d.items)))return false;
   if(!same(b.ceOrder.items,rows.flatMap(d=>d.items)))return false;
   try{require('./ce-shop-ground.js').build(b.ceOrder);return true;}catch{return false;}
 }
 if(b.shopLockTrial){const m=validServer(db,s.guildId,s),d=(db.deliveries||[]).find(d=>d.id===b.orderIds?.[0]&&d.guildId===s.guildId&&d.serverId===s.id);return !!(d&&d.staffTestPending&&b.staffGroundTest&&b.guildId===s.guildId&&b.serverId===s.id&&b.testMapId===m.id&&b.missionPath===s.restartMissionPath&&b.bootSeconds===s.restartBootSeconds&&b.orderIds.length===1&&b.ceOrder?.id===d.id&&b.ceOrder.x===d.x&&b.ceOrder.z===d.z&&validCoordinates(m,d.x,d.z)&&same(b.ceOrder.items,d.items)&&d.items?.length===1&&d.items[0].className==='DigitalCodeLock'&&Number.isSafeInteger(d.items[0].quantity)&&d.items[0].quantity>=1&&d.items[0].quantity<=100);}

 if(isTreasure(b)){const m=validServer(db,s.guildId,s);return b.staffGroundTest===true&&b.guildId===s.guildId&&b.serverId===s.id&&b.testMapId===m.id&&b.missionPath===s.restartMissionPath&&b.bootSeconds===s.restartBootSeconds&&b.orderIds?.length>=1&&b.ceOrder?.id===b.orderIds[0]&&validCoordinates(m,b.ceOrder.x,b.ceOrder.z)&&same(b.ceOrder.items,treasureItems)&&same(b.ceOrder.treasureLoot,treasureLoot)&&require('./treasure-shop-companions.cjs').validate(db,s,b,m);}

 const m=validServer(db,s.guildId,s);
 return !(b.staffPassTest===true&&b.staffLockTest===true)&&b.staffGroundTest===true&&b.guildId===s.guildId&&b.serverId===s.id&&b.testMapId===m.id&&b.missionPath===s.restartMissionPath&&b.bootSeconds===s.restartBootSeconds&&b.orderIds?.length===1&&b.ceOrder?.id===b.orderIds[0]&&validCoordinates(m,b.ceOrder.x,b.ceOrder.z)&&Array.isArray(b.ceOrder.items)&&b.ceOrder.items.length===expectedItems(b.staffPassTest===true,b.staffLockTest===true).length&&expectedItems(b.staffPassTest===true,b.staffLockTest===true).every((item,i)=>b.ceOrder.items[i]?.className===item.className&&b.ceOrder.items[i]?.quantity===item.quantity);
}
async function queue(db,g,s,actor,x,z,{panelStatus,verifyClass,fullPass=false,locks=false,treasure=false}={}){
 if(fullPass&&locks)throw Error('Choisir un seul type de test.');
 const m=validServer(db,g,s);
 const testItems=treasure?treasureItems:expectedItems(fullPass,locks);
 if(!testItems.length)throw Error('Catalogue des récompenses vide.');
 if(!treasure&&s.restartCEValidated===true&&(!fullPass&&!locks||testItems.every(i=>s.restartClasses?.includes(i.className))))throw Error('Le mode au sol ou les objets du pass sont déjà validés.');
 if(!validCoordinates(m,x,z)||(fullPass||locks)&&x+Math.min(9,testItems.reduce((sum,i)=>sum+i.quantity,0)-1)*0.35>=m.xMax)throw Error('Point X/Z hors de la carte ou trop près du bord.');
 if(model.active(db,s)||!treasure&&(db.deliveries||[]).some(d=>d.guildId===g&&d.serverId===s.id&&d.status==='restart_queued'))throw Error('Traite d’abord les autres livraisons ou lots.');
 if(!empty(await (panelStatus||require('../dashboard/lib/panel-api.cjs').status)(db,s)))throw Error('Le serveur doit être vide (0 joueur confirmé) pour lancer le test.');
 const missing=verifyClass?(await Promise.all(testItems.map(async i=>await verifyClass(db,s,i.className)?null:i.className))).filter(Boolean):await missingClasses(db,s,[...testItems,...(treasure?treasureLoot:[])].map(i=>i.className));
 if(missing.length)throw Error('Objets absents ou non vérifiés dans types.xml : '+missing.join(', '));
 const attempt=(db.restartBatches||[]).filter(b=>b.guildId===g&&b.serverId===s.id&&b.staffGroundTest).length;
 const id='cmd-ground-test-'+crypto.createHash('sha256').update(g+':'+s.id+':'+attempt).digest('hex').slice(0,32),orderId=id+'-item',b={id,guildId:g,serverId:s.id,actorId:actor,status:'requested',staffGroundTest:true,staffTreasureTest:treasure,...(treasure?{eventName:'Chasse au coffre marin'}:{}),staffPassTest:fullPass,staffLockTest:locks,testMapId:m.id,orderIds:[orderId],missionPath:s.restartMissionPath,bootSeconds:s.restartBootSeconds,ceOrder:{id:orderId,x,z,items:testItems,...(treasure?{treasureLoot}: {})},createdAt:new Date().toISOString()};
 (db.restartBatches||=[]).push(b);
 // Staff test has no purchase, no currency transaction and no player order.
 (db.deliveries||=[]).push({id:orderId,guildId:g,serverId:s.id,userId:actor,map:m.name,itemName:treasure?'TEST STAFF — coffre marin avec 10 cadenas':locks?'TEST STAFF — 10 cadenas digitaux':fullPass?'TEST STAFF — objets réels des pass':'TEST STAFF — 1 bandage au sol',x,z,y:null,price:0,deliveryMode:'dayz_restart',staffGroundTest:true,staffPassTest:fullPass,staffLockTest:locks,status:'restart_reserved',createdAt:b.createdAt});
 return b;
}
async function missingClasses(db,s,classes){
 const files=require('./game-files');let ftp;try{ftp=await files.connect(db,s);const xml=(await files.download(ftp,s.restartMissionPath+'/db/types.xml',0,8*1024*1024)).toString('utf8');if(!/<types[ >]/.test(xml)||!xml.includes('</types>'))return classes;const found=new Set([...xml.matchAll(/<type\s+name=["']([^"']+)["']/g)].map(m=>m[1]));return classes.filter(c=>!found.has(c));}catch{return classes;}finally{ftp?.close();}
}
function confirm(db,g,s,batchId,actor,{fullPass=false,locks=false}={}){
 const b=(db.restartBatches||[]).find(x=>x.id===batchId&&x.guildId===g&&x.serverId===s.id);
 if(!b||isTreasure(b)||Boolean(b.staffPassTest)!==fullPass||Boolean(b.staffLockTest)!==locks||b.status!=='complete'||b.testConfirmedAt||!validBatch(db,s,b))throw Error('Test de livraison complet, nettoyé et non déjà validé requis.');
 if(model.active(db,s))throw Error('Un lot est en cours.');
 const d=(db.deliveries||[]).find(d=>d.id===b.orderIds[0]&&d.guildId===g&&d.staffGroundTest===true&&d.status==='restart_spawn_unverified');
 if(!d)throw Error('Résultat du test indisponible.');
 const servers=cal.copies(db,g,s.id);if(!servers.length||servers.some(x=>pos.target(x)?.key!==pos.target(s).key||x.restartMapId!==s.restartMapId||x.restartMissionPath!==s.restartMissionPath||x.restartBootSeconds!==s.restartBootSeconds))throw Error('Copies serveur incohérentes, vérification requise.');
 for(const c of servers){
   const tested=[...new Set([...(Array.isArray(c.restartClasses)?c.restartClasses:[]),...expectedItems(fullPass,locks).map(i=>i.className)])];
   Object.assign(c,{restartCEValidated:true,restartValidated:true,restartShopEnabled:true,restartClasses:tested,staffGroundTestId:b.id});
 }
 b.testConfirmedAt=new Date().toISOString();b.testConfirmedBy=actor;
 Object.assign(d,{status:'delivered',reviewedAt:b.testConfirmedAt,reviewedBy:actor,reviewNote:locks?'Les 10 cadenas digitaux physiquement retrouvés après le test au sol.':fullPass?'Tous les objets du pass physiquement retrouvés par le staff après le test au sol.':'Bandage physiquement retrouvé par le staff après le test au sol.'});
 return b;
}
async function queueShopTrial(db,s){const g=s.guildId;if(model.active(db,s))return null;const d=(db.deliveries||[]).find(d=>d.guildId===g&&d.serverId===s.id&&d.status==='staff_test_pending'&&d.staffTestPending&&!d.staffCatalogTrial&&d.items?.length===1&&d.items[0].className==='DigitalCodeLock');if(!d)return null;const m=validServer(db,g,s);if(!empty(await require('../dashboard/lib/panel-api.cjs').status(db,s)))return null;if((await missingClasses(db,s,['DigitalCodeLock'])).length)throw Error('DigitalCodeLock absent ou FTP indisponible');const b={id:crypto.randomUUID(),guildId:g,serverId:s.id,actorId:d.userId,status:'requested',staffGroundTest:true,shopLockTrial:true,testMapId:m.id,orderIds:[d.id],missionPath:s.restartMissionPath,bootSeconds:s.restartBootSeconds,ceOrder:{id:d.id,x:d.x,z:d.z,items:d.items},createdAt:new Date().toISOString()};if(!validBatch(db,s,b))throw Error('Commande test invalide');(db.restartBatches||=[]).push(b);model.updateOrder(db,d.id,g,{status:'restart_reserved',restartBatchId:b.id});return b;}
async function queueStaffCatalogTrial(db,s,{panelStatus,checkClasses}={}){
 if(model.active(db,s))return null;
 const g=s.guildId,rows=(db.deliveries||[]).filter(d=>d.guildId===g&&d.serverId===s.id&&d.status==='staff_test_pending'&&d.staffShop===true&&d.price===0&&d.staffTestPending===true&&d.staffCatalogTrial===true);
 if(!rows.length)return null;
 const m=validServer(db,g,s);
 if(!empty(await (panelStatus||require('../dashboard/lib/panel-api.cjs').status)(db,s)))return null;
 // Check every distinct class once on this exact mission. Missing classes stay pending.
 const missing=new Set(await (checkClasses||missingClasses)(db,s,[...new Set(rows.flatMap(d=>(d.items||[]).map(i=>i.className)))]));
 for(const d of rows){
   const group=rows.filter(r=>r.id===d.id||(d.cartId&&r.cartId===d.cartId&&r.userId===d.userId&&r.x===d.x&&r.z===d.z));
   const selected=[];let total=0;
   for(const r of group){
     if(!Array.isArray(r.items)||!r.items.length||r.items.some(i=>missing.has(i.className)||!/^[A-Za-z0-9_]{1,100}$/.test(i.className)||!Number.isSafeInteger(i.quantity)||i.quantity<1))continue;
     const count=r.items.reduce((sum,i)=>sum+i.quantity,0);if(total+count>100||selected.length>=20)continue;
     selected.push(r);total+=count;
   }
   if(!selected.length)continue;
   const first=selected[0],b={id:crypto.randomUUID(),guildId:g,serverId:s.id,actorId:first.userId,status:'requested',staffGroundTest:true,staffCatalogTrial:true,testMapId:m.id,orderIds:selected.map(r=>r.id),missionPath:s.restartMissionPath,bootSeconds:s.restartBootSeconds,ceOrder:{id:first.id,x:first.x,z:first.z,items:selected.flatMap(r=>r.items)},createdAt:new Date().toISOString()};
   if(!validBatch(db,s,b))continue;
   (db.restartBatches||=[]).push(b);for(const r of selected)model.updateOrder(db,r.id,g,{status:'restart_reserved',restartBatchId:b.id});return b;
 }
 return null;
}
module.exports={queueStaffCatalogTrial,queueShopTrial,TEST_CLASS,validServer,validCoordinates,validBatch,empty,queue,confirm,missingClasses};

