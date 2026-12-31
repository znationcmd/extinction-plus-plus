'use strict';
const crypto=require('node:crypto');
const CHANNEL='1517230501360963676',NOTICE_MS=15*60*1000;
function eventName(b){const name=typeof b?.eventName==='string'?b.eventName.trim():'';return name.slice(0,100)||(b?.staffTreasureTest===true?'Chasse au coffre marin':null);}
const noticeKey=cleanup=>cleanup?'eventCleanupNotice':'eventRestartNotice';
const marker=(b,cleanup)=>'RSS EVENT RESTART '+String(b.id)+' '+(cleanup?'cleanup':'start');
function noticeMode(b,cleanup,now){const n=b[noticeKey(cleanup)];if(!n)return null;if(['uncertain'].includes(b.status))return 'failed';if(b.status==='rejected')return 'cancelled';const pending=cleanup?b.status==='loading':b.status==='requested';return pending?(Date.parse(n.dueAt)>now?'countdown':'waiting_safe'):'launched';}
function message(s,b,cleanup=false,{dueAt=Date.now()+NOTICE_MS,state='countdown',file}={}){
 const name=eventName(b);const details=state==='countdown'?'Redémarrage au plus tôt <t:'+Math.floor(dueAt/1000)+':R> (minimum 15 minutes). Mets ton personnage en sécurité.':state==='waiting_safe'?'Le préavis est terminé. Redémarrage en attente des conditions de sécurité.':state==='launched'?'Le redémarrage de l’événement a été lancé.':state==='failed'?'Cycle à vérifier par le staff.':'Cycle annulé avant intervention.';
 const embed={title:'🔄 Redémarrage pour événement',description:'**Événement : '+name+'**\nCarte : **'+String(s.map||s.name||'DayZ').slice(0,100)+'**\n'+(cleanup?'Nettoyage des fichiers temporaires de l’événement.':'Préparation de l’événement en jeu.')+'\n'+details,color:0xe67e22,footer:{text:marker(b,cleanup)}};
 if(file)embed.image={url:'attachment://'+file.name};return {embeds:[embed],...(file?{files:[file]}:{}),allowedMentions:{parse:[]},nonce:crypto.createHash('sha256').update(marker(b,cleanup)).digest('hex').slice(0,24),enforceNonce:true};
}
async function channel(client,s){const id=String(s.eventRestartChannelId||(String(s.guildId)===String(process.env.GUILD_ID||'')?CHANNEL:s.feedChannelId||''));if(!/^\d{15,22}$/.test(id))throw Error('Salon des redémarrages non configuré.');const ch=await client.channels.fetch(id);if(ch?.guildId!==s.guildId||!ch.isTextBased()||!ch.send)throw Error('Salon des redémarrages inaccessible.');return ch;}
async function announceDiscord(client,{s,b,cleanup,dueAt}){
 const ch=await channel(client,s);const ms=await ch.messages.fetch({limit:30}).catch(()=>null);const old=ms?.find(m=>m.author.id===client.user.id&&m.embeds.some(e=>e.footer?.text===marker(b,cleanup)));if(old)return old;
 const now=Date.now(),file=await require('./treasure-art.cjs').render({kind:'notice',map:s.map||s.name,name:eventName(b),state:'countdown',deadline:Math.max(dueAt,now+NOTICE_MS),now,frames:60});
 return ch.send(message(s,b,cleanup,{dueAt:Math.max(dueAt,now+NOTICE_MS),file}));
}
async function beforeStop({db,s,b,now,saveDb,announce,cleanup=false}){
 if(!eventName(b))return true;
 const field=noticeKey(cleanup),n=b[field],due=Date.parse(n?.dueAt),sent=Date.parse(n?.announcedAt);
 if(Number.isFinite(due)&&Number.isFinite(sent)&&due-sent>=NOTICE_MS)return now>=due;
 if(typeof announce!=='function')return false;
 try{const msg=await announce({s,b,cleanup,dueAt:now+NOTICE_MS});const at=Math.max(now,Number(msg?.createdTimestamp)||now);b[field]={announcedAt:new Date(at).toISOString(),dueAt:new Date(at+NOTICE_MS).toISOString(),messageId:msg?.id||null,channelId:msg?.channelId||msg?.channel?.id||null};b[cleanup?'eventCleanupAnnouncedAt':'eventRestartAnnouncedAt']=b[field].announcedAt;await saveDb(db);console.info('SHOP EVENT RESTART ANNOUNCED '+eventName(b)+' '+String(s.map||s.id)+' phase='+(cleanup?'cleanup':'start')+' deadline='+b[field].dueAt);}catch(e){console.warn('SHOP EVENT ANNOUNCEMENT WAITING '+String(e.message||'Indisponible').slice(0,100));return false;}
 return false;
}
module.exports={eventName,message,announceDiscord,beforeStop,noticeMode,noticeKey,channel,marker,NOTICE_MS};
