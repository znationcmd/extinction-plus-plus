/* Reference links only: never synthesize an icon or match across games. */
const groups=['items','resources','recipes','buildings','knowledge','creatures','models'];
const normal=value=>String(value||'').trim().normalize('NFC').toLowerCase();
function safeUrl(value){
 if(typeof value!=='string')return '';
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}
}
function art(entry){
 const imageUrl=safeUrl(entry?.imageUrl);
 return imageUrl?{imageUrl,imageSourceUrl:safeUrl(entry.imageSourceUrl)||safeUrl(entry.sourceUrl)||imageUrl,...(safeUrl(entry.imageFallbackUrl)?{imageFallbackUrl:safeUrl(entry.imageFallbackUrl)}:{})}:null;
}
function index(data){
 const names=new Map(),ids=new Map();
 function add(map,key,entry){
  if(!key)return;
  const old=map.get(key);
  if(old===null)return;
  const a=art(entry);if(!a)return;
  map.set(key,old&&old.imageUrl!==a.imageUrl?null:a);
 }
 for(const group of groups)for(const e of data?.[group]||[]){
  add(ids,String(e.id||''),e);add(names,normal(e.name),e);
  if(e.sourceName)add(names,normal(e.sourceName),e);
 }
 return entry=>{const direct=art(entry);if(direct)return direct;
  const id=entry?.itemId||entry?.id;if(id&&ids.has(String(id)))return ids.get(String(id));
  if(entry?.itemId)return null;
  return names.get(normal(entry?.name))||null;
 };
}
function decorate(entry,resolve){
 if(!entry||typeof entry!=='object')return entry;
 const matched=resolve(entry);
 return {...entry,...(matched||{}),...(!matched&&entry.imageUrl?{imageUrl:undefined,imageSourceUrl:undefined}:{}),
  ...(Array.isArray(entry.ingredients)?{ingredients:entry.ingredients.map(i=>({...i,...(resolve(i)||{}),...(Array.isArray(i.alternatives)?{alternatives:i.alternatives.map(a=>({...a,...(resolve(a)||{})}))}:{})}))}:{}),
  ...(Array.isArray(entry.drops)?{drops:entry.drops.map(i=>({...i,...(resolve(i)||{})}))}:{}),
  ...(Array.isArray(entry.results)?{results:entry.results.map(i=>({...i,...(resolve(i)||{})}))}:{})};
}
module.exports={index,decorate,safeUrl};
