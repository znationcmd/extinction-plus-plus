'use strict';
const crypto=require('node:crypto');
const pos=require('./cmd-dayz-positions.cjs');
const cal=require('./cmd-shop-calibration.cjs');
const model=require('../dashboard/lib/restart-shop.cjs');
const TEST_CLASS='BandageDressing';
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
 const m=validServer(db,s.guildId,s);
 return b.staffGroundTest===true&&b.guildId===s.guildId&&b.serverId===s.id&&b.testMapId===m.id&&b.missionPath===s.restartMissionPath&&b.bootSeconds===s.restartBootSeconds&&b.orderIds?.length===1&&b.ceOrder?.id===b.orderIds[0]&&validCoordinates(m,b.ceOrder.x,b.ceOrder.z)&&b.ceOrder.items?.length===1&&b.ceOrder.items[0].className===TEST_CLASS&&b.ceOrder.items[0].quantity===1;
}
async function queue(db,g,s,actor,x,z,{panelStatus,verifyClass}={}){
 const m=validServer(db,g,s);
 if(s.restartCEValidated===true)throw Error('Le mode au sol est déjà validé.');
 if(!validCoordinates(m,x,z))throw Error('Point X/Z hors de la carte.');
 if(model.active(db,s)||(db.deliveries||[]).some(d=>d.guildId===g&&d.serverId===s.id&&d.status==='restart_queued'))throw Error('Traite d’abord les autres livraisons ou lots.');
 if(!empty(await (panelStatus||require('../dashboard/lib/panel-api.cjs').status)(db,s)))throw Error('Le serveur doit être vide (0 joueur confirmé) pour lancer le test.');
 if(verifyClass?!await verifyClass(db,s,TEST_CLASS):!await classExists(db,s,TEST_CLASS))throw Error('Le bandage de test n’est pas confirmé dans types.xml.');
 const attempt=(db.restartBatches||[]).filter(b=>b.guildId===g&&b.serverId===s.id&&b.staffGroundTest).length;
 const id='cmd-ground-test-'+crypto.createHash('sha256').update(g+':'+s.id+':'+attempt).digest('hex').slice(0,32),orderId=id+'-item',b={id,guildId:g,serverId:s.id,actorId:actor,status:'requested',staffGroundTest:true,testMapId:m.id,orderIds:[orderId],missionPath:s.restartMissionPath,bootSeconds:s.restartBootSeconds,ceOrder:{id:orderId,x,z,items:[{className:TEST_CLASS,quantity:1}]},createdAt:new Date().toISOString()};
 (db.restartBatches||=[]).push(b);
 // Staff test has no purchase, no currency transaction and no player order.
 (db.deliveries||=[]).push({id:orderId,guildId:g,serverId:s.id,userId:actor,map:m.name,itemName:'TEST STAFF — 1 bandage au sol',x,z,y:null,price:0,deliveryMode:'dayz_restart',staffGroundTest:true,status:'restart_reserved',createdAt:b.createdAt});
 return b;
}
async function classExists(db,s,name){
 const files=require('./game-files');let ftp;try{ftp=await files.connect(db,s);const xml=(await files.download(ftp,s.restartMissionPath+'/db/types.xml',0,4*1024*1024)).toString('utf8');return /<types[ >]/.test(xml)&&xml.includes('</types>')&&[...xml.matchAll(/<type\s+name=["']([^"']+)["']/g)].some(m=>m[1]===name);}catch{return false;}finally{ftp?.close();}
}
function confirm(db,g,s,batchId,actor){
 const b=(db.restartBatches||[]).find(x=>x.id===batchId&&x.guildId===g&&x.serverId===s.id);
 if(!b||b.status!=='complete'||b.testConfirmedAt||!validBatch(db,s,b))throw Error('Test de livraison complet, nettoyé et non déjà validé requis.');
 if(model.active(db,s))throw Error('Un lot est en cours.');
 const d=(db.deliveries||[]).find(d=>d.id===b.orderIds[0]&&d.guildId===g&&d.staffGroundTest===true&&d.status==='restart_spawn_unverified');
 if(!d)throw Error('Résultat du test indisponible.');
 const servers=cal.copies(db,g,s.id);if(!servers.length||servers.some(x=>pos.target(x)?.key!==pos.target(s).key||x.restartMapId!==s.restartMapId||x.restartMissionPath!==s.restartMissionPath||x.restartBootSeconds!==s.restartBootSeconds))throw Error('Copies serveur incohérentes, vérification requise.');
 for(const c of servers){
   const tested=[...new Set([...(Array.isArray(c.restartClasses)?c.restartClasses:[]),TEST_CLASS])];
   Object.assign(c,{restartCEValidated:true,restartValidated:true,restartShopEnabled:true,restartClasses:tested,staffGroundTestId:b.id});
 }
 b.testConfirmedAt=new Date().toISOString();b.testConfirmedBy=actor;
 Object.assign(d,{status:'delivered',reviewedAt:b.testConfirmedAt,reviewedBy:actor,reviewNote:'Bandage physiquement retrouvé par le staff après le test au sol.'});
 return b;
}
module.exports={TEST_CLASS,validServer,validCoordinates,validBatch,empty,queue,confirm};
