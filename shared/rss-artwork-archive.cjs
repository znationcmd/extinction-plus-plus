// Persistent Discord-owned copies of RSS artwork. The original source messages can be deleted after archiving.
const SOURCES={
 '1438673703138361545':'1587874457018695852',
 '1586991677447340072':'1587874780776759537',
 '1395844207981101158':'1587875438871445574',
 '1586991621407383784':'1587875032544317500',
 '1485390576118398976':'1587876002678448180',
 '1586993521972220014':'1587876203489132575',
 '1392092632334991371':'1587876400017309739'
};
const cache=new Map();
async function ensure(channel,db,saveDb){
 const sourceId=SOURCES[channel.id];if(!sourceId)return null;
 db.rssArchivedArtwork||={};
 const entry=db.rssArchivedArtwork[channel.id];
 const cached=cache.get(channel.id);
 if(cached&&cached.messageId===entry?.messageId&&Date.now()-cached.at<300000)return cached.url;
 if(entry?.messageId){
  try{
   const msg=await channel.messages.fetch(entry.messageId);
   if(msg.author.id===channel.client.user.id){
    const attachment=msg.attachments.first();
    if(attachment?.url){cache.set(channel.id,{messageId:entry.messageId,url:attachment.url,at:Date.now()});return attachment.url;}
   }
  }catch(e){console.warn('RSS archived image lookup: '+(e?.message||String(e)));}
 }
 try{
  const original=await channel.messages.fetch(sourceId);
  const a=original.attachments.find(a=>a.contentType?.startsWith('image/')||/\.(png|jpe?g|webp|gif)$/i.test(a.name||''));
  const url=a?.url||original.embeds.find(e=>e.image?.url)?.image?.url||original.embeds.find(e=>e.thumbnail?.url)?.thumbnail?.url;
  if(!url||!/^https:\/\//.test(url))return null;
  const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Image HTTP '+response.status);
  const data=Buffer.from(await response.arrayBuffer());
  if(!data.length||data.length>7*1024*1024)throw Error('Image too large or empty');
  const ext=/\.gif(?:\?|$)/i.test(url)?'gif':/\.webp(?:\?|$)/i.test(url)?'webp':/\.jpe?g(?:\?|$)/i.test(url)?'jpg':'png';
  const copy=await channel.send({content:'🖼️ Archive officielle CMD EXTINCTION++ RSS • logo conservé par le bot',files:[{attachment:data,name:'rss-'+channel.id+'.'+ext}],allowedMentions:{parse:[]}});
  const attachment=copy.attachments.first();
  if(!attachment?.url)throw Error('Discord archive missing attachment');
  db.rssArchivedArtwork[channel.id]={messageId:copy.id,sourceMessageId:sourceId,archivedAt:new Date().toISOString()};
  await saveDb(db);
  cache.set(channel.id,{messageId:copy.id,url:attachment.url,at:Date.now()});
  return attachment.url;
 }catch(e){console.warn('RSS artwork archival failed for '+channel.id+': '+(e?.message||String(e)));return null;}
}
module.exports={ensure,SOURCES};
