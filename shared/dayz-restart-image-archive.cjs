'use strict';
const sharp=require('sharp');
const fs=require('fs');
const path=require('path');
const ARCHIVE_PATH=path.join(process.env.CMD_ASSETS_DIR||'/cmd-assets','dayz-restart-source.jpg');
const SOURCE_MESSAGE_ID='1587813655989457029';
const MAX_SCAN=100;
async function findSource(client){
 const preferred=String(process.env.RSS_RESTART_IMAGE_SOURCE_CHANNEL_ID||'1517230501360963676').trim();
 const preferredChannel=await client.channels.fetch(preferred).catch(()=>null);
 const channels=[preferredChannel,...client.channels.cache.values()].filter(c=>c?.guild&&c?.messages?.fetch);
 channels.sort((a,b)=>(a.id===preferred?-1:b.id===preferred?1:0));
 for(const channel of channels.slice(0,MAX_SCAN)){
  try{
   const msg=await channel.messages.fetch(SOURCE_MESSAGE_ID);
   const asset=[...msg.attachments.values()].find(a=>a.contentType?.startsWith('image/')||/\.(png|jpe?g|webp)$/i.test(a.name||''));
   if(asset?.url)return {url:asset.url,channelId:channel.id};
   const embedImage=msg.embeds?.map(e=>e.image?.url||e.thumbnail?.url).find(Boolean);
   if(embedImage)return {url:embedImage,channelId:channel.id};
   console.warn('RSS restart source message found without image attachment',channel.id);return null;
  }catch(e){if(e.code!==10008&&e.code!==50001&&e.code!==50013)console.warn('RSS restart image lookup',channel.id,e.code||e.message);}
 }
 return null;
}
async function archive(client,loadDb,saveDb){
 const db=await loadDb();
 if(db.restartImageArchive?.sourceMessageId===SOURCE_MESSAGE_ID&&db.restartImageArchive?.imageBase64){
  try{fs.mkdirSync(path.dirname(ARCHIVE_PATH),{recursive:true});if(!fs.existsSync(ARCHIVE_PATH))fs.writeFileSync(ARCHIVE_PATH,Buffer.from(db.restartImageArchive.imageBase64,'base64'));}catch(e){console.warn('RSS restart persistent volume backup',e.code||e.message);}
  return {saved:true,alreadySaved:true};
 }
 try{if(fs.existsSync(ARCHIVE_PATH)){const bytes=fs.readFileSync(ARCHIVE_PATH);if(bytes.length>0&&bytes.length<=12*1024*1024){db.restartImageArchive={sourceMessageId:SOURCE_MESSAGE_ID,imageBase64:bytes.toString('base64'),mime:'image/jpeg',savedAt:new Date().toISOString(),sourceChannelId:'persistent-volume'};await saveDb(db);return {saved:true,recoveredFromVolume:true};}}}catch(e){console.warn('RSS restart persistent archive recovery',e.code||e.message);}
 const source=await findSource(client);
 if(!source)return {saved:false,reason:'Message image introuvable dans les salons accessibles au bot'};
 const response=await fetch(source.url,{signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('Téléchargement image source impossible: '+response.status);
 const bytes=Buffer.from(await response.arrayBuffer());
 if(bytes.length>12*1024*1024)throw Error('Image source trop volumineuse');
 const image=await sharp(bytes).rotate().resize({width:900,height:1200,fit:'inside',withoutEnlargement:true}).jpeg({quality:76}).toBuffer();
 db.restartImageArchive={sourceMessageId:SOURCE_MESSAGE_ID,sourceChannelId:source.channelId,imageBase64:image.toString('base64'),mime:'image/jpeg',savedAt:new Date().toISOString()};
 await saveDb(db);
 try{fs.mkdirSync(path.dirname(ARCHIVE_PATH),{recursive:true});fs.writeFileSync(ARCHIVE_PATH,image);}catch(e){console.warn('RSS restart persistent volume backup',e.code||e.message);}
 const check=await loadDb();
 if(check.restartImageArchive?.imageBase64!==db.restartImageArchive.imageBase64)throw Error('Vérification de la sauvegarde persistante échouée');
 console.log('RSS restart image archived and verified; source can now be deleted',SOURCE_MESSAGE_ID,source.channelId);
 return {saved:true,alreadySaved:false};
}
module.exports={archive,SOURCE_MESSAGE_ID};
