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
 const originals=await Promise.all([]); // FTP operations must be sequential.
 for(const path of paths)originals.push((await files.download(ftp,s.restartMissionPath+'/'+path,0,8*1024*1024)).toString('utf8'));
 if(originals.some(x=>/name=["']ItemExtinction[0-9a-f]{24}["']/.test(x)))throw Error('Existing shop events require reconciliation');
 const updated=[append(originals[0],'events',generated.events),append(originals[1],'eventposdef',generated.positions)];
 return {paths,originalHashes:originals.map(hash),updatedHashes:updated.map(hash),count:generated.count,originals,updated};
 }finally{ftp.close();}
}
module.exports={plan,append};
