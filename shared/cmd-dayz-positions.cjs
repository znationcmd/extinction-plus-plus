'use strict';
// Dedicated read-only position feed for the two verified Nitrado PlayStation servers.
const {targets,ttl,target,key,latest,choose}=require('../dashboard/lib/dayz-positions.cjs');
const path=require('node:path').posix;
const diagnosticAt=new Map();
function ingest(players,events,now){for(const e of events){if(!e)continue;for(const a of e.actors||[]){if(!a.uid||!(/^[A-Za-z0-9_+\/=\-]{10,100}$/).test(a.uid))continue;const dead=['death','kill','suicide'].includes(e.type)&&a.uid===e.playerUid;if(dead||e.type==='connect'&&a.uid===e.playerUid){delete players[a.uid];continue;}if(e.type==='position'&&[a.x,a.y,a.z].every(Number.isFinite)&&!(a.x===0&&a.z===0))players[a.uid]={x:a.x,y:a.y,z:a.z,at:now};}}for(const [uid,p]of Object.entries(players))if(now-p.at>ttl)delete players[uid];return players;}
function logCandidates(g){
 const value=g?.game_specific?.log_files||g?.log_files||[];
 const entries=Array.isArray(value)?value:Object.values(typeof value==='object'&&value?value:{});
 const user=String(g?.username||'');const roots=[];
 for(const raw of entries){const v=typeof raw==='string'?raw:raw?.path||raw?.file||raw?.name;if(typeof v!=='string'||!/\.adm$/i.test(v)||v.includes('..')||/[:\r\n\0\\]/.test(v))continue;
 const rel=v.replace(/^\/+/,''),stripped=rel.replace(/^games\/[^/]+\/(?:noftp\/)?/,'');roots.push('/'+rel,'/'+stripped);
 if(/^[A-Za-z0-9_-]+$/.test(user))roots.push('/games/'+user+'/noftp/'+stripped);
 }
 return [...new Set(roots)].slice(0,12);
}
async function discover(ftp,s,reported=[]){
 // Nitrado may report an old 124-byte ADM file. Compare it with the live FTP directory.
 const candidates=new Set(reported);
 if(s.logPath&&/\.adm$/i.test(s.logPath))candidates.add(s.logPath);
 const roots=[...new Set([...(s.logDirectory?[s.logDirectory]:[]),'/'])];let found=[],seen=new Set(),pending=roots.map(p=>[p,0]);
 while(pending.length&&seen.size<35){
  const [dir,depth]=pending.shift();if(seen.has(dir))continue;seen.add(dir);
  let list;try{list=await ftp.list(dir)}catch{continue;}
  for(const f of list){
   if(!f.name||f.name==='.'||f.name==='..'||f.name.includes('/')||f.name.includes('\\'))continue;
   const remote=path.join(dir,f.name);
   if(f.isFile&&/\.adm$/i.test(f.name))found.push({remote,mtime:f.modifiedAt?.getTime()||0,size:Number(f.size)||0});
   else if(f.isDirectory&&depth<5&&(/dayz|logs?|config|profiles|noftp|games|server/i.test(f.name)||depth<2))pending.push([remote,depth+1]);
  }
 }
 for(const remote of candidates){
  if(found.some(f=>f.remote===remote))continue;
  try{const size=await ftp.size(remote);if(Number.isSafeInteger(size))found.push({remote,mtime:0,size});}catch{}
 }
 // Follow the current rotation, even when it contains only its header.
 found.sort((a,b)=>path.basename(b.remote).localeCompare(path.basename(a.remote))||b.mtime-a.mtime||b.size-a.size);
 if(process.env.RSS_ADM_DIAG!=='0')console.log('RSS ADM discovery '+String(s.map||s.name||s.id)+' candidates='+JSON.stringify(found.slice(0,8).map(f=>({path:f.remote,size:f.size,modified:f.mtime?new Date(f.mtime).toISOString():null})))+' selected='+(found[0]?.remote||'none'));
 return found[0]?.remote;
}
function safeDownloadUrl(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&(!u.port||u.port==='443')&&['nitrado.net','nitra.do','nitrado.com'].some(d=>u.hostname===d||u.hostname.endsWith('.'+d))?u.href:null}catch{return null}}
async function rangeBody(r,max=2*1024*1024){const reader=r.body?.getReader();if(!reader)return Buffer.alloc(0);let bytes=0,parts=[];try{for(;;){const x=await reader.read();if(x.done)break;bytes+=x.value.length;if(bytes>max)throw Error('Range too large');parts.push(Buffer.from(x.value));}return Buffer.concat(parts)}finally{await reader.cancel().catch(()=>{});}}
async function apiScan(token,s,paths,previous,live,now,onLines){
 const api=require('./nitrado-api').withToken(token),service=target(s).serviceId;
 // The path comes only from the Nitrado metadata, not from a player or web request.
 const candidates=paths.slice().sort((a,b)=>path.basename(b).localeCompare(path.basename(a))||Number(b.startsWith('/games/'))-Number(a.startsWith('/games/')));
 for(const file of candidates.slice(0,6)){try{
 const signed=await api.request('/services/'+service+'/gameservers/file_server/download?file='+encodeURIComponent(file),{signal:AbortSignal.timeout(8000)});
 const url=safeDownloadUrl(signed.data?.token?.url||signed.data?.url);if(!url)continue;
 const fresh=previous?.file==='api:'+file&&Number.isSafeInteger(previous.offset)&&previous.offset>=0;
 const rotated=previous?.file?.startsWith('api:')&&path.basename(file)>path.basename(previous.file)&&now-Date.parse(previous.checkedAt)<120000;
 const start=fresh?previous.offset:0;
 const r=await fetch(url,{headers:{Range:fresh||rotated?'bytes='+start+'-':'bytes=0-0'},redirect:'error',signal:AbortSignal.timeout(12000)});
 console.log('RSS API ADM '+target(s).key+' file='+file+' HTTP='+r.status+' range='+String(r.headers.get('content-range'))+' length='+String(r.headers.get('content-length'))+' cursor='+start); const checkedAt=new Date().toISOString(),reset=offset=>({status:'reading',file:'api:'+file,offset,carry:'',players:{},checkedAt,reportedAdm:true});
 if(r.status===416){const size=Number(r.headers.get('content-range')?.match(/\*\/(\d+)$/)?.[1]);await r.body?.cancel();if(Number.isSafeInteger(size)){if(fresh&&size===start)return {...previous,status:'reading',checkedAt,reportedAdm:true,players:ingest({...previous.players},[],now)};return reset(size);}continue;}
 if(!r.ok){await r.body?.cancel();continue;}
 const range=r.headers.get('content-range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/);const size=Number(range?.[3]||r.headers.get('content-length'));if(!Number.isSafeInteger(size)||size<0){await r.body?.cancel();continue;}
 if((!fresh&&!rotated)||size<start||size-start>2*1024*1024){await r.body?.cancel();return reset(size);}
 if(start===size){await r.body?.cancel();return {...previous,status:'reading',checkedAt,reportedAdm:true,players:ingest({...previous.players},[],now)};}
 if(r.status===206&&Number(range?.[1])===start){const buf=await rangeBody(r);const split=live.split(buf,(rotated?'':previous.carry)||'');if(onLines)await onLines(split.lines,'api:'+file,start);return {...previous,file:'api:'+file,status:'reading',offset:start+buf.length,carry:split.carry,players:ingest({...previous.players},split.lines.map(l=>live.parse(l)),now),checkedAt,reportedAdm:true};}
 if(r.status===200&&size<=2*1024*1024){const buf=await rangeBody(r);const split=live.split(buf.subarray(start),(rotated?'':previous.carry)||'');if(onLines)await onLines(split.lines,'api:'+file,start);return {...previous,file:'api:'+file,status:'reading',offset:buf.length,carry:split.carry,players:ingest({...previous.players},split.lines.map(l=>live.parse(l)),now),checkedAt,reportedAdm:true};}
 await r.body?.cancel();return reset(size);
 }catch{}}
 return null;
}
async function scan(db,s,g,previous,dep={}){
 const files=dep.files||require('./game-files'),live=dep.live||require('../dashboard/lib/live-events.cjs'),now=Date.now();let ftp;
 const hasDirectFtp=Boolean(s.ftpHost&&s.ftpUser&&s.ftpPassword),apiBackoff=require('./nitrado-api').cooldownUntil?.()||0;
 // An API-backed ADM cursor must not request signatures and metadata every second.
 // Direct configured FTP and the separate A2S roster are unaffected.
 if(!hasDirectFtp||previous?.file?.startsWith('api:')){
   if(apiBackoff>now)return {...previous,status:'unavailable',retryAt:apiBackoff,checkedAt:previous?.checkedAt||new Date(now).toISOString(),players:previous?.players||{}};
   const last=Date.parse(previous?.checkedAt||'');
   if(Number.isFinite(last)&&now-last<15000)return previous;
 }

 let reported=[],apiToken='';try{const secure=require('./secure-store');const token=secure.getGuildToken(db,g)||(g===String(process.env.GUILD_ID||'')&&target(s)?process.env.NITRADO_TOKEN:'');apiToken=token;
 if(token&&previous?.file?.startsWith('api:')&&now-Number(previous.discoveryAt||0)<30000){
  const result=await apiScan(token,s,[previous.file.slice(4)],previous,live,now,dep.onLines);
  if(result)return {...result,discoveryAt:previous.discoveryAt,status:result.offset===previous.offset&&result.file===previous.file?'waiting_events':result.status};
 }
 if(token){const response=await require('./nitrado-api').withToken(token).getGameServer(target(s).serviceId,{cacheMs:30000});reported=logCandidates(response.data?.gameserver);const gs=response.data?.gameserver||{},q=gs.query||{};console.log('RSS PLAYER API '+target(s).key+' queryKeys='+Object.keys(q).join(',')+' serverKeys='+Object.keys(gs).join(',')+' current='+String(q.player_current)+' arrays='+JSON.stringify(Object.entries(q).filter(([k,v])=>Array.isArray(v)).map(([k,v])=>({key:k,count:v.length,fields:v[0]&&typeof v[0]==='object'?Object.keys(v[0]):typeof v[0]}))));}}catch{}
 if(apiToken&&target(s)?.key==='nasdara'&&reported.length){
  // The metadata can lag behind the actual log directory. Discover newer ADM names via the file-server API.
  const api=require('./nitrado-api').withToken(apiToken),service=target(s).serviceId;
  const dirs=[...new Set(reported.map(p=>path.dirname(p)))];
  for(const dir of dirs.slice(0,3)){try{
   const response=await api.request('/services/'+service+'/gameservers/file_server/list?dir='+encodeURIComponent(dir),{signal:AbortSignal.timeout(8000)});
   const data=response.data||{}, raw=data.entries||data.files||data.list||data.directory?.entries||[];
   const entries=Array.isArray(raw)?raw:Object.values(raw);
   const names=entries.map(e=>typeof e==='string'?e:e?.name||e?.path||e?.file).filter(n=>typeof n==='string'&&/^[^/\\]+\.ADM$/i.test(path.basename(n))&&!n.includes('..'));
   for(const name of names)reported.push(path.join(dir,path.basename(name)));
   console.log('RSS NASDARA API directory '+dir+' ADM='+JSON.stringify(names.map(n=>path.basename(n)).sort().slice(-8))+' keys='+Object.keys(data).join(','));
  }catch(e){console.warn('RSS NASDARA API directory unavailable '+dir);}}
  reported=[...new Set(reported)];
 }
 if(apiToken&&reported.length&&process.env.RSS_ADM_DIAG==='1'&&now-(diagnosticAt.get(target(s).key)||0)>300000){
  diagnosticAt.set(target(s).key,now);
  const api=require('./nitrado-api').withToken(apiToken),service=target(s).serviceId;
  const dir=path.dirname(reported.find(p=>p.startsWith('/games/'))||reported[0]);
  try{const response=await api.request('/services/'+service+'/gameservers/games/players',{signal:AbortSignal.timeout(4000)});const data=response.data||{},players=data.players;console.log('RSS DIRECT PLAYERS '+target(s).key+' keys='+Object.keys(data).join(',')+' count='+(Array.isArray(players)?players.length:'unknown')+' fields='+JSON.stringify(Array.isArray(players)&&players[0]?Object.keys(players[0]):[]));}catch(e){console.log('RSS DIRECT PLAYERS '+target(s).key+' unavailable');}
 const probePaths=['DayZServer_PS4_x64.ADM','DayZServer_PS4_x64.RPT'].map(n=>path.join(dir,n));
  await Promise.all(probePaths.map(async file=>{try{
   const signed=await api.request('/services/'+service+'/gameservers/file_server/download?file='+encodeURIComponent(file),{signal:AbortSignal.timeout(4000)});
   const url=safeDownloadUrl(signed.data?.token?.url||signed.data?.url);if(!url){console.log('RSS LIVE PROBE '+target(s).key+' '+path.basename(file)+' no-url');return;}
   const r=await fetch(url,{headers:{Range:'bytes=0-0','Cache-Control':'no-cache'},redirect:'error',signal:AbortSignal.timeout(4000)});
   console.log('RSS LIVE PROBE '+target(s).key+' '+path.basename(file)+' HTTP='+r.status+' size='+r.headers.get('content-length')+' range='+r.headers.get('content-range'));await r.body?.cancel();
  }catch(e){console.log('RSS LIVE PROBE '+target(s).key+' '+path.basename(file)+' unavailable');}}));
 }
 if(apiToken&&reported.length){const result=await apiScan(apiToken,s,reported,previous,live,now,dep.onLines);if(result)return {...result,discoveryAt:now,status:result.offset===previous?.offset&&result.file===previous?.file?'waiting_events':result.status};}
 try{ftp=await files.connect(db,{...s,guildId:g});
 const file=await discover(ftp,s,reported);if(!file){if(apiToken&&reported.length){const result=await apiScan(apiToken,s,reported,previous,live,now,dep.onLines);if(result)return result;}return {status:'no_adm',reportedAdm:reported.length>0,checkedAt:new Date().toISOString(),players:{}};}const size=await ftp.size(file);if(!Number.isSafeInteger(size)||size<0)throw Error('size');
  if(size<=124&&apiToken&&reported.length){const result=await apiScan(apiToken,s,reported,previous,live,now,dep.onLines);if(result&&Number(result.offset)>size)return {...result,status:result.offset===previous?.offset&&result.file===previous?.file?'waiting_events':result.status};}
  // On rotation, consume the unread tail of the previously active file before
  // switching. Nitrado may rotate ADM between two polling ticks.
  if(previous?.file&&previous.file!==file&&!previous.file.startsWith('api:')&&dep.onLines&&
     Number.isSafeInteger(previous.offset)&&previous.offset>=0&&
     now-Date.parse(previous.checkedAt)<2*60*60*1000){
   try{
    const oldSize=await ftp.size(previous.file);
    if(oldSize>previous.offset&&oldSize-previous.offset<=2*1024*1024){
     const oldBuffer=await files.download(ftp,previous.file,previous.offset,2*1024*1024);
     const oldLines=live.split(oldBuffer,previous.carry||'');
     if(oldLines.lines.length)await dep.onLines(oldLines.lines,previous.file,previous.offset);
     console.log('RSS ADM rotation recovered '+oldLines.lines.length+' lines from '+path.basename(previous.file));
    }
   }catch(error){console.warn('RSS ADM rotation recovery skipped: '+(error?.message||String(error)));}
  }
  // On a normal rotation consume the new file from its beginning, not EOF.
  if(previous?.file&&previous.file!==file&&path.basename(file)>path.basename(previous.file.replace(/^api:/,''))&&now-Date.parse(previous.checkedAt)<120000&&size<=2*1024*1024&&dep.onLines){const buf=size?await files.download(ftp,file,0,2*1024*1024):Buffer.alloc(0);const split=live.split(buf,'');if(split.lines.length)await dep.onLines(split.lines,file,0);return {status:size<=124?'waiting_events':'reading',file,offset:buf.length,carry:split.carry,players:ingest({},split.lines.map(l=>live.parse(l)),now),checkedAt:new Date().toISOString(),reportedAdm:reported.length>0};}
  // Never import historical positions as fresh on first read or long outage.
  if(!previous||previous.file!==file||size<previous.offset||!Number.isFinite(Date.parse(previous.checkedAt))||now-Date.parse(previous.checkedAt)>120000||size-previous.offset>2*1024*1024)return {status:size<=124?'waiting_events':'reading',file,offset:size,carry:'',players:{},checkedAt:new Date().toISOString(),reportedAdm:reported.length>0};
  const next={...previous,status:size<=124?'waiting_events':'reading',checkedAt:new Date().toISOString(),players:{...previous.players}};if(size>previous.offset){const buf=await files.download(ftp,file,previous.offset,2*1024*1024);const split=live.split(buf,previous.carry||'');next.offset=previous.offset+buf.length;next.carry=split.carry;if(dep.onLines)await dep.onLines(split.lines,file,previous.offset);ingest(next.players,split.lines.map(l=>live.parse(l)),now);}else ingest(next.players,[],now);return next;
 }catch(error){console.error('RSS ADM FTP scan '+String(s.map||s.name||s.id)+' failed: '+(error?.message||String(error)));if(apiToken&&reported.length){const result=await apiScan(apiToken,s,reported,previous,live,now,dep.onLines);if(result)return result;}return {...previous,status:'unavailable',checkedAt:new Date().toISOString(),players:previous?.players||{},...(error?.retryAt?{retryAt:error.retryAt}:{})}}finally{try{ftp?.close()}catch{}}
}
async function poll(db,save){const g=String(process.env.GUILD_ID||'');if(!g)return;const servers=(db.guilds?.[g]?.servers||[]).filter(s=>s.game==='dayz_ps'&&s.enabled!==false&&target(s));if(!servers.length)return;const original=db.cmdDayzPositionFeeds||{};const rows=await Promise.all(servers.map(async s=>[key(g,s),await scan(db,s,g,original[key(g,s)])]));db.cmdDayzPositionFeeds||={};for(const [k,v]of rows)db.cmdDayzPositionFeeds[k]=v;await save(db);}
function summary(db,g){return targets.map(t=>{const s=(db?.guilds?.[g]?.servers||[]).find(s=>target(s)?.key===t.key);const p=s&&db.cmdDayzPositionFeeds?.[key(g,s)];return {map:t.key,status:p?.status||'waiting',checkedAt:p?.checkedAt||null,reportedAdm:p?.reportedAdm===true,deliveryConfigured:!!(s?.restartShopEnabled&&s?.restartValidated)};});}
module.exports={target,latest,choose,ingest,scan,poll,summary,logCandidates,safeDownloadUrl};
