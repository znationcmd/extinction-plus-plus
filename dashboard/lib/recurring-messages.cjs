'use strict';
const {createHash,randomUUID}=require('node:crypto');
const MAX_IMAGE=3*1024*1024;
const snowflake=/^\d{15,22}$/;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function problem(message,status=400){return Object.assign(new Error(message),{status,code:message});}
function sha(v){return createHash('sha256').update(v).digest('hex');}
function imageData(value){
 if(value===null||value==='')return null;
 if(typeof value!=='string'||value.length>Math.ceil(MAX_IMAGE/3)*4+80)throw problem('Image trop volumineuse (3 Mio maximum).',413);
 const m=/^data:image\/(png|jpeg|gif|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
 if(!m)throw problem('Format image refusé : PNG, JPG, GIF ou WebP.');
 const b=Buffer.from(m[2],'base64');
 if(!b.length||b.length>MAX_IMAGE||b.toString('base64')!==m[2])throw problem('Image invalide.');
 const ok={png:b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')),jpeg:b.subarray(0,3).equals(Buffer.from('ffd8ff','hex')),gif:['GIF87a','GIF89a'].includes(b.subarray(0,6).toString()),webp:b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP'};
 if(!ok[m[1]])throw problem('Le fichier ne correspond pas au format image déclaré.');
 return 'data:image/'+m[1]+';base64,'+m[2];
}
function normalize(input,old={}){
 if(!input||typeof input!=='object'||Array.isArray(input))throw problem('Configuration invalide.');
 const name=String(input.name??'').trim(),content=String(input.content??'').trim(),channelId=String(input.channelId??'');
 if(!name||name.length>100)throw problem('Nom requis (100 caractères maximum).');
 if(!snowflake.test(channelId))throw problem('Choisis un salon Discord.');
 if(content.length>2000)throw problem('Le texte ne peut pas dépasser 2 000 caractères.');
 const intervalMinutes=Number(input.intervalMinutes);
 if(!Number.isSafeInteger(intervalMinutes)||intervalMinutes<5||intervalMinutes>525600)throw problem('Fréquence : 5 minutes à 365 jours.');
 const image=input.image===undefined?old.image_data||null:imageData(input.image);
 if(!Array.isArray(input.buttons)||input.buttons.length>5)throw problem('Maximum 5 boutons.');
 const buttons=input.buttons.map(b=>{
  const label=String(b?.label||'').trim(),url=String(b?.url||'').trim();
  let parsed;try{parsed=new URL(url)}catch{}
  if(!label||label.length>80||url.length>512||!parsed||!['https:','http:'].includes(parsed.protocol)||parsed.username||parsed.password)throw problem('Chaque bouton nécessite un nom (80 caractères) et une URL HTTP(S) valide.');
  return {label,url:parsed.href};
 });
 if(!content&&!image)throw problem('Ajoute un texte ou une image.');
 return {name,content,channelId,intervalMinutes,buttons,image,enabled:input.enabled===true,replacePrevious:input.replacePrevious===true,fingerprint:sha(JSON.stringify([channelId,content,image?sha(image):null,buttons]))};
}
function createStore(db){
 let ready;
 const q=(s,p=[])=>db.query(s,p);
 const table='rss_recurring_messages';
 const migrations='rss_recurring_migrations';
 function init(){
  if(!ready)ready=q(`CREATE TABLE IF NOT EXISTS ${table} (
   guild_id TEXT NOT NULL,id TEXT NOT NULL,name TEXT NOT NULL,channel_id TEXT NOT NULL,content TEXT NOT NULL,
   image_data TEXT,buttons JSONB NOT NULL DEFAULT '[]',interval_minutes INTEGER NOT NULL CHECK(interval_minutes BETWEEN 5 AND 525600),
   enabled BOOLEAN NOT NULL DEFAULT false,replace_previous BOOLEAN NOT NULL DEFAULT false,fingerprint TEXT NOT NULL,
   next_at TIMESTAMPTZ NOT NULL,last_attempt_at TIMESTAMPTZ,last_sent_at TIMESTAMPTZ,last_message_id TEXT,last_channel_id TEXT,
   attempt_id TEXT,status TEXT NOT NULL DEFAULT 'ready',last_error TEXT,updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
   PRIMARY KEY(guild_id,id), UNIQUE(guild_id,fingerprint)
  );
  CREATE INDEX IF NOT EXISTS ${table}_due ON ${table}(next_at) WHERE enabled;
  CREATE TABLE IF NOT EXISTS ${migrations}(guild_id TEXT PRIMARY KEY, migrated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());`).catch(e=>{ready=null;throw e;});
  return ready;
 }
 const columns='id,name,channel_id,content,(image_data IS NOT NULL) AS has_image,buttons,interval_minutes,enabled,replace_previous,next_at,last_attempt_at,last_sent_at,last_message_id,status,last_error,updated_at';
 async function list(guild){await init();return (await q(`SELECT ${columns} FROM ${table} WHERE guild_id=$1 ORDER BY name,id`,[guild])).rows;}
 async function getImage(guild,id){await init();if(!uuid.test(id))throw problem('Annonce invalide.');return (await q(`SELECT image_data FROM ${table} WHERE guild_id=$1 AND id=$2`,[guild,id])).rows[0]?.image_data||null;}
 async function save(guild,input,channels){
  await init();
  const id=input?.id||randomUUID();if(!uuid.test(id))throw problem('Annonce invalide.');
  const old=(await q(`SELECT * FROM ${table} WHERE guild_id=$1 AND id=$2`,[guild,id])).rows[0];
  const d=normalize(input,old);
  if(!channels.some(c=>String(c.id)===d.channelId&&[0,5].includes(Number(c.type))))throw problem('Salon non autorisé dans ce Discord.',403);
  if(old&&input.updatedAt!==new Date(old.updated_at).toISOString())throw problem('Annonce modifiée. Recharge la page.',409);
  if(!old&&(await q(`SELECT count(*)::int AS n FROM ${table} WHERE guild_id=$1`,[guild])).rows[0].n>=50)throw problem('Maximum 50 annonces par Discord.');
  try{
   if(old){const r=await q(`UPDATE ${table} SET name=$3,channel_id=$4,content=$5,image_data=$6,buttons=$7::jsonb,interval_minutes=$8,enabled=$9,replace_previous=$10,fingerprint=$11,
     next_at=CASE WHEN enabled<>$9 OR interval_minutes<>$8 THEN NOW()+($8*INTERVAL '1 minute') ELSE next_at END,updated_at=NOW()
     WHERE guild_id=$1 AND id=$2 AND date_trunc('milliseconds',updated_at)=$12::timestamptz AND (status<>'sending' OR last_attempt_at<NOW()-INTERVAL '5 minutes') RETURNING id`,
     [guild,id,d.name,d.channelId,d.content,d.image,JSON.stringify(d.buttons),d.intervalMinutes,d.enabled,d.replacePrevious,d.fingerprint,old.updated_at]);
    if(!r.rowCount)throw problem('Publication en cours ou modification simultanée. Réessaie.',409);
   }else await q(`INSERT INTO ${table}(guild_id,id,name,channel_id,content,image_data,buttons,interval_minutes,enabled,replace_previous,fingerprint,next_at)
     VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,NOW()+($8*INTERVAL '1 minute'))`,[guild,id,d.name,d.channelId,d.content,d.image,JSON.stringify(d.buttons),d.intervalMinutes,d.enabled,d.replacePrevious,d.fingerprint]);
  }catch(e){if(e.code==='23505')throw problem('Une annonce identique existe déjà dans ce salon.',409);throw e;}
  return id;
 }
 async function remove(guild,id){await init();if(!uuid.test(id))throw problem('Annonce invalide.');const r=await q(`DELETE FROM ${table} WHERE guild_id=$1 AND id=$2 AND (status<>'sending' OR last_attempt_at<NOW()-INTERVAL '5 minutes') RETURNING id`,[guild,id]);if(!r.rowCount)throw problem('Annonce introuvable ou publication en cours.',409);}
 async function publishNow(guild,id){
  await init();if(!uuid.test(id))throw problem('Annonce invalide.');
  const r=await q(`UPDATE ${table} SET next_at=NOW(),updated_at=NOW() WHERE guild_id=$1 AND id=$2 AND enabled AND (last_attempt_at IS NULL OR last_attempt_at < NOW()-INTERVAL '1 minute') AND (status<>'sending' OR last_attempt_at<NOW()-INTERVAL '5 minutes') RETURNING id`,[guild,id]);
  if(!r.rowCount)throw problem('Active l’annonce et attends au moins une minute entre deux publications.',409);
 }
 // Atomically reserve a cycle BEFORE calling Discord; ambiguous failures never retry the same cycle.
 async function claim(){
  await init();
  const attempt=randomUUID();
  return (await q(`WITH due AS (SELECT guild_id,id FROM ${table} WHERE enabled AND next_at<=NOW() AND (status<>'sending' OR last_attempt_at<NOW()-INTERVAL '5 minutes') ORDER BY next_at LIMIT 1 FOR UPDATE SKIP LOCKED)
    UPDATE ${table} m SET next_at=NOW()+(m.interval_minutes*INTERVAL '1 minute'),last_attempt_at=NOW(),attempt_id=$1,status='sending',last_error=NULL FROM due WHERE m.guild_id=due.guild_id AND m.id=due.id RETURNING m.*`,[attempt])).rows[0];
 }
 async function complete(row,messageId,error){
  await q(`UPDATE ${table} SET status=$4,last_error=$5,last_message_id=COALESCE($6,last_message_id),last_channel_id=CASE WHEN $6 IS NULL THEN last_channel_id ELSE channel_id END,last_sent_at=CASE WHEN $6 IS NULL THEN last_sent_at ELSE NOW() END WHERE guild_id=$1 AND id=$2 AND attempt_id=$3`,
   [row.guild_id,row.id,row.attempt_id,error?'error':'sent',error||null,messageId||null]);
 }
 // Legacy data is retained. Deterministic IDs ensure that a migration interrupted by a restart cannot duplicate entries.
 async function migrate(guild,items,{draft=false}={}){
  await init();
  if((await q(`SELECT 1 FROM ${migrations} WHERE guild_id=$1`,[guild])).rowCount)return;
  for(let i=0;i<items.length;i++){
   const item=items[i];let d;
   try{d=normalize({name:String(item.name||'Annonce importée '+(i+1)).slice(0,100),content:String(item.message||item.content||'').slice(0,2000),channelId:String(item.channelId||''),intervalMinutes:Math.max(5,Math.min(525600,Math.floor(Number(item.intervalMinutes)||60))),buttons:[],enabled:!draft&&item.enabled!==false,replacePrevious:false});}catch{continue;}
   const hash=sha(guild+':'+i+':'+d.fingerprint),id=[hash.slice(0,8),hash.slice(8,12),hash.slice(12,16),hash.slice(16,20),hash.slice(20,32)].join('-');
   const next=new Date(Math.max(Date.now()+d.intervalMinutes*60000,(Number(item.lastSentAt)||0)+d.intervalMinutes*60000));
   await q(`INSERT INTO ${table}(guild_id,id,name,channel_id,content,image_data,buttons,interval_minutes,enabled,replace_previous,fingerprint,next_at) VALUES($1,$2,$3,$4,$5,NULL,'[]',$6,$7,false,$8,$9) ON CONFLICT DO NOTHING`,[guild,id,d.name,d.channelId,d.content,d.intervalMinutes,d.enabled,d.fingerprint,next]);
  }
  await q(`INSERT INTO ${migrations}(guild_id) VALUES($1) ON CONFLICT DO NOTHING`,[guild]);
 }
 return {init,list,getImage,save,remove,publishNow,claim,complete,migrate};
}
function payload(row){
 const data= {content:row.content||'',allowedMentions:{parse:[]},components:row.buttons?.length?[{type:1,components:row.buttons.map(b=>({type:2,style:5,label:b.label,url:b.url}))}]:[]};
 if(row.image_data){const m=/^data:image\/(png|jpeg|gif|webp);base64,(.+)$/.exec(row.image_data);if(!m)throw problem('Image enregistrée invalide.');data.files=[{attachment:Buffer.from(m[2],'base64'),name:'annonce.'+(m[1]==='jpeg'?'jpg':m[1])}];}
 return data;
}
async function deliver(client,row){
 const ch=await client.channels.fetch(row.channel_id);
 if(!ch||String(ch.guildId)!==row.guild_id||![0,5].includes(ch.type)||typeof ch.send!=='function')throw problem('Salon supprimé, non autorisé ou inaccessible.');
 const data=payload(row);
 if(row.replace_previous&&row.last_message_id&&row.last_channel_id===row.channel_id){
  let old;try{old=await ch.messages.fetch(row.last_message_id);}catch(e){if(Number(e.code)!==10008)throw e;}
  if(old?.author?.id===client.user.id){return (await old.edit({...data,attachments:[]})).id;}
 }
 // Discord's nonce adds protection against transport-level retries.
 return (await ch.send({...data,nonce:sha(row.attempt_id).slice(0,24),enforceNonce:true})).id;
}
function createRunner(store){
 let busy=false;
 return async client=>{
  if(busy||!client?.isReady())return;
  busy=true;
  try{
   for(let i=0;i<10;i++){
    const row=await store.claim();if(!row)break;
    let id,error;
    try{id=await deliver(client,row);}catch(e){error=e.status===400?e.message:'Discord : publication impossible ('+String(e.code||e.name||'erreur').slice(0,50)+')';}
    await store.complete(row,id,error);
   }
  }finally{busy=false;}
 };
}
module.exports={createStore,createRunner,normalize,imageData,payload,deliver,problem,MAX_IMAGE};
