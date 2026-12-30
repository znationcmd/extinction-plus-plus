'use strict';
const {Readable}=require('node:stream');
const files=require('./game-files');
const ground=require('./ce-shop-ground');
const crypto=require('node:crypto');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function append(xml,root,entries){
 const end='</'+root+'>';
 if(xml.split(end).length!==2||!new RegExp('<'+root+'(?:\\s|>)').test(xml)||/<!DOCTYPE/i.test(xml))throw Error('Unexpected XML root '+root);
 return xml.replace(end,entries.join('\n')+'\n'+end);
}
function treasureCargo(xml,loot){
 if(!Array.isArray(loot)||!loot.length||loot.length>30||loot.some(i=>! /^[A-Za-z0-9_]{1,100}$/.test(i.className)||!Number.isSafeInteger(i.quantity)||i.quantity<1)||loot.reduce((n,i)=>n+i.quantity,0)>30)throw Error('Invalid treasure cargo');
 const cargo=loot.flatMap(i=>Array.from({length:i.quantity},()=>'<cargo chance="1.00"><item name="'+i.className+'" chance="1.00"/></cargo>')).join('\n');
 const entry='<type name="SeaChest">'+cargo+'</type>';
 const re=/<type\s+name=["']SeaChest["']\s*>[\s\S]*?<\/type\s*>/g;
 const matches=[...xml.matchAll(re)];if(matches.length>1)throw Error('Duplicate SeaChest definition');
 append(xml,'spawnabletypes',[]);
 return matches.length?xml.replace(matches[0][0],entry):append(xml,'spawnabletypes',[entry]);
}
function validPaths(p){return JSON.stringify(p.paths)===JSON.stringify(['db/events.xml','cfgeventspawns.xml'])||JSON.stringify(p.paths)===JSON.stringify(['db/events.xml','cfgeventspawns.xml','cfgspawnabletypes.xml']);}
async function plan(db,s,order){
 if(!/^\/[A-Za-z0-9_./-]{1,220}$/.test(s.restartMissionPath||'')||s.restartMissionPath.includes('..'))throw Error('Invalid mission path');
 const generated=ground.build(order),ftp=await files.connect(db,s);
 try{
 const paths=['db/events.xml','cfgeventspawns.xml'];if(order.treasureLoot){if(order.items.filter(i=>i.className==='SeaChest').length!==1||order.items.find(i=>i.className==='SeaChest').quantity!==1)throw Error('Invalid treasure container');paths.push('cfgspawnabletypes.xml');}
 const originals=[]; // FTP operations must be sequential.
 for(const path of paths)originals.push((await files.download(ftp,s.restartMissionPath+'/'+path,0,8*1024*1024)).toString('utf8'));
 if(originals.some(x=>/name=["']ItemExtinction[0-9a-f]{24}["']/.test(x)))throw Error('Existing shop events require reconciliation');
 const updated=[append(originals[0],'events',generated.events),append(originals[1],'eventposdef',generated.positions)];
 if(order.treasureLoot)updated.push(treasureCargo(originals[2],order.treasureLoot));
 return {paths,originalHashes:originals.map(hash),updatedHashes:updated.map(hash),count:generated.count,originals,updated};
 }finally{ftp.close();}
}
// Persistent vehicles must never pass through the temporary item-event cleanup.
function event(xml,name){
 const re=new RegExp('<event\\s+name=["\']'+name+'["\']\\s*>[\\s\\S]*?<\\/event\\s*>','g');
 const matches=[...xml.matchAll(re)];if(matches.length>1)throw Error('Duplicate vehicle event '+name);return matches[0]?.[0]||null;
}
const normalizeXml=x=>String(x).trim().replace(/>\s+</g,'><');
function vehicleXml(originals,ops){
 if(!Array.isArray(ops)||!ops.length||ops.length>20)throw Error('Invalid vehicle operations');
 let [events,spawns]=originals;
 // Reject a concurrent one-shot CE delivery; do not touch other events.
 if(originals.some(x=>/name=["']ItemExtinction[0-9a-f]{24}["']/.test(x)))throw Error('Existing temporary shop events require reconciliation');
 append(events,'events',[]);append(spawns,'eventposdef',[]);
 const seen=new Set();
 for(const op of ops){
  if(!/^VehicleCMD[0-9a-f]{24}$/.test(op.name)||seen.has(op.name))throw Error('Invalid or duplicate vehicle event');seen.add(op.name);
  const a=event(events,op.name),b=event(spawns,op.name);
  if(op.action==='install'){
   if(a||b)throw Error('Vehicle event already exists; reconcile instead of duplicating');
   if(event(op.events,op.name)!==op.events||event(op.spawns,op.name)!==op.spawns)throw Error('Invalid vehicle XML');
   events=append(events,'events',[op.events]);spawns=append(spawns,'eventposdef',[op.spawns]);
  }else if(op.action==='cancel'){
   if(!a||!b||normalizeXml(a)!==normalizeXml(op.events)||normalizeXml(b)!==normalizeXml(op.spawns))throw Error('Vehicle event changed or absent; inspect before cancellation');
   const disabled=a.replace(/<active>1<\/active>/,'<active>0</active>');
   if(disabled===a)throw Error('Vehicle event not active');
   events=events.replace(a,disabled); // Keep the spawn definition and existing CE identity, never recreate the vehicle.
  }else throw Error('Invalid vehicle action');
 }
 return [events,spawns];
}
async function planVehicles(db,s,ops,{connect=files.connect}={}){
 if(!/^\/[A-Za-z0-9_./-]{1,220}$/.test(s.restartMissionPath||'')||s.restartMissionPath.includes('..'))throw Error('Invalid mission path');
 const ftp=await connect(db,s);
 try{
 const paths=['db/events.xml','cfgeventspawns.xml'],originals=[];
 for(const path of paths)originals.push((await files.download(ftp,s.restartMissionPath+'/'+path,0,8*1024*1024)).toString('utf8'));
 if(ops.some(op=>op.action==='install')){
  const types=(await files.download(ftp,s.restartMissionPath+'/db/types.xml',0,8*1024*1024)).toString('utf8');
  if(!/<types[ >]/.test(types)||!types.includes('</types>'))throw Error('Invalid vehicle types.xml');
  const classes=new Set([...types.matchAll(/<type\s+name=["']([^"']+)["']/g)].map(m=>m[1]));
  for(const op of ops)if(op.action==='install'&&!classes.has(op.className))throw Error('Vehicle class absent from mission types.xml: '+op.className);
 }
 const updated=vehicleXml(originals,ops);
 return {paths,originalHashes:originals.map(hash),updatedHashes:updated.map(hash),count:ops.length,originals,updated,vehiclePlan:true};
 }finally{ftp.close();}
}
async function verifyApplied(db,s,p,{connect=files.connect}={}){
 if(!p?.vehiclePlan||JSON.stringify(p.paths)!==JSON.stringify(['db/events.xml','cfgeventspawns.xml']))throw Error('Invalid persistent vehicle plan');
 const ftp=await connect(db,s);try{for(let i=0;i<2;i++){if(hash((await files.download(ftp,s.restartMissionPath+'/'+p.paths[i],0,8*1024*1024)).toString('utf8'))!==p.updatedHashes[i])throw Error('Vehicle files unconfirmed; reconcile with backup without recreating events');}}finally{ftp.close();}
}
async function apply(db,s,p,{status,backup}={}){
 if(typeof status!=='function'||typeof backup!=='function')throw Error('Verified stopped status and durable backup required');
 if(!['stopped','offline'].includes(await status(db,s)))throw Error('Server must be stopped');
 if(!validPaths(p))throw Error('Invalid plan paths');
 const ftp=await files.connect(db,s);
 try{
 const targets=p.paths.map(x=>s.restartMissionPath+'/'+x);
 for(let i=0;i<p.paths.length;i++){
 const current=(await files.download(ftp,targets[i],0,8*1024*1024)).toString('utf8');
 if(hash(current)!==p.originalHashes[i]||hash(p.originals[i])!==p.originalHashes[i]||hash(p.updated[i])!==p.updatedHashes[i])throw Error('Mission changed or invalid plan');
 }
 await backup({serverId:s.id,paths:p.paths,originals:p.originals,hashes:p.originalHashes});
 for(let i=0;i<p.paths.length;i++){
 await ftp.uploadFrom(Readable.from([p.updated[i]]),targets[i]+'.extinction.tmp');
 if(hash((await files.download(ftp,targets[i]+'.extinction.tmp',0,8*1024*1024)).toString('utf8'))!==p.updatedHashes[i])throw Error('Staging verification failed');
 }
 if(!['stopped','offline'].includes(await status(db,s)))throw Error('Server state changed');
 for(let i=0;i<p.paths.length;i++){
 await ftp.rename(targets[i]+'.extinction.tmp',targets[i]);
 if(hash((await files.download(ftp,targets[i],0,8*1024*1024)).toString('utf8'))!==p.updatedHashes[i])throw Error('Commit uncertain; restore from backup before starting');
 }
 return {status:'written_unverified',count:p.count};
 }finally{ftp.close();}
}
async function restore(db,s,p,{status}={}){
 if(typeof status!=='function'||!['stopped','offline'].includes(await status(db,s)))throw Error('Server must be stopped before restoring CE files');
 if(!validPaths(p))throw Error('Invalid plan paths');
 const ftp=await files.connect(db,s);
 try{
 const targets=p.paths.map(x=>s.restartMissionPath+'/'+x);
 for(let i=0;i<p.paths.length;i++){
 const current=hash((await files.download(ftp,targets[i],0,8*1024*1024)).toString('utf8'));
 if(hash(p.originals[i])!==p.originalHashes[i]||![p.originalHashes[i],p.updatedHashes[i]].includes(current))throw Error('External mission change: manual reconciliation required');
 }
 for(let i=0;i<p.paths.length;i++){
 await ftp.uploadFrom(Readable.from([p.originals[i]]),targets[i]+'.extinction.restore');
 if(hash((await files.download(ftp,targets[i]+'.extinction.restore',0,8*1024*1024)).toString('utf8'))!==p.originalHashes[i])throw Error('Restore staging failed');
 }
 if(!['stopped','offline'].includes(await status(db,s)))throw Error('Server state changed');
 for(let i=0;i<p.paths.length;i++){
 await ftp.rename(targets[i]+'.extinction.restore',targets[i]);
 if(hash((await files.download(ftp,targets[i],0,8*1024*1024)).toString('utf8'))!==p.originalHashes[i])throw Error('Restore verification failed');
 }
 return {status:'restored'};
 }finally{ftp.close();}
}
module.exports={treasureCargo,plan,append,apply,restore,vehicleXml,planVehicles,verifyApplied};
