'use strict';
// Dedicated read-only position feed for the two verified Nitrado PlayStation servers.
const targets=[{key:'nasdara',ip:'95.156.224.175',port:10800,serviceId:'20127649'},{key:'sakhal',ip:'95.156.250.108',port:11900,serviceId:'20210143'}];
const path=require('node:path').posix;
const ttl=15*60*1000;
function target(s){return targets.find(t=>String(s.nitradoServiceId||s.nitradoId)===t.serviceId&&String(s.ip||'').split(':')[0]===t.ip&&Number(s.port||String(s.ip||'').split(':')[1])===t.port);}
function key(g,s){return g+':'+s.id;}
function latest(db,g,s,user,now=Date.now()){
 const link=(db.playerLinks||[]).find(l=>l.guildId===g&&l.serverId===s.id&&l.userId===user&&l.verified===true&&l.uid);
 if(!link)throw Error('Compte PSN / UID non vérifié sur cette carte. Fais valider la liaison par le staff.');
 const data=db.cmdDayzPositionFeeds?.[key(g,s)];
 const p=data?.players?.[link.uid];
 if(!p||data.status!=='reading'||!Number.isFinite(Date.parse(data.checkedAt))||now-Date.parse(data.checkedAt)>120000||!Number.isFinite(p.at)||now-p.at>ttl||p.at>now||![p.x,p.y,p.z].every(Number.isFinite))throw Error('Aucune position ADM récente et vérifiée sur cette carte. Connecte-toi et attends une nouvelle position.');
 return {x:p.x,y:p.y,z:p.z,playerUid:link.uid,positionAt:new Date(p.at).toISOString(),positionMode:'last_adm'};
}
function choose(db,g,s,user,p){
 const a=[p.x,p.y,p.z],isCmd=!!target(s)&&s.game==='dayz_ps';
 if(a.every(v=>v===null||v===undefined)){if(!isCmd)throw Error('Les coordonnées de livraison sont requises.');const last=latest(db,g,s,user);return s.restartCEValidated===true?{...last,y:null,positionMode:'ce_last_adm'}:last;}
 if(isCmd&&s.restartCEValidated===true&&Number.isFinite(p.x)&&Number.isFinite(p.z))return {x:p.x,z:p.z,y:null,positionMode:'ce_ground'};
 if(Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.y==null&&isCmd){const verified=latest(db,g,s,user);if(p.x===verified.x&&p.z===verified.z)return {...p,y:verified.y,playerUid:verified.playerUid,positionAt:verified.positionAt,positionMode:'last_adm_exact'};throw Error('Altitude du terrain indisponible à ce point : livraison au sol en attente du test. Utilise ta dernière position vérifiée.');}
 if(!a.every(Number.isFinite))throw Error('Renseigne X, Y et Z ou aucun des trois pour utiliser la dernière position.');return p;
}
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
 for(const candidate of reported){try{if(Number.isSafeInteger(await ftp.size(candidate)))return candidate}catch{}}

 if(s.logPath&&/\.adm$/i.test(s.logPath))return s.logPath;
 const roots=s.logDirectory?[s.logDirectory]:['/'];let found=[],seen=new Set(),pending=roots.map(p=>[p,0]);
 while(pending.length&&seen.size<18){const [dir,depth]=pending.shift();if(seen.has(dir))continue;seen.add(dir);let list;try{list=await ftp.list(dir)}catch{continue;}for(const f of list){if(!f.name||f.name==='.'||f.name==='..'||f.name.includes('/')||f.name.includes('\\'))continue;const remote=path.join(dir,f.name);if(f.isFile&&/\.adm$/i.test(f.name))found.push({remote,mtime:f.modifiedAt?.getTime()||0,name:f.name});else if(!s.logDirectory&&f.isDirectory&&depth<3&&(/dayz|logs?|config|profiles|noftp|games/i.test(f.name)||depth===0&&f.name==='server'))pending.push([remote,depth+1]);}}
 found.sort((a,b)=>b.mtime-a.mtime||b.name.localeCompare(a.name));return found[0]?.remote;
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
 const fresh=previous?.file==='api:'+file&&now-Date.parse(previous.checkedAt)<=120000&&Number.isSafeInteger(previous.offset)&&previous.offset>=0;
 const start=fresh?previous.offset:0;
 const r=await fetch(url,{headers:{Range:fresh?'bytes='+start+'-':'bytes=0-0'},redirect:'error',signal:AbortSignal.timeout(12000)});
 const checkedAt=new Date().toISOString(),reset=offset=>({status:'reading',file:'api:'+file,offset,carry:'',players:{},checkedAt,reportedAdm:true});
 if(r.status===416){const size=Number(r.headers.get('content-range')?.match(/\*\/(\d+)$/)?.[1]);await r.body?.cancel();if(Number.isSafeInteger(size)){if(fresh&&size===start)return {...previous,status:'reading',checkedAt,reportedAdm:true,players:ingest({...previous.players},[],now)};return reset(size);}continue;}
 if(!r.ok){await r.body?.cancel();continue;}
 const range=r.headers.get('content-range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/);const size=Number(range?.[3]||r.headers.get('content-length'));if(!Number.isSafeInteger(size)||size<0){await r.body?.cancel();continue;}
 if(!fresh||size<start||size-start>2*1024*1024){await r.body?.cancel();return reset(size);}
 if(start===size){await r.body?.cancel();return {...previous,status:'reading',checkedAt,reportedAdm:true,players:ingest({...previous.players},[],now)};}
 if(r.status===206&&Number(range?.[1])===start){const buf=await rangeBody(r);const split=live.split(buf,previous.carry||'');if(onLines)await onLines(split.lines,'api:'+file,start);return {...previous,status:'reading',offset:start+buf.length,carry:split.carry,players:ingest({...previous.players},split.lines.map(l=>live.parse(l)),now),checkedAt,reportedAdm:true};}
 if(r.status===200&&size<=2*1024*1024){const buf=await rangeBody(r);const split=live.split(buf.subarray(start),previous.carry||'');if(onLines)await onLines(split.lines,'api:'+file,start);return {...previous,status:'reading',offset:buf.length,carry:split.carry,players:ingest({...previous.players},split.lines.map(l=>live.parse(l)),now),checkedAt,reportedAdm:true};}
 await r.body?.cancel();return reset(size);
 }catch{}}
 return null;
}
async function scan(db,s,g,previous,dep={}){
 const files=dep.files||require('./game-files'),live=dep.live||require('../dashboard/lib/live-events.cjs'),now=Date.now();let ftp;
 let reported=[],apiToken='';try{const secure=require('./secure-store');const token=secure.getGuildToken(db,g)||(g===String(process.env.GUILD_ID||'')&&target(s)?process.env.NITRADO_TOKEN:'');apiToken=token;if(token){const response=await require('./nitrado-api').withToken(token).getGameServer(target(s).serviceId);reported=logCandidates(response.data?.gameserver);}}catch{}
 try{ftp=await files.connect(db,{...s,guildId:g});
 const file=await discover(ftp,s,reported);if(!file){if(apiToken&&reported.length){const result=await apiScan(apiToken,s,reported,previous,live,now,dep.onLines);if(result)return result;}return {status:'no_adm',reportedAdm:reported.length>0,checkedAt:new Date().toISOString(),players:{}};}const size=await ftp.size(file);if(!Number.isSafeInteger(size)||size<0)throw Error('size');
  // Never import historical positions as fresh. On first read, reset, rotation or long outage, tail from EOF.
  if(!previous||previous.file!==file||size<previous.offset||!Number.isFinite(Date.parse(previous.checkedAt))||now-Date.parse(previous.checkedAt)>120000||size-previous.offset>2*1024*1024)return {status:'reading',file,offset:size,carry:'',players:{},checkedAt:new Date().toISOString()};
  const next={...previous,status:'reading',checkedAt:new Date().toISOString(),players:{...previous.players}};if(size>previous.offset){const buf=await files.download(ftp,file,previous.offset,2*1024*1024);const split=live.split(buf,previous.carry||'');next.offset=previous.offset+buf.length;next.carry=split.carry;if(dep.onLines)await dep.onLines(split.lines,file,previous.offset);ingest(next.players,split.lines.map(l=>live.parse(l)),now);}else ingest(next.players,[],now);return next;
 }catch{if(apiToken&&reported.length){const result=await apiScan(apiToken,s,reported,previous,live,now,dep.onLines);if(result)return result;}return {status:'unavailable',checkedAt:new Date().toISOString(),players:{}}}finally{try{ftp?.close()}catch{}}
}
async function poll(db,save){const g=String(process.env.GUILD_ID||'');if(!g)return;const servers=(db.guilds?.[g]?.servers||[]).filter(s=>s.game==='dayz_ps'&&s.enabled!==false&&target(s));if(!servers.length)return;const original=db.cmdDayzPositionFeeds||{};const rows=await Promise.all(servers.map(async s=>[key(g,s),await scan(db,s,g,original[key(g,s)])]));db.cmdDayzPositionFeeds||={};for(const [k,v]of rows)db.cmdDayzPositionFeeds[k]=v;await save(db);}
function summary(db,g){return targets.map(t=>{const s=(db?.guilds?.[g]?.servers||[]).find(s=>target(s)?.key===t.key);const p=s&&db.cmdDayzPositionFeeds?.[key(g,s)];return {map:t.key,status:p?.status||'waiting',checkedAt:p?.checkedAt||null,reportedAdm:p?.reportedAdm===true,deliveryConfigured:!!(s?.restartShopEnabled&&s?.restartValidated)};});}
module.exports={target,latest,choose,ingest,scan,poll,summary,logCandidates,safeDownloadUrl};
