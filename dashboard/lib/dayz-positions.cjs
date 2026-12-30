'use strict';
const targets=[{key:'nasdara',ip:'95.156.224.175',port:10800,serviceId:'20127649'},{key:'sakhal',ip:'95.156.250.108',port:11900,serviceId:'20210143'}];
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
module.exports={targets,ttl,target,key,latest,choose};
