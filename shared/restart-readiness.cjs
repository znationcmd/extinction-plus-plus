'use strict';
const path=require('node:path').posix;
const model=require('../dashboard/lib/restart-shop.cjs');
const FILE='extinction-shop-orders.json';
const {Readable}=require('node:stream');
const crypto=require('node:crypto');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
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
// Prepare an empty dedicated spawner only for the two exact registered servers.
// Existing gameplay settings and other spawners are retained; no restart and no validation flag is set.
async function provision(db,s,deps={}){
 const key=require('./cmd-dayz-positions.cjs').target(s)?.key;
 if(!key||s.guildId!==String(process.env.GUILD_ID||'')||s.restartShopEnabled||s.restartValidated||s.restartSetupPreparedAt)return {status:'not_requested'};
 const info=report(db,s);if(info.previousBatches||info.queued||info.copies.some(c=>c.enabled||c.validated))return {status:'existing_work'};
 const files=deps.files||require('./game-files');let ftp;const nonce=crypto.randomBytes(8).toString('hex');
 async function download(p){return files.download(ftp,p,0,1024*1024);}
 async function upload(p,bytes){await ftp.uploadFrom(Readable.from([bytes]),p);if(hash(await download(p))!==hash(bytes))throw Error('upload_verify');}
 try{
   ftp=await files.connect(db,s);const mission=await findMission(ftp,s,key);
   if(!mission||!validPath(mission)||path.basename(mission).toLowerCase()!=='dayzoffline.'+key)return {status:'mission_not_verified'};
   const cfgFile=mission+'/cfggameplay.json',dedicated=mission+'/'+FILE;
   const listing=await ftp.list(mission);if(!listing.some(f=>f.isFile&&f.name==='cfggameplay.json'))return {status:'config_missing'};
   const original=await download(cfgFile);
   let cfg;try{cfg=JSON.parse(original.toString('utf8').replace(/^\uFEFF/,''));}catch{return {status:'config_invalid'};}
   if(!cfg.WorldsData||typeof cfg.WorldsData!=='object'||Array.isArray(cfg.WorldsData))return {status:'worlds_data_invalid'};
   const arr=cfg.WorldsData.objectSpawnersArr;
   if(arr!==undefined&&(!Array.isArray(arr)||arr.some(x=>typeof x!=='string')))return {status:'spawner_array_invalid'};
   const exists=listing.some(f=>f.name===FILE);
   if(exists){try{const old=JSON.parse((await download(dedicated)).toString('utf8'));if(!Array.isArray(old.Objects)||old.Objects.length||Object.keys(old).some(k=>k!=='Objects'))return {status:'existing_spawner_requires_review'};}catch{return {status:'existing_spawner_requires_review'};}}
   if(!exists){const empty=Buffer.from('{"Objects":[]}'),temp=dedicated+'.tmp-'+nonce;if((await ftp.list(mission)).some(f=>f.name===FILE))return {status:'concurrent_change'};await upload(temp,empty);if((await ftp.list(mission)).some(f=>f.name===FILE))return {status:'concurrent_change'};await ftp.rename(temp,dedicated);if(hash(await download(dedicated))!==hash(empty))throw Error('spawner_verify');}
   if(!(arr||[]).includes(FILE)){
     // Back up exact original bytes before replacing; do not overwrite a backup.
     const backup=cfgFile+'.rss-backup-'+nonce;await upload(backup,original);
     cfg.WorldsData.objectSpawnersArr=[...(arr||[]),FILE];
     const next=Buffer.from(JSON.stringify(cfg,null,2)+'\n'),temp=cfgFile+'.rss-tmp-'+nonce;await upload(temp,next);
     if(hash(await download(cfgFile))!==hash(original))return {status:'concurrent_change'};
     await ftp.rename(temp,cfgFile);if(hash(await download(cfgFile))!==hash(next))throw Error('config_verify');
   }
   const actual=JSON.parse((await download(cfgFile)).toString('utf8').replace(/^\uFEFF/,''));
   const empty=JSON.parse((await download(dedicated)).toString('utf8'));
   if(!actual.WorldsData?.objectSpawnersArr?.includes(FILE)||!Array.isArray(empty.Objects)||empty.Objects.length)throw Error('final_verify');
   return {status:'prepared',missionPath:mission};
 }catch{return {status:'ftp_preparation_unconfirmed'};}finally{ftp?.close();}
}
module.exports={report,findMission,audit,provision};
