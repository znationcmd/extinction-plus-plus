'use strict';
const catalog=require('./cmd-shop.cjs');
const vehicleClasses=new Set(catalog.source.groups.filter(g=>g.vehicle).flatMap(g=>g.variants.map(v=>v.className)));
function settings(item){
 if(!vehicleClasses.has(item.className))throw Error('Classe de véhicule officielle requise.');
 if(!Number.isSafeInteger(item.vehicleLifetimeHours)||item.vehicleLifetimeHours<1||item.vehicleLifetimeHours>8760)throw Error('Durée CE : 1 à 8760 heures.');
 if(!Number.isSafeInteger(item.vehicleRestockSeconds)||item.vehicleRestockSeconds<0||item.vehicleRestockSeconds>86400)throw Error('Délai de respawn : 0 à 86400 secondes.');
 if(typeof item.vehicleRespawn!=='boolean')throw Error('Réglage de respawn requis.');
 return item;
}
function plan(item,{id,x,z}={}){
 settings(item);
 if(!item.vehicleRespawn)throw Error('Le mode CE fixe recrée les véhicules ; désactive ce mode pour une future livraison unique. Aucun événement généré.');
 if(!/^[a-zA-Z0-9]{12,40}$/.test(id||''))throw Error('Identifiant de test alphanumérique unique requis.');
 if(![x,z].every(v=>Number.isFinite(v)&&v>=0&&v<=30000))throw Error('Coordonnées X/Z finies requises.');
 const name='VehicleCMD'+id;
 return {name,events:'<event name="'+name+'">\n  <nominal>1</nominal><min>1</min><max>1</max>\n  <lifetime>'+item.vehicleLifetimeHours*3600+'</lifetime><restock>'+item.vehicleRestockSeconds+'</restock>\n  <saferadius>100</saferadius><distanceradius>100</distanceradius><cleanupradius>200</cleanupradius>\n  <flags deletable="0" init_random="0" remove_damaged="1"/>\n  <position>fixed</position><limit>mixed</limit><active>1</active>\n  <children><child lootmax="0" lootmin="0" max="1" min="1" type="'+item.className+'"/></children>\n</event>',spawns:'<event name="'+name+'">\n  <pos x="'+x+'" z="'+z+'" a="-1"/>\n</event>',note:'Fragments à tester, pas installés. CE maintient un événement au point fixe ; le délai réel dépend de son nettoyage et des joueurs proches. Pas de propriété ni de suppression à une date garantie.'};
}
module.exports={settings,plan,vehicleClasses};
