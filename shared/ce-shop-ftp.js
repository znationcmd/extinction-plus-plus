'use strict';
const {Readable}=require('node:stream');
const files=require('./game-files');
const ground=require('./ce-shop-ground');
const crypto=require('node:crypto');
const {gzipSync,gunzipSync}=require('node:zlib');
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
const BASE_PATHS=['db/events.xml','cfgeventspawns.xml'],TYPES='db/types.xml',CARGO='cfgspawnabletypes.xml';
function validPaths(p){return [BASE_PATHS,[...BASE_PATHS,CARGO],[...BASE_PATHS,TYPES],[...BASE_PATHS,CARGO,TYPES]].some(paths=>JSON.stringify(paths)===JSON.stringify(p.paths));}
function protectTypes(xml,classes,minimum=ground.PROTECTION_SECONDS){
 append(xml,'types',[]);
 const required=new Set(classes),seen=new Set();
 if(!required.size||[...required].some(c=>! /^[A-Za-z0-9_]{1,100}$/.test(c)))throw Error('Invalid persistence class list');
 const protectedXml=xml.replace(/<type\s+name=["']([^"']+)["']\s*>[\s\S]*?<\/type\s*>/g,(block,name)=>{
  if(!required.has(name))return block;
  if(seen.has(name))throw Error('Duplicate protected class: '+name);seen.add(name);
  const hits=[...block.matchAll(/<lifetime>\s*(\d+)\s*<\/lifetime>/g)];
  if(hits.length!==1||!Number.isSafeInteger(Number(hits[0][1])))throw Error('Invalid lifetime for protected class: '+name);
  if(Number(hits[0][1])>=minimum)return block;
  return block.replace(/(<lifetime>\s*)\d+(\s*<\/lifetime>)/,(_,a,b)=>a+String(minimum)+b);
 });
 if(seen.size!==required.size)throw Error('Persistence class absent from types.xml: '+[...required].filter(c=>!seen.has(c)).join(', '));
 return protectedXml;
}
const temporaryPattern=()=>/<event\s+name=["'](ItemExtinction[0-9a-f]{24})["']\s*>[\s\S]*?<\/event\s*>/g;
function ensureRetired(events,spawns){
 const seen=new Set(),positions=new Set();
 for(const m of events.matchAll(temporaryPattern())){
  if(seen.has(m[1])||!/<active>\s*0\s*<\/active>/.test(m[0])||/<active>\s*1\s*<\/active>/.test(m[0]))throw Error('Existing active or duplicate shop event requires reconciliation');
  seen.add(m[1]);
 }
 for(const m of spawns.matchAll(temporaryPattern())){if(positions.has(m[1]))throw Error('Duplicate temporary position');positions.add(m[1]);}
 if(seen.size!==positions.size||[...seen].some(n=>!positions.has(n)))throw Error('Inconsistent retired shop events');
 // Refuse malformed temporary definitions rather than silently ignoring them.
 for(const xml of [events,spawns])if([...xml.matchAll(/name=["']ItemExtinction[0-9a-f]{24}["']/g)].length!==seen.size)throw Error('Unrecognized temporary event definition');
}
function retireEvents(xml,names){
 const wanted=new Set(names),done=new Set();
 const out=xml.replace(temporaryPattern(),(block,name)=>{
  if(!wanted.has(name))return block;
  if(done.has(name)||[...block.matchAll(/<active>1<\/active>/g)].length!==1)throw Error('Temporary event cannot be safely retired');
  done.add(name);return block.replace('<active>1</active>','<active>0</active>');
 });
 if(done.size!==wanted.size)throw Error('Temporary event missing during retirement');
 return out;
}
// A complete XML backup for each mission file remains durable in the DB,
// compressed to avoid multiplying the live state size for every purchase.
function packPlan(p){
 const pack=rows=>rows.map(v=>gzipSync(Buffer.from(v,'utf8')).toString('base64'));
 const {originals,updated,...rest}=p;return {...rest,originalsGzip:pack(originals),updatedGzip:pack(updated)};
}
function unpackPlan(p){
 if(Array.isArray(p.originals)&&Array.isArray(p.updated)||!p.originalsGzip&&!p.updatedGzip)return p;
 if(!validPaths(p)||!Array.isArray(p.originalsGzip)||!Array.isArray(p.updatedGzip)||p.originalsGzip.length!==p.paths.length||p.updatedGzip.length!==p.paths.length)throw Error('Invalid compressed CE backup');
 const unpack=rows=>rows.map(v=>gunzipSync(Buffer.from(v,'base64'),{maxOutputLength:8*1024*1024}).toString('utf8'));
 return {...p,originals:unpack(p.originalsGzip),updated:unpack(p.updatedGzip)};
}
function cleanupFiles(p){
 p=unpackPlan(p);
 if(p.persistenceMode!=='retire_96h')return p.originals;
 if(!p.paths.includes(TYPES)||!Array.isArray(p.eventNames)||p.eventNames.length!==p.count||new Set(p.eventNames).size!==p.eventNames.length||p.eventNames.some(n=>!/^ItemExtinction[0-9a-f]{24}$/.test(n)))throw Error('Invalid persistence plan');
 const retired=retireEvents(p.updated[0],p.eventNames);ensureRetired(retired,p.updated[1]);
 return p.paths.map((path,i)=>path==='db/events.xml'?retired:path===CARGO?p.originals[i]:p.updated[i]);
}
async function plan(db,s,order,{connect=files.connect,download=files.download,additionalOrders=[]}={}){
 if(!/^\/[A-Za-z0-9_./-]{1,220}$/.test(s.restartMissionPath||'')||s.restartMissionPath.includes('..'))throw Error('Invalid mission path');
 if(!Array.isArray(additionalOrders)||additionalOrders.length>19||additionalOrders.some(o=>o.treasureLoot)||new Set([order.id,...additionalOrders.map(o=>o.id)]).size!==additionalOrders.length+1)throw Error('Invalid combined CE delivery');
 const generated=ground.build(order);
 for(const o of additionalOrders){const a=ground.build(o);generated.events.push(...a.events);generated.positions.push(...a.positions);generated.count+=a.count;}
 if(generated.count>100)throw Error('Combined CE delivery too large');
 const ftp=await connect(db,s);
 try{
 const paths=[...BASE_PATHS];if(order.treasureLoot){if(order.items.filter(i=>i.className==='SeaChest').length!==1||order.items.find(i=>i.className==='SeaChest').quantity!==1)throw Error('Invalid treasure container');paths.push(CARGO);}paths.push(TYPES);
 const originals=[];
 for(const path of paths)originals.push((await download(ftp,s.restartMissionPath+'/'+path,0,8*1024*1024)).toString('utf8'));
 ensureRetired(originals[0],originals[1]);
 const updated=[append(originals[0],'events',generated.events),append(originals[1],'eventposdef',generated.positions)];
 if(order.treasureLoot)updated.push(treasureCargo(originals[2],order.treasureLoot));
 const classes=[...new Set([...order.items,...(order.treasureLoot||[]),...additionalOrders.flatMap(o=>o.items)].map(i=>i.className))];
 updated.push(protectTypes(originals.at(-1),classes));
 const eventNames=generated.events.map(e=>e.match(/name="(ItemExtinction[0-9a-f]{24})"/)[1]);
 const p={paths,originalHashes:originals.map(hash),updatedHashes:updated.map(hash),count:generated.count,originals,updated,persistenceMode:'retire_96h',protectionSeconds:ground.PROTECTION_SECONDS,eventNames,protectedClasses:classes};
 cleanupFiles(p);return packPlan(p);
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
 ensureRetired(events,spawns);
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
async function apply(db,s,p,{status,backup,connect=files.connect,download=files.download}={}){
 p=unpackPlan(p);
 if(typeof status!=='function'||typeof backup!=='function')throw Error('Verified stopped status and durable backup required');
 if(!['stopped','offline'].includes(await status(db,s)))throw Error('Server must be stopped');
 if(!validPaths(p))throw Error('Invalid plan paths');
 const ftp=await connect(db,s);
 try{
 const targets=p.paths.map(x=>s.restartMissionPath+'/'+x);
 for(let i=0;i<p.paths.length;i++){
 const current=(await download(ftp,targets[i],0,8*1024*1024)).toString('utf8');
 if(hash(current)!==p.originalHashes[i]||hash(p.originals[i])!==p.originalHashes[i]||hash(p.updated[i])!==p.updatedHashes[i])throw Error('Mission changed or invalid plan');
 }
 await backup({serverId:s.id,paths:p.paths,originals:p.originals,hashes:p.originalHashes});
 for(let i=0;i<p.paths.length;i++){
 await ftp.uploadFrom(Readable.from([p.updated[i]]),targets[i]+'.extinction.tmp');
 if(hash((await download(ftp,targets[i]+'.extinction.tmp',0,8*1024*1024)).toString('utf8'))!==p.updatedHashes[i])throw Error('Staging verification failed');
 }
 if(!['stopped','offline'].includes(await status(db,s)))throw Error('Server state changed');
 for(let i=0;i<p.paths.length;i++){
 await ftp.rename(targets[i]+'.extinction.tmp',targets[i]);
 if(hash((await download(ftp,targets[i],0,8*1024*1024)).toString('utf8'))!==p.updatedHashes[i])throw Error('Commit uncertain; restore from backup before starting');
 }
 return {status:'written_unverified',count:p.count};
 }finally{ftp.close();}
}
async function restore(db,s,p,{status,connect=files.connect,download=files.download}={}){
 p=unpackPlan(p);
 if(typeof status!=='function'||!['stopped','offline'].includes(await status(db,s)))throw Error('Server must be stopped before restoring CE files');
 if(!validPaths(p))throw Error('Invalid plan paths');
 const output=cleanupFiles(p),outputHashes=output.map(hash),ftp=await connect(db,s);
 try{
 const targets=p.paths.map(x=>s.restartMissionPath+'/'+x),currentHashes=[];
 for(let i=0;i<p.paths.length;i++){
 const current=hash((await download(ftp,targets[i],0,8*1024*1024)).toString('utf8'));currentHashes.push(current);
 if(hash(p.originals[i])!==p.originalHashes[i]||hash(p.updated[i])!==p.updatedHashes[i]||![p.originalHashes[i],p.updatedHashes[i],outputHashes[i]].includes(current))throw Error('External mission change: manual reconciliation required');
 }
 // If an interrupted batch has never changed any files, do not introduce new
 // entries while reconciling it. Existing objects are never regenerated.
 if(currentHashes.every((v,i)=>v===p.originalHashes[i]))return {status:'unchanged'};
 for(let i=0;i<p.paths.length;i++){
 if(currentHashes[i]===outputHashes[i])continue;
 await ftp.uploadFrom(Readable.from([output[i]]),targets[i]+'.extinction.restore');
 if(hash((await download(ftp,targets[i]+'.extinction.restore',0,8*1024*1024)).toString('utf8'))!==outputHashes[i])throw Error('Restore staging failed');
 }
 if(!['stopped','offline'].includes(await status(db,s)))throw Error('Server state changed');
 for(let i=0;i<p.paths.length;i++){
 if(currentHashes[i]!==outputHashes[i])await ftp.rename(targets[i]+'.extinction.restore',targets[i]);
 if(hash((await download(ftp,targets[i],0,8*1024*1024)).toString('utf8'))!==outputHashes[i])throw Error('Restore verification failed');
 }
 return {status:p.persistenceMode==='retire_96h'?'retired_persistent':'restored',protectionSeconds:p.protectionSeconds||null};
 }finally{ftp.close();}
}
module.exports={treasureCargo,plan,append,apply,restore,vehicleXml,planVehicles,verifyApplied,protectTypes,ensureRetired,retireEvents,cleanupFiles,unpackPlan};

