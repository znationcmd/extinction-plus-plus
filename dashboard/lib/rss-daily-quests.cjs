'use strict';
const crypto = require('node:crypto');
const economy = require('./economy.cjs');
const CHANNEL_ID = '1418328070879973396';
const REWARD = 5000;
const CATEGORIES = ['exploration','chasse','survie'];
const DAY_MS = 86400000;
function dayKey(now=Date.now()){return new Date(now).toISOString().slice(0,10);}
function ensure(db){db.rssDailyQuests ||= [];return db.rssDailyQuests;}
function assign(db,{guildId,userId,serverId,map,category,now=Date.now(),objectives}){
 if(!/^\d{15,22}$/.test(guildId)||!/^\d{15,22}$/.test(userId))throw Error('Identifiant Discord invalide');
 if(!CATEGORIES.includes(category))throw Error('Catégorie de quête invalide');
 if(!serverId||!map)throw Error('Serveur et carte requis');
 const today=dayKey(now), entries=ensure(db);
 if(entries.some(q=>q.guildId===guildId&&q.userId===userId&&q.day===today))throw Error('Une seule quête par joueur et par jour');
 if(!Array.isArray(objectives)||objectives.length===0||objectives.some(o=>typeof o!=='string'||!o.trim()))throw Error('Objectifs requis');
 const q={id:crypto.randomUUID(),guildId,userId,serverId,map,category,day:today,objectives,proofs:[],status:'active',reward:REWARD,createdAt:new Date(now).toISOString()};
 entries.push(q);return q;
}
function submitProof(db,{guildId,userId,questId,objectiveIndex,attachmentUrl,now=Date.now()}){
 const q=ensure(db).find(q=>q.id===questId&&q.guildId===guildId&&q.userId===userId);
 if(!q||q.status!=='active')throw Error('Quête active introuvable');
 if(!Number.isInteger(objectiveIndex)||objectiveIndex<0||objectiveIndex>=q.objectives.length)throw Error('Objectif invalide');
 const url=new URL(attachmentUrl);
 if(url.protocol!=='https:'||!['cdn.discordapp.com','media.discordapp.net'].includes(url.hostname))throw Error('Capture Discord HTTPS requise');
 if(q.proofs.some(p=>p.objectiveIndex===objectiveIndex&&p.status==='approved'))throw Error('Objectif déjà validé');
 const proof={id:crypto.randomUUID(),objectiveIndex,attachmentUrl:url.toString(),status:'pending',submittedAt:new Date(now).toISOString()};
 q.proofs.push(proof);return proof;
}
function review(db,{guildId,questId,proofId,approved,reviewerId,now=Date.now()}){
 const q=ensure(db).find(q=>q.id===questId&&q.guildId===guildId);
 if(!q||q.status!=='active')throw Error('Quête active introuvable');
 const p=q.proofs.find(p=>p.id===proofId&&p.status==='pending');
 if(!p)throw Error('Preuve en attente introuvable');
 p.status=approved?'approved':'rejected';p.reviewedBy=reviewerId;p.reviewedAt=new Date(now).toISOString();
 const complete=q.objectives.every((_,i)=>q.proofs.some(p=>p.objectiveIndex===i&&p.status==='approved'));
 if(complete){
   if(q.rewardedAt)throw Error('Récompense déjà attribuée');
   economy.credit(db,guildId,q.userId,q.reward,'Quête quotidienne '+q.id);
   q.rewardedAt=new Date(now).toISOString();q.status='completed';
 }
 return {quest:q,proof:p,complete};
}
module.exports={CHANNEL_ID,REWARD,CATEGORIES,dayKey,assign,submitProof,review};
