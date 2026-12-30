'use strict';
const crypto=require('node:crypto');
const scope=require('./dayz-scope.cjs');
const MODE='dayz_vehicle_ce';
const ACTIVE=['vehicle_queued','vehicle_install_reserved','vehicle_active','vehicle_cancel_queued','vehicle_cancel_reserved','vehicle_uncertain'];
const classes=()=>new Set(require('./cmd-shop.cjs').source.groups.filter(g=>g.vehicle).flatMap(g=>g.variants.map(v=>v.className)));
function settings(item){
 if(!classes().has(item.className))throw Error('Classe de véhicule officielle requise.');
 if(!Number.isSafeInteger(item.vehicleRestockSeconds)||item.vehicleRestockSeconds<0||item.vehicleRestockSeconds>86400)throw Error('Délai de respawn : 0 à 86400 secondes.');
 if(typeof item.vehicleRespawn!=='boolean')throw Error('Réglage de respawn requis.');
 return item;
}
function eventName(g,s,id){if(!g||!s||!id)throw Error('Référence de commande manquante.');return 'VehicleCMD'+crypto.createHash('sha256').update(JSON.stringify([g,s,id])).digest('hex').slice(0,24);}
function plan(item,{id,x,z,name}={}){
 settings(item);
 if(!item.vehicleRespawn)throw Error('Le mode véhicule permanent exige le respawn CE. Désactive la vente pour désactiver ce mode.');
 if(name==null){if(!/^[a-zA-Z0-9]{12,40}$/.test(id||''))throw Error('Identifiant de test alphanumérique unique requis.');name='VehicleCMD'+id;}
 if(!/^VehicleCMD[a-zA-Z0-9]{12,40}$/.test(name))throw Error('Identifiant CE invalide.');
 if(![x,z].every(v=>Number.isFinite(v)&&v>=0&&v<=100000))throw Error('Coordonnées X/Z finies requises.');
 return {name,events:'<event name="'+name+'">\n  <nominal>1</nominal><min>1</min><max>1</max>\n  <lifetime>300</lifetime><restock>'+item.vehicleRestockSeconds+'</restock>\n  <saferadius>100</saferadius><distanceradius>100</distanceradius><cleanupradius>200</cleanupradius>\n  <flags deletable="0" init_random="0" remove_damaged="1"/>\n  <position>fixed</position><limit>mixed</limit><active>1</active>\n  <children><child lootmax="0" lootmin="0" max="1" min="1" type="'+item.className+'"/></children>\n</event>',spawns:'<event name="'+name+'">\n  <pos x="'+x+'" z="'+z+'" a="0"/>\n</event>',note:'Un événement permanent par commande : aucun nettoyage automatique après démarrage. CE gère le véhicule et remplace celui qu’il a perdu au point fixe, après le délai et selon les conditions de spawn. Test en jeu obligatoire ; pas de garantie contre les wipes, bugs ou interventions externes.'};
}
function identity(s){return crypto.createHash('sha256').update(JSON.stringify([s.id,s.game,scope.mapKey(s.map),s.restartMapId,s.restartMissionPath,String(s.nitradoServiceId||s.nitradoId||''),String(s.ip||''),String(s.port||'')])).digest('hex');}
function verifyServer(db,s,{allowExcluded=false}={}){
 if(!s||!s.guildId||!scope.isDayz(s)||!scope.mapName(s.map)||(!allowExcluded&&(!scope.allowedServer(db,s.guildId,s)||s.enabled===false||s.shopEnabled===false)))throw Error('Serveur DayZ de ce Discord indisponible.');
 const restart=require('./restart-shop.cjs');
 if(!s.restartShopEnabled&&!allowExcluded)throw Error('Valide d’abord la configuration de livraison du serveur.');
 if(!s.restartShopEnabled&&allowExcluded){if(!/^\/[A-Za-z0-9_./-]{1,220}$/.test(s.restartMissionPath||'')||s.restartMissionPath.includes('..')||!Number.isInteger(s.restartBootSeconds)||s.restartBootSeconds<120||s.restartBootSeconds>3600)throw Error('Mission ou chargement serveur invalide.');}
 else restart.validate(s);
 const m=restart.map(db,s);
 if(!m||m.worldCoordinates!==true||scope.mapKey(m.name)!==scope.mapKey(s.map)||![m.xMin,m.xMax,m.yMin,m.yMax].every(Number.isFinite)||m.xMin>=m.xMax||m.yMin>=m.yMax)throw Error('Carte du serveur non calibrée.');
 return m;
}
function certified(db,s,cls){
 const key=identity(s);
 return (db.deliveries||[]).some(d=>d.guildId===s.guildId&&d.serverId===s.id&&d.deliveryMode===MODE&&d.staffVehicleTest===true&&d.status==='vehicle_cancelled'&&d.vehicleTestConfirmedAt&&d.vehicleIdentity===key&&d.className===cls);
}
function readiness(db,s,item){
 try{settings(item);if(!item.vehicleRespawn)throw Error('Respawn permanent désactivé');verifyServer(db,s);if(!certified(db,s,item.className))throw Error('Véhicule : test de persistance et respawn sur ce serveur requis');return {ok:true,reason:'Véhicule permanent · respawn au point de commande'};}catch(e){return {ok:false,reason:e.message};}
}
function prepare(db,s,item,position,id,{test=false}={}){
 const m=verifyServer(db,s);settings(item);if(item.serverId!==s.id||scope.game(item)!==scope.game(s)||scope.mapKey(item.map)!==scope.mapKey(s.map))throw Error('Le véhicule ne correspond pas au serveur choisi.');
 if(!item.vehicleRespawn)throw Error('Respawn permanent désactivé.');
 if(!test&&!certified(db,s,item.className))throw Error('Véhicule non validé sur ce serveur.');
 const {x,z}=position;if(![x,z].every(Number.isFinite)||x<m.xMin||x>m.xMax||z<m.yMin||z>m.yMax)throw Error('Choisis un point X/Z dans la carte du serveur.');
 // Keep the original site, class, host identity and restock immutable for the lifetime of the order.
 return {serverId:s.id,map:s.map,x,z,y:null,deliveryMode:MODE,status:'vehicle_queued',className:item.className,vehicleRestockSeconds:item.vehicleRestockSeconds,vehicleRespawn:true,vehicleIdentity:identity(s),vehicleEvent:eventName(s.guildId,s.id,id)};
}
function row(db,g,id){return (db.deliveries||[]).find(d=>d.guildId===g&&d.id===id&&d.deliveryMode===MODE);}
function list(db,g,actor,admin=false){return (db.deliveries||[]).filter(d=>d.guildId===g&&d.deliveryMode===MODE&&(admin||d.userId===actor)&&(!d.staffVehicleTest||admin));}
function statusLabel(s){return ({vehicle_queued:'En attente du redémarrage',vehicle_install_reserved:'Installation en cours',vehicle_active:'Événement permanent actif (apparition à vérifier)',vehicle_cancel_queued:'Annulation demandée — prochain redémarrage',vehicle_cancel_reserved:'Désactivation en cours',vehicle_cancelled:'Respawn désactivé',vehicle_uncertain:'À vérifier par le staff',cancelled:'Annulé avant livraison'})[s]||s;}
function update(db,d,fields){require('./restart-shop.cjs').updateOrder(db,d.id,d.guildId,fields);}
function cancel(db,g,id,{actorId,admin=false,note='Annulation demandée'}={}){
 const d=row(db,g,id);
 if(!actorId||!d||(!admin&&(d.userId!==actorId||d.staffVehicleTest)))throw Error('Commande véhicule introuvable ou non autorisée.');
 if(d.status==='vehicle_queued'){
  const p=(db.shopPurchases||[]).find(p=>p.guildId===g&&p.id===id);
  if(p&&!p.refundedAt){
   if(p.userId!==d.userId||!Number.isSafeInteger(p.price)||p.price<0)throw Error('Commande incohérente, vérification requise.');
   if(p.price>0)require('./economy.cjs').credit(db,g,p.userId,p.price,'Annulation véhicule avant installation '+id);
   p.refundedAt=new Date().toISOString();
  }
  update(db,d,{status:'cancelled',vehicleCancelledBy:actorId,vehicleCancelNote:note,vehicleCancelledAt:new Date().toISOString()});return d;
 }
 if(d.status==='vehicle_active'){
  update(db,d,{status:'vehicle_cancel_queued',vehicleCancelledBy:actorId,vehicleCancelNote:note,vehicleCancelRequestedAt:new Date().toISOString()});return d;
 }
 if(['vehicle_cancel_queued','vehicle_cancel_reserved','vehicle_cancelled','cancelled'].includes(d.status))return d;
 throw Error('Installation ou état incertain : le staff doit terminer ou vérifier le cycle avant annulation.');
}
function queueTest(db,s,item,actor,position){
 if(list(db,s.guildId,actor,true).some(d=>d.serverId===s.id&&d.staffVehicleTest&&d.className===item.className&&ACTIVE.includes(d.status)))throw Error('Un test de ce véhicule est déjà en cours.');
 const id=crypto.randomUUID(),d={id,guildId:s.guildId,userId:actor,itemId:item.id,itemName:'TEST STAFF — '+item.name,game:s.game,price:0,staffVehicleTest:true,createdAt:new Date().toISOString(),...prepare(db,s,item,position,id,{test:true})};
 (db.deliveries||=[]).push(d);return d;
}
function confirmTest(db,g,id,actor,{persisted,respawned}={}){
 const d=row(db,g,id);
 if(!d?.staffVehicleTest||d.status!=='vehicle_active'||d.vehicleTestConfirmedAt||persisted!==true||respawned!==true)throw Error('Test actif : confirme le véhicule déplacé après redémarrage sans doublon et sa réapparition au point initial après destruction.');
 update(db,d,{vehicleTestConfirmedAt:new Date().toISOString(),vehicleTestConfirmedBy:actor});
 return cancel(db,g,id,{actorId:actor,admin:true,note:'Test physique confirmé ; désactiver le véhicule de test.'});
}
function operation(db,s,d){
 const installing=d.status==='vehicle_queued';
 if(!installing&&d.status!=='vehicle_cancel_queued')throw Error('Opération véhicule non disponible.');
 verifyServer(db,s,{allowExcluded:!installing});
 if(d.vehicleIdentity!==identity(s)||d.vehicleEvent!==eventName(d.guildId,d.serverId,d.id))throw Error('Identité du serveur ou de l’événement différente. Vérification requise.');
 const item={className:d.className,vehicleRestockSeconds:d.vehicleRestockSeconds,vehicleRespawn:true};
 if(installing&&!d.staffVehicleTest&&!certified(db,s,item.className))throw Error('Validation physique du véhicule manquante.');
 const xml=plan(item,{name:d.vehicleEvent,x:d.x,z:d.z});
 return {id:d.id,name:d.vehicleEvent,action:installing?'install':'cancel',className:d.className,events:xml.events,spawns:xml.spawns,staffVehicleTest:d.staffVehicleTest===true,identity:d.vehicleIdentity};
}
module.exports={MODE,ACTIVE,settings,plan,eventName,identity,verifyServer,certified,readiness,prepare,row,list,statusLabel,cancel,queueTest,confirmTest,operation,get vehicleClasses(){return classes();}};
