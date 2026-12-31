'use strict';
const crypto=require('node:crypto');
const CHANNEL='1517230501360963676',NOTICE_MS=30000;
function eventName(b){const name=typeof b?.eventName==='string'?b.eventName.trim():'';return name.slice(0,100)||(b?.staffTreasureTest===true?'Chasse au coffre marin':null);}
function message(s,b,cleanup=false){const name=eventName(b);return {embeds:[{title:'🔄 Redémarrage pour événement',description:'**Événement : '+name+'**\nCarte : **'+String(s.map||s.name||'DayZ').slice(0,100)+'**\n'+(cleanup?'Nettoyage des fichiers temporaires de l’événement.':'Préparation de l’événement en jeu.')+'\nRedémarrage dans au moins 30 secondes, dès que les conditions de sécurité sont confirmées.',color:0xe67e22}],allowedMentions:{parse:[]},nonce:crypto.createHash('sha256').update(String(b.id)+':'+(cleanup?'cleanup':'start')).digest('hex').slice(0,24),enforceNonce:true};}
async function announceDiscord(client,{s,b,cleanup}){
 const channelId=String(s.eventRestartChannelId||(String(s.guildId)===String(process.env.GUILD_ID||'')?CHANNEL:s.feedChannelId||''));
 if(!/^\d{15,22}$/.test(channelId))throw Error('Salon des redémarrages non configuré.');
 const ch=await client.channels.fetch(channelId);if(ch?.guildId!==s.guildId||!ch.isTextBased()||!ch.send)throw Error('Salon des redémarrages inaccessible.');
 return ch.send(message(s,b,cleanup));
}
async function beforeStop({db,s,b,now,saveDb,announce,cleanup=false}){
 if(!eventName(b))return true;
 const field=cleanup?'eventCleanupAnnouncedAt':'eventRestartAnnouncedAt';
 if(Number.isFinite(Date.parse(b[field])))return now-Date.parse(b[field])>=NOTICE_MS;
 if(typeof announce!=='function')return false;
 try{await announce({s,b,cleanup});b[field]=new Date(now).toISOString();await saveDb(db);console.info('SHOP EVENT RESTART ANNOUNCED '+eventName(b)+' '+String(s.map||s.id)+' phase='+(cleanup?'cleanup':'start'));}catch(e){console.warn('SHOP EVENT ANNOUNCEMENT WAITING '+String(e.message||'Indisponible').slice(0,100));return false;}
 return false;
}
module.exports={eventName,message,announceDiscord,beforeStop,NOTICE_MS};
