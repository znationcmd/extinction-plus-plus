'use strict';
const {createHash}=require('node:crypto');
const games=require('./games.cjs');
const passItems=require('./cmd-dayz-pass-items.cjs');
const epoch=Date.UTC(2026,11,30);
const day=86400000;
const tickMs=15*60000;
const defs={
 sakhal:{name:'Pass de combat Sakhal',map:'Sakhal',ip:'95.156.250.108',port:11900,days:30,levels:100,step:1000,base:50,milestone:250,final:500},
 nasdara:{name:'Pass de combat Nasdara',map:'Nasdara',ip:'95.156.224.175',port:10800,days:30,levels:100,step:1000,base:50,milestone:250,final:500},
 season:{name:'Season Pass',days:90,levels:50,step:1500,base:75,milestone:350,final:750}
};
function enabled(gid){return !!process.env.GUILD_ID&&String(gid)===String(process.env.GUILD_ID);}
function mapKey(server){
 if(!server)return null;
 try{if(games.normalize(server.game||'dayz_ps',server.platform)!=='dayz_ps')return null;}catch{return null;}
 const ip=String(server.ip||'').replace(/:\d+$/,''),port=Number(server.port||String(server.ip||'').split(':')[1]);
 return ['sakhal','nasdara'].find(k=>defs[k].ip===ip&&defs[k].port===port)||null;
}
function servers(db,gid){
 return [...(db.guilds?.[gid]?.servers||[]),...(db.connectedServers||[]).filter(s=>s.guildId===gid)].filter(s=>(!s.guildId||s.guildId===gid)&&mapKey(s));
}
function scope(db,gid,user,serverId){
 if(!enabled(gid)||!/^\d{15,22}$/.test(String(user))||!serverId)return null;
 const server=servers(db,gid).find(s=>s.id===serverId);
 if(!server||!(db.playerLinks||[]).some(l=>l.guildId===gid&&l.serverId===server.id&&l.userId===user&&l.verified&&l.uid))return null;
 return mapKey(server);
}
function cycle(key,now=Date.now()){
 const d=defs[key];if(!d||!Number.isFinite(now))throw Error('Cycle invalide');
 const n=Math.max(0,Math.floor((now-epoch)/(d.days*day)));
 return {...d,id:'cmd-dayz-'+key+'-'+(n+1),start:epoch+n*d.days*day,end:epoch+(n+1)*d.days*day,number:n+1};
}
function rewardAmount(d,level){return level===d.levels?d.final:level%10===0?d.milestone:d.base;}
function view(db,gid,user,key,now=Date.now()){
 const d=cycle(key,now),rewards={},thresholds={};
 for(let n=1;n<=d.levels;n++){const amount=rewardAmount(d,n);thresholds[n]=n*d.step;const item=passItems.reward(key,n);rewards[n]={title:amount+' crédits'+(item?' + '+item.quantity+' × '+item.name:''),description:'Crédits versés automatiquement.'+(item?' Objet réel à récupérer via ton pass Discord : dépôt à la dernière position ADM vérifiée, au prochain redémarrage géré par le bot. Classe et livraison doivent être validées sur la carte.':''),kind:item?'item':'credit',amount,items:item?[item]:[],premium:false};}
 const record=db.guilds?.[gid]?.progress?.[user]?.cmdDayzPasses?.[d.id];
 const linked=!!user&&servers(db,gid).some(s=>(key==='season'||mapKey(s)===key)&&scope(db,gid,user,s.id));
 const xp=record?Math.max(0,Math.min(d.levels*d.step,Number(record.xp)||0)):0;
 const claimed=(record?.claimed||[]).filter(n=>Number.isSafeInteger(n)&&n>=1&&n<=d.levels);
 return {id:d.id,title:d.name,map:d.map||undefined,season:'Cycle '+d.number,status:now>=d.start?'active':'upcoming',levels:d.levels,xpPerLevel:d.step,maxXp:d.levels*d.step,thresholds,startsAt:new Date(d.start).toISOString(),endsAt:new Date(d.end).toISOString(),rewards,progress:user&&(linked||record)?{xp,level:Math.floor(xp/d.step),unlocked:[...new Set(claimed)],next:Math.min(d.levels*d.step,(Math.floor(xp/d.step)+1)*d.step),maxXp:d.levels*d.step}:null};
}
function getRecord(db,gid,user,id){
 const g=(db.guilds||={})[gid]||={id:gid};
 const p=(g.progress||={})[user]||={xp:0,claimed:[]};
 return (p.cmdDayzPasses||={})[id]||={xp:0,claimed:[],events:{},lastActivity:null};
}
function add(db,gid,user,key,amount,eventId,kind,now,credit){
 const d=cycle(key,now);if(now<d.start||amount<=0)return false;
 const record=getRecord(db,gid,user,d.id);
 const max=d.step*d.levels;
 if(record.xp>=max)return false;
 const hash=createHash('sha256').update(kind+':'+String(eventId)).digest('hex');
 if((record.events||={})[hash])return false;
 if(kind==='activity'){
  const last=Number(record.lastActivity)||0;
  if(now-last<tickMs)return false;
  record.lastActivity=now;
 }
 record.events[hash]=true;
 record.xp=Math.min(max,record.xp+amount);
 const level=Math.floor(record.xp/d.step);
 for(let n=1;n<=level;n++){
  if((record.claimed||=[]).includes(n))continue;
  credit(db,gid,user,rewardAmount(d,n),d.name+' • cycle '+d.number+' • niveau '+n);
  record.claimed.push(n);
 }
 return true;
}
function earnQuest(db,gid,user,xp,proof,credit,now=Date.now()){
 if(!enabled(gid)||!proof?.id||!Number.isSafeInteger(xp)||xp<=0||!Number.isFinite(now)||now<epoch)return false;
 const map=scope(db,gid,user,proof.serverId);if(!map)return false;
 const submitted=Date.parse(proof.createdAt);if(!Number.isFinite(submitted)||submitted>now)return false;
 let earned=false;
 for(const key of [map,'season']){
  const d=cycle(key,now);
  // A late approval can never allocate old XP to a new cycle.
  if(submitted<d.start||submitted>=d.end)continue;
  earned=add(db,gid,user,key,xp,'quest:'+proof.id,'quest',now,credit)||earned;
 }
 return earned;
}
function activity(db,server,event,now,credit){
 if(event?.type!=='position'||!event.playerUid||!event.id||!enabled(server?.guildId)||!Number.isFinite(now)||now<epoch)return false;
 const gid=server.guildId;
 const link=(db.playerLinks||[]).find(l=>l.guildId===gid&&l.serverId===server.id&&l.uid===event.playerUid&&l.verified);
 if(!link)return false;
 const map=scope(db,gid,link.userId,server.id);if(!map)return false;
 // Position events are trusted server evidence; award at most once per 15 minutes, not per event.
 const a=add(db,gid,link.userId,map,250,event.id,'activity',now,credit);
 const b=add(db,gid,link.userId,'season',250,event.id,'activity',now,credit);
 return a||b;
}
module.exports={enabled,mapKey,cycle,view,earnQuest,activity};
