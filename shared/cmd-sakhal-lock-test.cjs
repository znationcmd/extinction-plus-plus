'use strict';
// A single, expiring, scoped operator request from Railway configuration; never a public endpoint.
const positions=require('./cmd-dayz-positions.cjs');
const ground=require('./cmd-shop-ground-test.cjs');
const live=require('../dashboard/lib/live-events.cjs');
const panel=require('../dashboard/lib/panel-api.cjs');
let waitingId='';
const normalize=v=>String(v||'').trim().toLowerCase();
function recentDisconnect(db,g,s,psn,now){
 const rows=(db.events||[]).filter(e=>e.guildId===g&&e.serverId===s.id&&normalize(e.player)===normalize(psn)&&e.source==='dayz_adm'&&['connect','disconnect','death','kill','suicide'].includes(e.type)&&Number.isFinite(Date.parse(e.createdAt))).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
 const e=rows[0];if(!e||e.type!=='disconnect'||now-Date.parse(e.createdAt)>25*60000||Date.parse(e.createdAt)>now||!e.playerUid)throw Error('Déconnexion ADM récente et unique non confirmée pour ce PSN.');
 if(rows.some(r=>r.playerUid!==e.playerUid&&now-Date.parse(r.createdAt)<25*60000))throw Error('Identité ADM ambiguë.');
 return e;
}
function findInLog(lines,disconnect,psn){
 let last=null,found=false;
 const seconds=x=>{const p=String(x||'').split(':').map(Number);return p.length===3&&p.every(Number.isFinite)?p[0]*3600+p[1]*60+p[2]:NaN;};
 for(const line of lines){const e=live.parse(line);if(!e)continue;
  const a=e.actors?.find(a=>a.uid===disconnect.playerUid&&normalize(a.name)===normalize(psn));if(!a)continue;
  if(e.playerUid===a.uid&&['connect','death','kill','suicide'].includes(e.type)){last=null;found=false;}
  if(e.type==='position'&&[a.x,a.y,a.z].every(Number.isFinite)&&!(a.x===0&&a.z===0))last={x:a.x,y:a.y,z:a.z,time:e.logTime};
  if(e.type==='disconnect'&&e.playerUid===a.uid){found=e.logTime===disconnect.logTime;if(found&&[a.x,a.y,a.z].every(Number.isFinite)&&!(a.x===0&&a.z===0))last={x:a.x,y:a.y,z:a.z,time:e.logTime};if(!found)last=null;}
 }
 if(!found||!last||!Number.isFinite(seconds(last.time))||!Number.isFinite(seconds(disconnect.logTime))||(seconds(disconnect.logTime)-seconds(last.time)+86400)%86400>900)throw Error('Position ADM récente de cette déconnexion non retrouvée.');
 return last;
}
function disconnectInLog(tail,psn,expectedAt){
 const {path,lines}=tail;
 const dates=[String(path||''),...lines.slice(0,5)].map(v=>v.match(/(20\d\d)[-_.](\d\d)[-_.](\d\d)/)).filter(Boolean);
 if(!dates.length)throw Error('Date du journal ADM non vérifiable.');
 const [_,year,month,day]=dates[0],base=Date.UTC(Number(year),Number(month)-1,Number(day));
 const matches=lines.map(l=>live.parse(l)).filter(e=>e&&normalize(e.player)===normalize(psn)&&['connect','disconnect','death','kill','suicide'].includes(e.type));
 const d=matches.at(-1);if(!d||d.type!=='disconnect'||!d.playerUid||!/^\d\d:\d\d:\d\d$/.test(d.logTime||''))throw Error('Déconnexion du PSN exact absente du journal ADM actuel.');
 const [h,m,s]=d.logTime.split(':').map(Number),time=base+(h*3600+m*60+s)*1000;
 // DayZ hosting logs may use UTC or Paris wall time. Both must match the explicitly requested test session.
 const possible=[time,time-3600000,time-7200000];
 if(!possible.some(t=>Math.abs(t-expectedAt)<=8*60000))throw Error('Déconnexion ADM trop éloignée du test demandé.');
 if(matches.some(e=>e.playerUid!==d.playerUid))throw Error('PSN ambigu dans le journal actuel.');
 return d;
}
async function rawTail(db,s,g){
 const secure=require('./secure-store'),token=secure.getGuildToken(db,g)||(g===String(process.env.GUILD_ID||'')?process.env.NITRADO_TOKEN:'');
 const api=require('./nitrado-api').withToken(token),data=(await api.getGameServer(positions.target(s).serviceId)).data?.gameserver;
 const candidates=positions.logCandidates(data),previous=s.rssAutoLogState?.file;
 const paths=[...new Set([...(previous?[previous.replace(/^api:/,'')]:[]),...candidates])].filter(p=>/^\/[A-Za-z0-9_./-]+\.adm$/i.test(p)&&!p.includes('..')).slice(0,8);
 let ftp;
 try{const files=require('./game-files');ftp=await files.connect(db,s);for(const path of paths){try{const size=await ftp.size(path);if(!Number.isSafeInteger(size)||size<=0)continue;const start=Math.max(0,size-2097152),buf=await files.download(ftp,path,start,2097152);return {path,lines:buf.toString('utf8').split(/\r?\n/).slice(start?1:0)};}catch{}}}catch{}finally{ftp?.close();}
 for(const path of paths){try{const signed=await api.request('/services/'+positions.target(s).serviceId+'/gameservers/file_server/download?file='+encodeURIComponent(path),{signal:AbortSignal.timeout(8000)}),url=positions.safeDownloadUrl(signed.data?.token?.url||signed.data?.url);if(!url)continue;
  const r=await fetch(url,{headers:{Range:'bytes=-2097152'},redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok||!r.body)continue;
  const reader=r.body.getReader(),parts=[];let total=0;try{for(;;){const x=await reader.read();if(x.done)break;total+=x.value.length;if(total>2097152)throw Error('ADM trop volumineux');parts.push(Buffer.from(x.value));}}finally{await reader.cancel().catch(()=>{});}
  return {path,lines:Buffer.concat(parts).toString('utf8').split(/\r?\n/).slice(r.status===206&&!(r.headers.get('content-range')||'').startsWith('bytes 0-')?1:0)};
 }catch{}}
 throw Error('Journal ADM Nitrado inaccessible.');
}
async function tick({loadDb,saveDb,now=Date.now(),request=process.env.CMD_SAKHAL_LOCK_TEST,readTail=rawTail,panelStatus=panel.status,verifyClass}){
 if(!request)return;let r;try{r=JSON.parse(request);}catch{return;}
 if(!/^[a-z0-9-]{12,64}$/.test(r.id||'')||!/^\w[\w-]{2,15}$/.test(r.psn||'')||!Number.isFinite(r.expiresAt)||now>r.expiresAt||r.expiresAt-now>20*60000)return;
 const g=String(process.env.GUILD_ID||'');if(!g)return;
 let db=await loadDb();if((db.restartBatches||[]).some(b=>b.operatorRequestId===r.id)||db.cmdSakhalLockTest?.id===r.id)return;
 const report=async(status,reason)=>{db=await loadDb();if((db.restartBatches||[]).some(b=>b.operatorRequestId===r.id))return;db.cmdSakhalLockTest={id:r.id,status,reason,at:new Date().toISOString()};await saveDb(db);console.log('RSS SAKHAL LOCK TEST '+JSON.stringify({id:r.id,status,reason}));};
 try{
  const s0=require('./rss-dayz').targetServers(db,g).find(s=>positions.target(s)?.key==='sakhal');if(!s0)throw Error('Serveur Sakhal CMD introuvable.');
  const s={...s0,guildId:g},st=await panelStatus(db,s);if(!ground.empty(st)||!['started','running','online'].includes(st.status)){
   if(waitingId!==r.id){waitingId=r.id;console.log('RSS SAKHAL LOCK TEST '+JSON.stringify({id:r.id,status:'waiting_empty',players:st.players??null,serverStatus:st.status}));}
   return;
  }
  let e,tail,raw=false;try{e=recentDisconnect(db,g,s,r.psn,now);}catch{if(!Number.isFinite(r.expectedDisconnectAt)||Math.abs(now-r.expectedDisconnectAt)>45*60000)throw Error('Session de test trop ancienne.');tail=await readTail(db,s,g);e=disconnectInLog(tail,r.psn,r.expectedDisconnectAt);raw=true;}
  const links=(db.playerLinks||[]).filter(l=>l.guildId===g&&l.serverId===s.id&&l.uid===e.playerUid&&l.verified===true);
  if(links.length>1)throw Error('Liaisons joueur ambiguës.');
  let p;if(links.length===1){try{p=positions.latest(db,g,s,links[0].userId,now);}catch{}}
  if(!p){tail||=await readTail(db,s,g);p=findInLog(tail.lines,e,r.psn);}
  db=await loadDb();if((db.restartBatches||[]).some(b=>b.operatorRequestId===r.id)||db.cmdSakhalLockTest?.id===r.id)return;
  if(!raw)recentDisconnect(db,g,s,r.psn,Date.now());
  const b=await ground.queue(db,g,s,links[0]?.userId||'railway-operator',Math.round(p.x),Math.round(p.z),{locks:true,panelStatus,verifyClass});
  b.operatorRequestId=r.id;b.operatorSource='railway-authorized-staff-test';db.cmdSakhalLockTest={id:r.id,status:'queued',batchId:b.id,at:new Date().toISOString()};
  await saveDb(db);console.log('RSS SAKHAL LOCK TEST '+JSON.stringify({id:r.id,status:'queued',batch:b.id,x:b.ceOrder.x,z:b.ceOrder.z,quantity:10}));
  }catch(e){if(/serveur doit être vide/.test(String(e.message))){if(waitingId!==r.id){waitingId=r.id;console.log('RSS SAKHAL LOCK TEST '+JSON.stringify({id:r.id,status:'waiting_empty'}));}return;}await report('blocked',String(e.message||'Test indisponible').slice(0,220));}
}
module.exports={tick,recentDisconnect,findInLog,disconnectInLog};
