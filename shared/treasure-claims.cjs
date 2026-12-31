'use strict';
const pos=require('../dashboard/lib/dayz-positions.cjs');
const CHANNEL='1459577822006743131';
let queue=Promise.resolve();
function claim(db,g,user,now=Date.now()){
 const candidates=(db.treasureHunts||[]).filter(e=>e.guildId===g&&e.status==='active'&&(e.spawnVerified===true||e.cycleConfirmed===true&&require('./treasure-events.cjs').confirmedCycle(db,e))&&Date.parse(e.expiresAt)>now&&Number.isFinite(e.position?.x)&&Number.isFinite(e.position?.z));
 const matches=[];
 for(const e of candidates){
 const s=require('./rcon-tools').findServer(db,g,e.serverId);
 if(!s||!pos.target(s)||s.map!==e.map||s.game!==e.game)continue;
 try{let p;try{p=pos.latest(db,g,s,user,now);}catch{const link=(db.playerLinks||[]).filter(l=>l.guildId===g&&l.serverId===s.id&&l.userId===user&&l.verified===true&&l.uid);if(link.length!==1)continue;const rows=(db.events||[]).filter(r=>r.guildId===g&&r.serverId===s.id&&r.source==='dayz_adm'&&r.playerUid===link[0].uid&&['position','connect','disconnect','death','kill','suicide'].includes(r.type)).reverse().sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));const r=rows[0],a=r?.actors?.find(a=>a.uid===link[0].uid);if(r?.type!=='position'||![a?.x,a?.z].every(Number.isFinite))continue;p={...a,positionAt:r.createdAt};}const age=now-Date.parse(p.positionAt);if(age>=0&&age<=120000&&Math.hypot(p.x-e.position.x,p.z-e.position.z)<=20)matches.push(e);}catch{}
 }
 if(matches.length!==1)return null;
 const e=matches[0];e.status='found';e.foundBy=user;e.foundAt=new Date(now).toISOString();e.renewalRequested=e.renewOnFound===true;return e;
}
function message(m,{loadDb,saveDb}){
 if(m.author?.bot||m.channelId!==CHANNEL||m.guildId!==String(process.env.GUILD_ID||'')||!/^trouv[ée][.!]?$/iu.test(m.content.trim()))return Promise.resolve();
 const task=queue.then(async()=>{const db=await loadDb();const e=claim(db,m.guildId,m.author.id);if(!e)return m.reply({content:'Aucun coffre actif confirmé à moins de 20 m de ta position vérifiée (moins de 2 minutes).',allowedMentions:{parse:[],repliedUser:false}});await saveDb(db);return m.channel.send({content:'🏆 Coffre trouvé sur '+e.map+' par <@'+m.author.id+'> ! Déclaration validée par proximité.',allowedMentions:{parse:[]}});});
 queue=task.catch(()=>{});return task;
}
module.exports={claim,message};

