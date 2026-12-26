'use strict';
const path=require('node:path').posix;
const model=require('../dashboard/lib/restart-shop.cjs');
const FILE='extinction-shop-orders.json';
function report(db,s){
 const g=s.guildId,ids=new Set([s.id]);
 const copies=[...(db.guilds?.[g]?.servers||[]).filter(x=>x.id===s.id),...(db.connectedServers||[]).filter(x=>x.guildId===g&&x.id===s.id)];
 const flags=x=>({enabled:x.restartShopEnabled===true,validated:x.restartValidated===true,hasPath:typeof x.restartMissionPath==='string'&&!!x.restartMissionPath,hasMap:!!x.restartMapId,bootDelay:Number.isInteger(x.restartBootSeconds)&&x.restartBootSeconds>=120&&x.restartBootSeconds<=3600,classes:Array.isArray(x.restartClasses)?x.restartClasses.length:0});
 let configuration=false;try{model.validate(s);configuration=s.restartShopEnabled===true;}catch{}
 const m=model.map(db,s),calibrated=!!(m&&m.worldCoordinates===true&&[m.xMin,m.xMax,m.yMin,m.yMax].every(Number.isFinite)&&m.xMin<m.xMax&&m.yMin<m.yMax);
 const items=[...(db.shop||[]),...(db.guilds?.[g]?.shop||[])];
 const orders=(db.deliveries||[]).filter(d=>d.guildId===g&&ids.has(d.serverId)&&d.deliveryMode==='dayz_restart');
 return {effective:flags(s),copies:copies.map(flags),configuration,calibrated,availableMaps:(db.maps||[]).filter(x=>x.guildId===g&&x.serverId===s.id).length,activeShopItems:new Set(items.filter(i=>(!i.guildId||i.guildId===g)&&ids.has(i.serverId)&&i.deliveryMode==='dayz_restart'&&i.enabled!==false).map(i=>i.id)).size,queued:orders.filter(d=>d.status==='restart_queued').length,previousBatches:(db.restartBatches||[]).filter(b=>b.guildId===g&&ids.has(b.serverId)).length,scheduledRestarts:(db.scheduledTasks||[]).filter(t=>t.guildId===g&&ids.has(t.serverId)&&t.action==='restart'&&t.enabled!==false&&!['uncertain','failed'].includes(t.status)).length};
}
function validPath(p){return typeof p==='string'&&/^\/[A-Za-z0-9_./-]{1,220}$/.test(p)&&!p.includes('..')&&!p.endsWith('/');}
async function findMission(ftp,s,key){
 if(validPath(s.restartMissionPath))return s.restartMissionPath;
 const seen=new Set(),pending=[['/',0]],matches=[];
 while(pending.length&&seen.size<24){const [dir,depth]=pending.shift();if(seen.has(dir))continue;seen.add(dir);let list;try{list=await ftp.list(dir)}catch{continue;}
 if(dir.toLowerCase().includes(key)&&list.some(f=>f.isFile&&f.name==='cfggameplay.json'))matches.push(dir);
 if(depth>=5)continue;
 for(const f of list){if(!f.isDirectory||! /^[A-Za-z0-9_.-]+$/.test(f.name)||f.name==='.'||f.name==='..')continue;if(depth===0||/dayz|mission|games|noftp|server|^\d+$/.test(f.name.toLowerCase()))pending.push([path.join(dir,f.name),depth+1]);}
 }
 return matches.length===1?matches[0]:null;
}
async function audit(db,s,deps={}){
 const out=report(db,s),files=deps.files||require('./game-files');
 const key=require('./cmd-dayz-positions.cjs').target(s)?.key;
 let ftp;try{ftp=await files.connect(db,s);out.ftp=true;
 const mission=await findMission(ftp,s,key);out.missionLocated=!!mission;if(!mission)return out;
 try{const cfg=JSON.parse((await files.download(ftp,mission+'/cfggameplay.json',0,1024*1024)).toString('utf8').replace(/^\uFEFF/,''));out.spawnerReferenced=Array.isArray(cfg.WorldsData?.objectSpawnersArr)&&cfg.WorldsData.objectSpawnersArr.includes(FILE);}catch{out.spawnerReferenced=false;}
 try{const json=JSON.parse((await files.download(ftp,mission+'/'+FILE,0,1024*1024)).toString('utf8').replace(/^\uFEFF/,''));out.dedicatedFile=Array.isArray(json.Objects)&&Object.keys(json).every(k=>k==='Objects');out.dedicatedFileEmpty=out.dedicatedFile&&json.Objects.length===0;}catch{out.dedicatedFile=false;}
 }catch{out.ftp=false;}finally{ftp?.close();}
 return out;
}
module.exports={report,findMission,audit};
