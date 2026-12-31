'use strict';
const {randomUUID}=require('node:crypto');
const PREFIX='cmd-recruit:v1:';
const NONE={parse:[],repliedUser:false};
const VIEW=1n<<10n, SEND=1n<<11n, HISTORY=1n<<16n, EMBED=1n<<14n, ADMIN=8n, MANAGE=1n<<5n;
const QUESTIONS=game=>[
 {label:'Parmi ces activités, lesquelles connaissez-vous le mieux (PvE/PvP/RP/extraction shooters) ?',long:true},
 {label:'Êtes-vous majeur ?'},
 {label:'Quelles sont vos disponibilités hebdomadaires ?',long:true},
 {label:'Êtes-vous en mesure d’acheter les DLC si nécessaire ?',yes:true},
 {label:'Êtes-vous d’accord pour recevoir des consignes concernant l’organisation du serveur ?',yes:true},
 {label:'Nombre d’heures jouées sur '+game},
 {label:'Pseudo en jeu'},
 {label:'Pseudo Discord'}
];
const statuses={draft:'Brouillon',queued:'En attente de transmission',submitted:'À examiner',interview:'Entretien demandé',accepted:'Acceptée',refused:'Refusée',cancelled:'Annulée'};
const button=(id,label,style=1,disabled=false)=>({type:2,custom_id:id,label,style,disabled});
const row=(...components)=>({type:1,components});
const clip=(v,n)=>String(v??'').slice(0,n);
const safeAnswer=v=>clip(String(v??'').replace(/[\\*_~`|>]/g,'\\$&'),1000)||'—';
const isId=v=>/^[0-9]{15,22}$/.test(String(v||''));
const isUuid=v=>/^[a-f0-9-]{36}$/.test(String(v||''));
const isStaff=(i,ch)=>Boolean(i.guildId===ch.guildId && i.channelId===ch.id && (
 i.guild?.ownerId===i.user.id || i.memberPermissions?.has(ADMIN) || i.memberPermissions?.has(MANAGE) ||
 (ch.permissionsFor(i.member)?.has(VIEW) && ch.permissionsFor(i.member)?.has(SEND) &&
  i.member?.roles?.cache?.some(r=>/^(fondateur|founder|superviseur|supervisor|admin|administrateur|administrator|staff)$/i.test(String(r.name).trim())))
));
function createRecruitment({key,game,publicId,staffId,query}){
 if(!['dayz','ark'].includes(key)||!isId(publicId)||!isId(staffId)||publicId===staffId)throw Error('Configuration recrutement invalide');
 const questions=QUESTIONS(game),base=PREFIX+key+':',brand='CMD EXTINCTION '+game;
 let timer=null,initPromise=null,active=false;
 const q=(sql,args=[])=>query(sql,args);
 const one=async(sql,args)=>((await q(sql,args)).rows||[])[0];
 const init=()=>initPromise??(initPromise=q(`
 CREATE TABLE IF NOT EXISTS cmd_recruitment_applications(
 id text PRIMARY KEY, game text NOT NULL, guild_id text NOT NULL, user_id text NOT NULL,
 username text NOT NULL, answers jsonb NOT NULL DEFAULT '[]', step integer NOT NULL DEFAULT 0,
 status text NOT NULL DEFAULT 'draft', staff_message_id text, lease_until timestamptz,
 reviewer_id text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
 CREATE UNIQUE INDEX IF NOT EXISTS cmd_recruitment_active_candidate
 ON cmd_recruitment_applications(game,guild_id,user_id)
 WHERE status IN ('draft','queued','submitted','interview');
 CREATE TABLE IF NOT EXISTS cmd_recruitment_panels(
 game text PRIMARY KEY, guild_id text NOT NULL, channel_id text NOT NULL,
 message_id text, lease_until timestamptz);
 `).catch(e=>{initPromise=null;throw e}));
 async function fetchChannel(client,id,guildId,privateOnly){
  const ch=await client.channels.fetch(id);
  if(!ch?.guild||!ch.isTextBased?.()||ch.isThread?.()||typeof ch.send!=='function'||(guildId&&ch.guildId!==guildId))throw Error('Salon de recrutement incorrect');
  if(privateOnly&&ch.permissionsFor(ch.guild.roles.everyone)?.has(VIEW)!==false)throw Error('Le salon staff doit être privé');
  const me=ch.guild.members.me||await ch.guild.members.fetchMe();
  const perms=ch.permissionsFor(me);
  if(!perms?.has(VIEW)||!perms.has(SEND)||!perms.has(HISTORY)||!perms.has(EMBED))throw Error('Permissions Discord insuffisantes pour le recrutement');
  return ch;
 }
 const getApp=id=>one('SELECT * FROM cmd_recruitment_applications WHERE game=$1 AND id=$2',[key,id]);
 const panelPayload=()=>({embeds:[{color:key==='ark'?0x8e44ad:0x3892b9,title:'🛡️ RECRUTEMENT ADMINISTRATEURS — '+brand,
 description:'Tu souhaites rejoindre notre équipe ? Clique sur **Postuler administrateur** pour répondre à huit questions en privé. Réponds avec sincérité et précision. Ta candidature sera transmise uniquement au staff autorisé, qui pourra te contacter pour un entretien. Une acceptation ouvre une période de test, sans garantir une intégration définitive.',
 footer:{text:brand+' • Recrutement'}}],components:[row(button(base+'start','Postuler administrateur'))],allowedMentions:NONE});
 const hasPanel=m=>m?.author?.id&&m.components?.some(r=>r.components?.some(b=>b.customId===base+'start'));
 async function ensurePanel(client){
  await init();
  const pub=await fetchChannel(client,publicId,null,false);
  await fetchChannel(client,staffId,pub.guildId,true);
  const p=await one(`INSERT INTO cmd_recruitment_panels(game,guild_id,channel_id,lease_until)
  VALUES($1,$2,$3,now()+interval '2 minutes')
  ON CONFLICT(game) DO UPDATE SET lease_until=now()+interval '2 minutes'
  WHERE cmd_recruitment_panels.guild_id=$2 AND cmd_recruitment_panels.channel_id=$3
  AND (cmd_recruitment_panels.lease_until IS NULL OR cmd_recruitment_panels.lease_until<now()) RETURNING *`,[key,pub.guildId,pub.id]);
  if(!p)return;
  try{
   let existing;
   if(p.message_id){try{existing=await pub.messages.fetch(p.message_id)}catch(e){if(e.code!==10008)throw e}}
   if(existing&&(!hasPanel(existing)||existing.author.id!==client.user.id))existing=null;
   if(!existing){const history=await pub.messages.fetch({limit:100});existing=history.find(m=>m.author.id===client.user.id&&hasPanel(m))}
   if(!existing)existing=await pub.send(panelPayload());
   await q('UPDATE cmd_recruitment_panels SET message_id=$2,lease_until=NULL WHERE game=$1',[key,existing.id]);
   console.info('CMD RECRUITMENT '+key+' PANEL OK channel='+pub.id+' message='+existing.id);
  }catch(e){await q('UPDATE cmd_recruitment_panels SET lease_until=NULL WHERE game=$1',[key]).catch(()=>{});throw e}
 }
 function dmPayload(a){
  const step=Number(a.step);
  if(a.status!=='draft')return {content:'Ta candidature '+brand+' : **'+(statuses[a.status]||a.status)+'**.',embeds:[],components:[],allowedMentions:NONE};
  if(step>=questions.length)return {content:'**Questionnaire terminé !** Tu peux envoyer ta candidature au staff de '+brand+'. Tes réponses restent privées.',embeds:[],components:[row(button(base+'submit:'+a.id,'Envoyer ma candidature',3),button(base+'cancel:'+a.id,'Annuler',4))],allowedMentions:NONE};
  const item=questions[step],suffix=a.id+':'+step;
  const controls=item.yes?[button(base+'yes:'+suffix,'Oui',3),button(base+'no:'+suffix,'Non',4)]:[button(base+'answer:'+suffix,'Répondre')];
  return {content:null,embeds:[{color:key==='ark'?0x8e44ad:0x3892b9,title:'Candidature '+brand,description:'**Question '+(step+1)+'/'+questions.length+'**\n'+item.label,footer:{text:'Tes réponses seront transmises au staff privé uniquement.'}}],components:[row(...controls,button(base+'cancel:'+a.id,'Annuler',2))],allowedMentions:NONE};
 }
 const staffPayload=a=>({embeds:[{color:a.status==='accepted'?0x2ecc71:a.status==='refused'?0xe74c3c:a.status==='interview'?0xf1c40f:0x5865f2,title:'📋 Candidature administrateur — '+brand,
 description:'Candidat : <@'+a.user_id+'> ('+clip(a.username,80)+')\nStatut : **'+(statuses[a.status]||a.status)+'**'+(a.reviewer_id?'\nDécision : <@'+a.reviewer_id+'>':''),
 fields:questions.map((v,i)=>({name:clip((i+1)+'. '+v.label,256),value:safeAnswer(a.answers?.[i])})),footer:{text:'Candidature '+a.id}}],
 components:['queued','submitted','interview'].includes(a.status)?[row(button(base+'accept:'+a.id,'Accepter',3),button(base+'refuse:'+a.id,'Refuser',4),button(base+'interview:'+a.id,'Convoquer à un entretien',1,a.status==='interview'))]:[],allowedMentions:NONE});
 async function deliver(id,client){
  const a=await one(`UPDATE cmd_recruitment_applications SET lease_until=now()+interval '2 minutes'
  WHERE game=$1 AND id=$2 AND status='queued' AND (lease_until IS NULL OR lease_until<now()) RETURNING *`,[key,id]);
  if(!a)return getApp(id);
  try{
   const ch=await fetchChannel(client,staffId,a.guild_id,true);
   const hist=await ch.messages.fetch({limit:100});
   const prev=hist.find(m=>m.author.id===client.user.id&&m.embeds?.some(e=>e.footer?.text==='Candidature '+id));
   const delivered=prev||await ch.send(staffPayload({...a,status:'submitted'}));
   const result=await one(`UPDATE cmd_recruitment_applications SET status='submitted',staff_message_id=$3,lease_until=NULL,updated_at=now() WHERE game=$1 AND id=$2 AND status='queued' RETURNING *`,[key,id,delivered.id]);
   console.info('CMD RECRUITMENT '+key+' STAFF DELIVERY OK message='+delivered.id);
   return result||getApp(id);
  }catch(e){await q('UPDATE cmd_recruitment_applications SET lease_until=NULL WHERE game=$1 AND id=$2 AND status=\'queued\'',[key,id]).catch(()=>{});throw e}
 }
 async function startApplication(i,client){
  await i.deferReply({ephemeral:true});await init();
  if(i.channelId!==publicId||!i.guildId)return i.editReply('Ce bouton n’est pas disponible dans ce salon.');
  await fetchChannel(client,staffId,i.guildId,true);
  let a=await one(`SELECT * FROM cmd_recruitment_applications WHERE game=$1 AND guild_id=$2 AND user_id=$3 AND status IN ('draft','queued','submitted','interview') LIMIT 1`,[key,i.guildId,i.user.id]);
  if(!a){
   a=await one(`INSERT INTO cmd_recruitment_applications(id,game,guild_id,user_id,username) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING *`,[randomUUID(),key,i.guildId,i.user.id,clip(i.user.username,80)]);
   if(!a)a=await one(`SELECT * FROM cmd_recruitment_applications WHERE game=$1 AND guild_id=$2 AND user_id=$3 AND status IN ('draft','queued','submitted','interview') LIMIT 1`,[key,i.guildId,i.user.id]);
  }
  if(!a)return i.editReply('Impossible d’ouvrir ta candidature. Réessaie.');
  if(a.status!=='draft')return i.editReply('Tu as déjà une candidature '+statuses[a.status].toLowerCase()+'.');
  try{await i.user.send(dmPayload(a));return i.editReply('✅ Questionnaire envoyé dans tes messages privés. Tu peux reprendre en cliquant à nouveau ici.')}
  catch{return i.editReply('Impossible de t’envoyer un message privé. Autorise les MP de ce serveur, puis clique à nouveau sur Postuler.')}
 }
 async function decision(i,client,action,id){
  await i.deferReply({ephemeral:true});await init();
  const a=await getApp(id);
  if(!a||i.guildId!==a.guild_id||i.channelId!==staffId||i.message?.id!==a.staff_message_id)return i.editReply('Candidature introuvable.');
  const staff=await fetchChannel(client,staffId,a.guild_id,true);
  if(!isStaff(i,staff))return i.editReply('Réservé aux administrateurs et au staff autorisé.');
  const next={accept:'accepted',refuse:'refused',interview:'interview'}[action];
  const updated=await one(`UPDATE cmd_recruitment_applications SET status=$3,reviewer_id=$4,updated_at=now()
   WHERE game=$1 AND id=$2 AND status IN ('submitted','interview') AND status<>$3 RETURNING *`,[key,id,next,i.user.id]);
  if(!updated)return i.editReply('Cette candidature a déjà été traitée.');
  let messageUpdated=true;try{await i.message.edit(staffPayload(updated))}catch{messageUpdated=false}
  const notices={accepted:'Ta candidature a été acceptée pour une période de test. Le staff te contactera pour la suite.',refused:'Ta candidature n’a pas été retenue. Merci pour ton intérêt.',interview:'Le staff souhaite te convoquer à un entretien vocal. Contacte l’équipe pour convenir d’un créneau.'};
  let notified=true;try{const u=await client.users.fetch(updated.user_id);await u.send({content:'**'+brand+' — Recrutement**\n'+notices[next],allowedMentions:NONE})}catch{notified=false}
  return i.editReply('✅ Décision enregistrée.'+(messageUpdated?'':' Impossible de mettre à jour le message staff.')+(notified?' Candidat informé en privé.':' Le candidat bloque ses MP ; préviens-le autrement.'));
 }
 async function handle(i,client){
  if(!String(i.customId||'').startsWith(base)||!(i.isButton?.()||i.isModalSubmit?.()))return false;
  const [action,id,stepRaw]=i.customId.slice(base.length).split(':');
  try{
   if(action==='start'){if(!i.isButton())return true;await startApplication(i,client);return true}
   if(!isUuid(id)){await i.reply({content:'Candidature invalide.',...(i.guildId?{ephemeral:true}:{})});return true}
   if(['accept','refuse','interview'].includes(action)){if(!i.isButton()||!i.guildId)return true;await decision(i,client,action,id);return true}
   if(i.guildId){await i.reply({content:'Ce questionnaire se remplit en message privé.',ephemeral:true});return true}
   if(action==='answer'&&i.isButton()){
    // Redisplaying a modal is fast; validated again atomically on submission.
    const step=Number(stepRaw),item=questions[step];
    if(!item||item.yes){await i.reply({content:'Question invalide.'});return true}
    await i.showModal({custom_id:base+'save:'+id+':'+step,title:'Réponse '+(step+1)+'/'+questions.length,
     components:[row({type:4,custom_id:'answer',style:item.long?2:1,label:'Ta réponse',required:true,max_length:450})]});
    return true;
   }
   await i.deferUpdate();await init();
   const a=await getApp(id);
   if(!a||a.user_id!==i.user.id){await i.followUp({content:'Cette candidature ne t’appartient pas.'});return true}
   if(a.status!=='draft'){await i.editReply(dmPayload(a));return true}
   if(action==='cancel'){
    const cancelled=await one(`UPDATE cmd_recruitment_applications SET status='cancelled',answers='[]',updated_at=now() WHERE game=$1 AND id=$2 AND user_id=$3 AND status='draft' RETURNING *`,[key,id,i.user.id]);
    await i.editReply(dmPayload(cancelled||await getApp(id)));return true;
   }
   if(action==='submit'){
    if(a.step!==questions.length){await i.editReply(dmPayload(a));return true}
    const queued=await one(`UPDATE cmd_recruitment_applications SET status='queued',updated_at=now() WHERE game=$1 AND id=$2 AND user_id=$3 AND status='draft' AND step=$4 RETURNING *`,[key,id,i.user.id,questions.length]);
    if(!queued){await i.editReply(dmPayload(await getApp(id)));return true}
    try{const sent=await deliver(id,client);await i.editReply(dmPayload(sent||queued))}catch(e){console.warn('CMD RECRUITMENT '+key+' delivery pending',e.code||e.message);await i.editReply(dmPayload(queued))}
    return true;
   }
   const step=Number(stepRaw),item=questions[step];
   const valid=Number.isInteger(step)&&item&&(action==='save'&&!item.yes&&i.isModalSubmit()||['yes','no'].includes(action)&&item.yes&&i.isButton());
   if(!valid){await i.editReply(dmPayload(a));return true}
   const value=action==='yes'?'Oui':action==='no'?'Non':clip(i.fields.getTextInputValue('answer').trim(),450);
   if(!value){await i.followUp({content:'Réponse obligatoire. Clique à nouveau sur Répondre.'});return true}
   const updated=await one(`UPDATE cmd_recruitment_applications SET answers=answers||$5::jsonb,step=step+1,updated_at=now()
    WHERE game=$1 AND id=$2 AND user_id=$3 AND status='draft' AND step=$4 RETURNING *`,[key,id,i.user.id,step,JSON.stringify([value])]);
   await i.editReply(dmPayload(updated||await getApp(id)));return true;
  }catch(e){
   console.warn('CMD RECRUITMENT '+key+' interaction failed',e.code||e.message);
   const content='Le recrutement est temporairement indisponible. Réessaie dans quelques instants.';
   try{if(i.deferred&&i.guildId)await i.editReply(content);else if(i.deferred||i.replied)await i.followUp({content,...(i.guildId?{ephemeral:true}:{})});else await i.reply({content,...(i.guildId?{ephemeral:true}:{})})}catch{}
   return true;
  }
 }
 async function tick(client,ensure=false){
  if(active||!client.isReady())return;active=true;
  try{
   await init();
   if(ensure)await ensurePanel(client).catch(e=>console.warn('CMD RECRUITMENT '+key+' PANEL FAILED',e.code||e.message));
   const pending=(await q(`SELECT id FROM cmd_recruitment_applications WHERE game=$1 AND status='queued' AND (lease_until IS NULL OR lease_until<now()) ORDER BY created_at LIMIT 10`,[key])).rows;
   for(const a of pending){try{await deliver(a.id,client)}catch(e){console.warn('CMD RECRUITMENT '+key+' queued retry',e.code||e.message)}}
  }finally{active=false}
 }
 function start(client){clearInterval(timer);let count=0;void tick(client,true).catch(e=>console.warn('CMD RECRUITMENT '+key+' startup',e.code||e.message));timer=setInterval(()=>tick(client,++count%10===0).catch(e=>console.warn('CMD RECRUITMENT '+key+' retry',e.code||e.message)),60_000);timer.unref()}
 function stop(){clearInterval(timer)}
 return {handle,start,stop,ensurePanel,init,deliver,dmPayload,staffPayload,panelPayload,questions};
}
module.exports={createRecruitment,QUESTIONS,isStaff};
