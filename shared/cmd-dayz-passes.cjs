'use strict';
const crypto=require('node:crypto');
const battle=require('../dashboard/lib/battlepass.cjs');
const published=require('../dashboard/lib/cmd-dayz-track.cjs');
const clean=(v,n=100)=>String(v??'').slice(0,n);
const maps=[['95.156.224.175',10800,'Nasdara'],['95.156.250.108',11900,'Sakhal']];
function match(s,t){return String(s.ip||'').replace(/:\d+$/,'')===t[0]&&Number(s.port||String(s.ip||'').split(':')[1])===t[1];}
function authorised(req){const key=process.env.CMD_DAYZ_PASS_KEY||'',provided=String(req.headers.authorization||'');if(key.length<32)return false;const a=crypto.createHash('sha256').update('Bearer '+key).digest(),b=crypto.createHash('sha256').update(provided).digest();return crypto.timingSafeEqual(a,b);}
function build(db,guild,user,now=Date.now(),onlyMap=null){
 if(onlyMap&&!maps.some(t=>t[2]===onlyMap))throw Error('Carte invalide');
 const selectedMaps=onlyMap?maps.filter(t=>t[2]===onlyMap):maps;
 const cfg=db.guilds?.[guild]||{},bp=battle.config(db,guild);
 const servers=[...(cfg.servers||[]),...(db.connectedServers||[]).filter(s=>s.guildId===guild)].filter(s=>selectedMaps.some(t=>match(s,t)));
 const ids=new Set(servers.map(s=>s.id)),eligible=l=>(l.game==='dayz_ps'||ids.has(l.serverId))&&(!l.game||l.game==='dayz_ps')&&(!l.serverId||ids.has(l.serverId));
 const season=battle.active(bp,now),upcoming=(bp.seasons||[]).filter(s=>Date.parse(s.startsAt)>now).sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt))[0],selected=season||upcoming;
 const linked=servers.filter(s=>(db.playerLinks||[]).some(l=>l.guildId===guild&&l.serverId===s.id&&l.userId===user&&l.verified&&l.uid)).map(s=>maps.find(t=>match(s,t))?.[2]).filter(Boolean);
 function track(type,source,active,levelsDefault){
  const rows=(source?.levels||[]).filter(eligible).filter(l=>Number.isSafeInteger(l.level)&&l.level>=1&&l.level<=100&&Number.isSafeInteger(l.xp)&&l.xp>=0);
  const levels=rows.length?Math.max(...rows.map(l=>l.level)):levelsDefault;
  const status=rows.length?(active?'active':type==='battle'&&(bp.seasons||[]).length?'ended':'upcoming'):'unpublished';
  const p=user?battle.progress(db,guild,user,type==='season'?source:null):null;
  const unlocked=[],rewards={},thresholds={};
  for(const l of rows){
   const tier=String(l.level);thresholds[tier]=Math.min(thresholds[tier]??Infinity,l.xp);
   const itemList=(cfg.shop||[]).filter(i=>cfg.dayzRewardItems?.[i.id]?.source==='pass'&&cfg.dayzRewardItems?.[i.id]?.tier===l.level&&i.enabled!==false&&!i.hidden&&i.deliveryMode==='dayz_restart'&&ids.has(i.serverId||i.server)&&(!l.serverId||l.serverId===(i.serverId||i.server)));
   const items=(type==='season'&&active||type==='battle'&&active)?itemList.map(i=>({id:clean(i.id,100),name:clean(i.name,100),map:maps.find(t=>servers.some(s=>s.id===(i.serverId||i.server)&&match(s,t)))?.[2]||''})):[];
   const name=items.map(i=>i.name).join(' / ')||(l.reward>0?l.reward+' crédits':'Palier '+l.level);
   if(!rewards[tier]||!l.premium)rewards[tier]={title:clean(name),description:items.length?'Retrait via /shop retirer dans Discord, au point de dépôt.':l.reward>0?'Crédits attribués par EXTINCTION ++ RSS.':'Aucune récompense physique associée.',kind:items.length?'item':l.reward>0?'credit':'other',items,premium:!!l.premium};
   if(p?.claimed?.includes(l.id)&&(!onlyMap||l.serverId&&ids.has(l.serverId)))unlocked.push(l.level);
  }
  const maxXp=Math.max(1,...rows.map(l=>l.xp));
  const hasProgress=!!(user&&cfg.progress?.[user]&&rows.length&&(type==='battle'||source&&cfg.progress[user].seasons?.[source.id]));
  let xp=hasProgress?Object.entries(p.scopes||{}).filter(([scope])=>{const [g,s]=scope.split(':');return g==='dayz_ps'&&(!s||ids.has(s));}).reduce((n,[,v])=>n+(Number.isFinite(v.xp)&&v.xp>=0?v.xp:0),0):null;
  if(onlyMap&&type==='battle'){
   // Legacy battle and seasonal records are disjoint in the current earning engine.
   // Only authoritative server-scoped XP counts; never allocate shared/unscoped XP to a map.
   const root=cfg.progress?.[user],records=root?[root,...Object.values(root.seasons||{})]:[];
   const scoped=records.flatMap(r=>Object.entries(r.scopes||{})).filter(([scope,v])=>{const [g,s]=scope.split(':');return g==='dayz_ps'&&!!s&&ids.has(s)&&Number.isFinite(v.xp)&&v.xp>=0;});
   xp=rows.length&&scoped.length?scoped.reduce((n,[,v])=>n+v.xp,0):null;
  }
  return {id:type==='season'?clean(source?.id||'playstation-season',80):'playstation-battle',title:type==='season'?'Season Pass':'Pass de combat',season:type==='season'?clean(source?.name):'',status,levels,xpPerLevel:Math.max(1,Math.ceil(maxXp/levels)),maxXp,thresholds,startsAt:type==='season'?source?.startsAt||null:null,endsAt:type==='season'?source?.endsAt||null:null,rewards,progress:xp===null?null:{xp,level:onlyMap&&type==='battle'?Math.max(0,...Object.entries(thresholds).filter(([,threshold])=>threshold<=xp).map(([tier])=>Number(tier))):Math.max(0,...unlocked),unlocked:[...new Set(unlocked)],next:Math.min(...rows.filter(l=>l.xp>xp).map(l=>l.xp),maxXp)}};
 }
 const tracks={battle:track('battle',bp,!(bp.seasons||[]).length,100),season:track('season',selected,!!season,50)};
 if(published.enabled(guild)){
  if(onlyMap)tracks.battle=published.view(db,guild,user,onlyMap.toLowerCase(),now);
  else tracks.season=published.view(db,guild,user,'season',now);
 }
 return {platform:'playstation',authenticated:!!user,progressConnected:!!user,progressReason:user?null:'login',verifiedMaps:[...new Set(linked)],tracks};
}
function buildPortal(db,guild,user,now=Date.now()){
 const data=build(db,guild,user,now);
 for(const [key,map] of [['sakhal','Sakhal'],['nasdara','Nasdara']]){
  const scoped=build(db,guild,user,now,map).tracks.battle;
  data.tracks[key]={...scoped,id:published.enabled(guild)?scoped.id:'playstation-battle-'+key,title:'Pass de combat '+map,map};
 }
 return data;
}
async function http(req,res,readDb){
 const u=new URL(req.url,'http://localhost');if(u.pathname!=='/api/cmd/dayz-passes')return false;
 const send=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));return true};
 if(req.method!=='GET'||!authorised(req))return send(403,{error:'Accès refusé'});
 if(u.searchParams.get('platform')!=='playstation')return send(400,{error:'Plateforme non raccordée'});
 const user=u.searchParams.get('discordId')||'',guild=String(process.env.GUILD_ID||'');
 if((user&&!/^\d{15,22}$/.test(user))||!/^\d{15,22}$/.test(guild))return send(400,{error:'Identité invalide'});
 try{const db=await readDb();if(!db)return send(503,{error:'Base indisponible'});return send(200,buildPortal(db,guild,user));}catch{return send(503,{error:'Pass indisponibles'});}
}
module.exports={http,build,buildPortal};
