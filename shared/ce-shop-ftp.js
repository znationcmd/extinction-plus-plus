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
async function plan(db,s,order){
 if(!/^\/[A-Za-z0-9_./-]{1,220}$/.test(s.restartMissionPath||'')||s.restartMissionPath.includes('..'))throw Error('Invalid mission path');
 const generated=ground.build(order),ftp=await files.connect(db,s);
 try{
 const paths=['db/events.xml','cfgeventspawns.xml'];
 const originals=[]; // FTP operations must be sequential.
 for(const path of paths)originals.push((await files.download(ftp,s.restartMissionPath+'/'+path,0,8*1024*1024)).toString('utf8'));
 if(originals.some(x=>/name=["']ItemExtinction[0-9a-f]{24}["']/.test(x)))throw Error('Existing shop events require reconciliation');
 const updated=[append(originals[0],'events',generated.events),append(originals[1],'eventposdef',generated.positions)];
 return {paths,originalHashes:originals.map(hash),updatedHashes:updated.map(hash),count:generated.count,originals,updated};
 }finally{ftp.close();}
}
async function apply(db,s,p,{status,backup}={}){
 if(typeof status!=='function'||typeof backup!=='function')throw Error('Verified stopped status and durable backup required');
 if(!['stopped','offline'].includes(await status(db,s)))throw Error('Server must be stopped');
 if(JSON.stringify(p.paths)!==JSON.stringify(['db/events.xml','cfgeventspawns.xml']))throw Error('Invalid plan paths');
 const ftp=await files.connect(db,s);
 try{
 const targets=p.paths.map(x=>s.restartMissionPath+'/'+x);
 for(let i=0;i<2;i++){
 const current=(await files.download(ftp,targets[i],0,8*1024*1024)).toString('utf8');
 if(hash(current)!==p.originalHashes[i]||hash(p.originals[i])!==p.originalHashes[i]||hash(p.updated[i])!==p.updatedHashes[i])throw Error('Mission changed or invalid plan');
 }
 await backup({serverId:s.id,paths:p.paths,originals:p.originals,hashes:p.originalHashes});
 for(let i=0;i<2;i++){
 await ftp.uploadFrom(Readable.from([p.updated[i]]),targets[i]+'.extinction.tmp');
 if(hash((await files.download(ftp,targets[i]+'.extinction.tmp',0,8*1024*1024)).toString('utf8'))!==p.updatedHashes[i])throw Error('Staging verification failed');
 }
 if(!['stopped','offline'].includes(await status(db,s)))throw Error('Server state changed');
 for(let i=0;i<2;i++){
 await ftp.rename(targets[i]+'.extinction.tmp',targets[i]);
 if(hash((await files.download(ftp,targets[i],0,8*1024*1024)).toString('utf8'))!==p.updatedHashes[i])throw Error('Commit uncertain; restore from backup before starting');
 }
 return {status:'written_unverified',count:p.count};
 }finally{ftp.close();}
}
async function restore(db,s,p,{status}={}){
 if(typeof status!=='function'||!['stopped','offline'].includes(await status(db,s)))throw Error('Server must be stopped before restoring CE files');
 if(JSON.stringify(p.paths)!==JSON.stringify(['db/events.xml','cfgeventspawns.xml']))throw Error('Invalid plan paths');
 const ftp=await files.connect(db,s);
 try{
 const targets=p.paths.map(x=>s.restartMissionPath+'/'+x);
 for(let i=0;i<2;i++){
 const current=hash((await files.download(ftp,targets[i],0,8*1024*1024)).toString('utf8'));
 if(hash(p.originals[i])!==p.originalHashes[i]||![p.originalHashes[i],p.updatedHashes[i]].includes(current))throw Error('External mission change: manual reconciliation required');
 }
 for(let i=0;i<2;i++){
 await ftp.uploadFrom(Readable.from([p.originals[i]]),targets[i]+'.extinction.restore');
 if(hash((await files.download(ftp,targets[i]+'.extinction.restore',0,8*1024*1024)).toString('utf8'))!==p.originalHashes[i])throw Error('Restore staging failed');
 }
 if(!['stopped','offline'].includes(await status(db,s)))throw Error('Server state changed');
 for(let i=0;i<2;i++){
 await ftp.rename(targets[i]+'.extinction.restore',targets[i]);
 if(hash((await files.download(ftp,targets[i],0,8*1024*1024)).toString('utf8'))!==p.originalHashes[i])throw Error('Restore verification failed');
 }
 return {status:'restored'};
 }finally{ftp.close();}
}
module.exports={plan,append,apply,restore};
