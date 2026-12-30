'use strict';
const {randomInt}=require('node:crypto');
const STEPS=[300,240,180,120,60,30,10,5,4,3,2,1,0];
function countdown(startAt){
 const start=Date.parse(startAt);
 if(!Number.isFinite(start))throw Error('Date de début invalide.');
 return STEPS.map(secondsRemaining=>({at:new Date(start+(300-secondsRemaining)*1000).toISOString(),secondsRemaining,kind:secondsRemaining===0?'restart_due':'announcement'}));
}
function choosePosition(map,margin=100){
 if(!map||map.worldCoordinates!==true||![map.xMin,map.xMax,map.yMin,map.yMax].every(Number.isFinite))throw Error('Carte non calibrée.');
 if(!Number.isFinite(margin)||margin<0||map.xMax-map.xMin<=2*margin||map.yMax-map.yMin<=2*margin)throw Error('Zone de tirage invalide.');
 // These are only candidate coordinates: ground level and safety still require verification.
 const x=randomInt(Math.ceil(map.xMin+margin),Math.floor(map.xMax-margin)+1);
 const z=randomInt(Math.ceil(map.yMin+margin),Math.floor(map.yMax-margin)+1);
 return {x,z,y:null,groundVerified:false,safeZoneVerified:false};
}
function preview(db,event,server){
 if(!server||server.id!==event.serverId||server.map!==event.map||server.game!==event.game)throw Error('Serveur ou carte incorrect.');
 const map=(db.maps||[]).find(m=>m.id===server.restartMapId&&m.guildId===event.guildId&&m.serverId===server.id&&m.game===server.game);
 return {serverId:server.id,map:server.map,position:choosePosition(map),countdown:countdown(new Date().toISOString()),installVerified:false,readyForRestart:false};
}
module.exports={countdown,choosePosition,preview};
