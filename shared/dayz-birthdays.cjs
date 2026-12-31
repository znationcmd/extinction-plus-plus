'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const CHANNEL='1406175328191381564';
const TITLE='🎂 ANNIVERSAIRE = RÉCOMPENSE ! 🎂';
const ART=path.join(__dirname,'../assets/birthday.webp');
const HOUR=3600000, TTL=24*HOUR;
const footer='CMD EXTINCTION DAYZ • /anniversaire liste';
const noMentions={parse:[]};
function calendar(now=new Date()){
 const parts=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',year:'numeric'}).formatToParts(now);
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return {day:+p.day,month:+p.month,year:+p.year};
}
function valid(day,month,year=2000){
 if(![day,month,year].every(Number.isInteger)||month<1||month>12||day<1||year<1900||year>9999)return false;
 const d=new Date(Date.UTC(year,month-1,day));return d.getUTCMonth()===month-1&&d.getUTCDate()===day&&d.getUTCFullYear()===year;
}
function ageAt(day,month,year,today){return today.year-year-(month>today.month||month===today.month&&day>today.day?1:0)}
function nextBirthday(row,now=new Date()){
 if(!row.enabled||!valid(row.day,row.month))return null;
 const t=calendar(now),start=Date.UTC(t.year,t.month-1,t.day);
 for(let year=t.year;year<=t.year+8;year++){if(!valid(row.day,row.month,year))continue;const stamp=Date.UTC(year,row.month-1,row.day);if(stamp<start)continue;
 const age=row.show_age&&row.birth_year!=null?year-row.birth_year:null;return {...row,stamp,days:Math.round((stamp-start)/86400000),age:age!==null&&age>=0&&age<=125?age:null};}
 return null;
}
function dueDates(now=new Date()){
 const t=calendar(now),prev=new Date(Date.UTC(t.year,t.month-1,t.day)-86400000);return [{year:prev.getUTCFullYear(),month:prev.getUTCMonth()+1,day:prev.getUTCDate(),late:true},{...t,late:false}];
}
const dateFmt=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
function listPayload(entries){return {embeds:[{title:'🎂 Anniversaires à venir sur le serveur !',color:0xc34b2b,description:entries.length?'Voici la liste des '+entries.length+' prochains membres fêtant leur anniversaire :\n\n'+entries.map(r=>'**<@'+r.user_id+'>** : '+dateFmt.format(new Date(r.stamp))+(r.age===null?'':' ('+r.age+' ans)')+' · '+(r.days===0?'aujourd’hui':r.days===1?'demain':'dans '+r.days+' jours')+' 🎉').join('\n\n'):'Aucun anniversaire actif enregistré pour le moment.',footer:{text:'Gérez votre anniversaire avec /anniversaire definir • activer • desactiver • retirer'}}],allowedMentions:noMentions};}
function panelPayload(withImage=true){const payload={embeds:[{title:TITLE,color:0xc34b2b,description:'Hey survivants 👋\n\n👉 Pour fêter vos anniversaires comme il se doit, nous vous offrons une récompense spéciale le jour J !\n\n✅ **Pour en profiter, il suffit de :**\n1️⃣ Enregistrer votre âge et votre date d’anniversaire avec **/anniversaire definir** (ou **/anniverssaire**).\n2️⃣ Attendre le jour de votre anniversaire… 🎉\n3️⃣ Recevoir votre cadeau exclusif offert par le staff ! 🏆\n\n⚠️ **Important : seuls ceux qui auront renseigné leur âge pourront bénéficier de la récompense.**\n\n🎁 Parce qu’un survivant mérite aussi de souffler ses bougies, même en pleine apocalypse… 😉\n\n📅 **/anniversaire liste** — les 10 prochains anniversaires.\n⚙️ **/anniversaire activer**, **desactiver**, **retirer** — gérer votre inscription.\n🔒 Votre âge reste privé sauf si vous autorisez son affichage.\n🕒 Les annonces d’anniversaire sont supprimées après 24 h.',image:{url:'attachment://birthday.webp'},footer:{text:footer}}],allowedMentions:noMentions};if(withImage)payload.files=[{attachment:ART,name:'birthday.webp'}];return payload;}
function commands(){
 const {SlashCommandBuilder}=require('discord.js');
 return [new SlashCommandBuilder().setName('anniversaire').setDescription('Gérer les anniversaires DayZ')
 .addSubcommand(x=>x.setName('liste').setDescription('Voir les 10 prochains anniversaires'))
 .addSubcommand(x=>x.setName('definir').setDescription('Enregistrer ou modifier ton anniversaire')
 .addIntegerOption(o=>o.setName('jour').setDescription('Jour de naissance').setRequired(true).setMinValue(1).setMaxValue(31))
 .addIntegerOption(o=>o.setName('mois').setDescription('Mois de naissance').setRequired(true).setMinValue(1).setMaxValue(12))
 .addIntegerOption(o=>o.setName('age').setDescription('Ton âge actuel, requis pour le cadeau').setMinValue(1).setMaxValue(120))
 .addIntegerOption(o=>o.setName('annee').setDescription('Année de naissance (facultative, privée)').setMinValue(1900).setMaxValue(9999))
 .addBooleanOption(o=>o.setName('afficher_age').setDescription('Autoriser l’affichage public de ton âge')))
 .addSubcommand(x=>x.setName('activer').setDescription('Réactiver tes annonces et ta présence dans la liste'))
 .addSubcommand(x=>x.setName('desactiver').setDescription('Suspendre les annonces et masquer ton anniversaire'))
 .addSubcommand(x=>x.setName('retirer').setDescription('Supprimer ton inscription')),
 new SlashCommandBuilder().setName('anniverssaire').setDescription('Enregistrer ta date et ton âge pour le cadeau anniversaire')
 .addStringOption(o=>o.setName('date').setDescription('JJ/MM/AAAA (privée)').setRequired(true).setMaxLength(10))
 .addIntegerOption(o=>o.setName('age').setDescription('Ton âge actuel').setRequired(true).setMinValue(1).setMaxValue(120))];
}
async function schema(pool){
 await pool.query('CREATE TABLE IF NOT EXISTS rss_birthdays (guild_id TEXT NOT NULL,user_id TEXT NOT NULL,day INTEGER NOT NULL,month INTEGER NOT NULL,birth_year INTEGER,enabled BOOLEAN NOT NULL DEFAULT TRUE,show_age BOOLEAN NOT NULL DEFAULT FALSE,updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),PRIMARY KEY(guild_id,user_id))');
 await pool.query('CREATE TABLE IF NOT EXISTS rss_birthday_announcements (guild_id TEXT NOT NULL,user_id TEXT NOT NULL,year INTEGER NOT NULL,channel_id TEXT NOT NULL,message_id TEXT,expires_at TIMESTAMPTZ,deleted_at TIMESTAMPTZ,PRIMARY KEY(guild_id,user_id,year))');
 await pool.query('CREATE TABLE IF NOT EXISTS rss_birthday_panels (channel_id TEXT PRIMARY KEY,message_id TEXT NOT NULL)');
}
let channel=null,pool=null,ready=null,timer=null,busy=false;
async function ensure(client,appStore){
 if(!ready)ready=(async()=>{
  channel=await client.channels.fetch(CHANNEL);if(!channel?.guildId||!channel?.send||!channel?.messages)throw Error('Salon anniversaire DayZ inaccessible');
  pool=await appStore.ready();await schema(pool);
  return channel;
 })().catch(e=>{ready=null;throw e;});
 return ready;
}
async function ensurePanel(ch,client){
 const lock=await pool.connect();try{
 await lock.query('BEGIN');await lock.query('SELECT pg_advisory_xact_lock(1406175,328191)');
 const old=(await lock.query('SELECT message_id FROM rss_birthday_panels WHERE channel_id=$1',[CHANNEL])).rows[0];
 let msg=old?await ch.messages.fetch(old.message_id).catch(e=>{if(Number(e.code)===10008)return null;throw e}):null;
 if(!msg){const recent=await ch.messages.fetch({limit:50});msg=recent.find(m=>m.author.id===client.user.id&&m.embeds.some(e=>e.title===TITLE));}
 if(msg&&msg.author.id!==client.user.id)msg=null;
 if(!msg)msg=await ch.send(panelPayload());
 else if(!msg.attachments?.some(a=>a.name==='birthday.webp')||msg.embeds[0]?.description!==panelPayload(false).embeds[0].description)msg=await msg.edit({...panelPayload(),attachments:[]});
 await lock.query('INSERT INTO rss_birthday_panels(channel_id,message_id) VALUES($1,$2) ON CONFLICT(channel_id) DO UPDATE SET message_id=EXCLUDED.message_id',[CHANNEL,msg.id]);await lock.query('COMMIT');
 console.log('RSS birthday panel ready channel='+CHANNEL+' guild='+ch.guildId+' message='+msg.id);
 }catch(e){await lock.query('ROLLBACK').catch(()=>{});throw e}finally{lock.release()}
}
async function register(client,ch){for(const cmd of commands())await ch.guild.commands.create(cmd.toJSON());console.log('RSS birthday commands registered guild='+ch.guildId+' count=2');}
async function cleanup(ch,db,now=new Date()){
 const expired=(await db.query('SELECT guild_id,user_id,year,message_id FROM rss_birthday_announcements WHERE channel_id=$1 AND message_id IS NOT NULL AND deleted_at IS NULL AND expires_at <= $2 ORDER BY expires_at LIMIT 100',[ch.id,now])).rows;
 let deleted=0;
 for(const row of expired){try{
  try{await ch.messages.delete(row.message_id)}catch(e){if(Number(e.code)!==10008)throw e}
  await db.query('UPDATE rss_birthday_announcements SET deleted_at=NOW() WHERE guild_id=$1 AND user_id=$2 AND year=$3',[row.guild_id,row.user_id,row.year]);deleted++;
 }catch(e){console.warn('RSS birthday cleanup retry',e.code||e.name)}}
 return deleted;
}
function greeting(row,occ){return {embeds:[{title:occ.late?'🎂 JOYEUX ANNIVERSAIRE EN RETARD !':'🎂 JOYEUX ANNIVERSAIRE !',description:'Toute la communauté **CMD EXTINCTION DAYZ** souhaite un excellent anniversaire à <@'+row.user_id+'> ! 🎉\n\n'+(row.birth_year!=null?'🎁 Le staff est invité à vérifier et remettre ton cadeau exclusif !':'🎁 Pour recevoir ton cadeau, pense à renseigner ton âge avec /anniversaire definir.')+'\n\nMême en pleine apocalypse, un survivant mérite de souffler ses bougies ! 😉',color:0xc34b2b,footer:{text:'Annonce supprimée automatiquement après 24 h'}}],content:'🎉 <@'+row.user_id+'>',allowedMentions:{parse:[],users:[row.user_id]}}}
async function announceOne(ch,db,row,occ,now){
 const conn=await db.connect();try{
 await conn.query('BEGIN');
 const claimed=await conn.query('INSERT INTO rss_birthday_announcements(guild_id,user_id,year,channel_id) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING user_id',[ch.guildId,row.user_id,occ.year,ch.id]);
 if(!claimed.rows.length){await conn.query('COMMIT');return false}
 const key=ch.guildId+':'+row.user_id+':'+occ.year;
 const msg=await ch.send({...greeting(row,occ),nonce:createHash('sha256').update(key).digest('hex').slice(0,24),enforceNonce:true});
 await conn.query('UPDATE rss_birthday_announcements SET message_id=$4,expires_at=$5 WHERE guild_id=$1 AND user_id=$2 AND year=$3',[ch.guildId,row.user_id,occ.year,msg.id,new Date(now.getTime()+TTL)]);
 await conn.query('COMMIT');return true;
 }catch(e){await conn.query('ROLLBACK').catch(()=>{});throw e}finally{conn.release()}
}
async function tick(client,appStore,now=new Date()){
 if(busy)return;busy=true;
 try{const ch=await ensure(client,appStore),deleted=await cleanup(ch,pool,now);let sent=0,failed=0;
 const rows=(await pool.query('SELECT * FROM rss_birthdays WHERE guild_id=$1 AND enabled=TRUE',[ch.guildId])).rows;
 for(const occ of dueDates(now))for(const row of rows){if(row.day!==occ.day||row.month!==occ.month)continue;
 try{if(await announceOne(ch,pool,row,occ,now))sent++}catch(e){failed++;console.warn('RSS birthday announcement retry',e.code||e.name)}}
 console.log('RSS birthday check registered='+rows.length+' sent='+sent+' deleted='+deleted+' failed='+failed);
 }catch(e){console.warn('RSS birthday check',e.code||e.message)}finally{busy=false}
}
function start(client,appStore){
 const init=()=>ensure(client,appStore).then(async ch=>{await register(client,ch);await ensurePanel(ch,client);await tick(client,appStore)}).catch(e=>{console.warn('RSS birthday setup retry',e.code||e.message);setTimeout(init,60000).unref()});
 void init();if(timer)clearInterval(timer);timer=setInterval(()=>void tick(client,appStore),60000);timer.unref();
}
async function handle(i,client,appStore){
 if(!i.isChatInputCommand()||!['anniversaire','anniverssaire'].includes(i.commandName))return false;
 const action=i.commandName==='anniverssaire'?'definir':i.options.getSubcommand();
 if(i.channelId!==CHANNEL){await i.reply({content:'Utilise cette commande dans <#'+CHANNEL+'>.',flags:64});return true}
 await i.deferReply(action==='liste'?{}:{flags:64});
 try{
 const ch=await ensure(client,appStore);if(i.guildId!==ch.guildId)throw Error('Discord incorrect');
 const g=ch.guildId,u=i.user.id;
 if(action==='liste'){
 const rows=(await pool.query('SELECT * FROM rss_birthdays WHERE guild_id=$1 AND enabled=TRUE',[g])).rows;
 const entries=rows.map(r=>nextBirthday(r)).filter(Boolean).sort((a,b)=>a.stamp-b.stamp||a.user_id.localeCompare(b.user_id));const list=[];
 for(const r of entries){try{await ch.guild.members.fetch(r.user_id)}catch(e){if(Number(e.code)===10007)continue}list.push(r);if(list.length===10)break}
 await i.editReply(listPayload(list));return true;
 }
 if(action==='retirer'){await pool.query('DELETE FROM rss_birthdays WHERE guild_id=$1 AND user_id=$2',[g,u]);await i.editReply('✅ Ton anniversaire a été retiré.');return true}
 if(action==='activer'||action==='desactiver'){const res=await pool.query('UPDATE rss_birthdays SET enabled=$3,updated_at=NOW() WHERE guild_id=$1 AND user_id=$2',[g,u,action==='activer']);await i.editReply(!res.rowCount?'Enregistre d’abord ton anniversaire avec /anniversaire definir.':action==='activer'?'✅ Tes annonces sont activées.':'✅ Tes annonces sont désactivées.');if(action==='activer')void tick(client,appStore);return true;}
 const legacy=i.commandName==='anniverssaire';let day,month,year,age,showAge=null;
 if(legacy){const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(i.options.getString('date'));if(!m){await i.editReply('❌ Utilise le format JJ/MM/AAAA.');return true}day=+m[1];month=+m[2];year=+m[3];age=i.options.getInteger('age')}
 else{day=i.options.getInteger('jour');month=i.options.getInteger('mois');year=i.options.getInteger('annee');age=i.options.getInteger('age');showAge=i.options.getBoolean('afficher_age')}
 const today=calendar();if(year==null&&age!=null)year=today.year-age-(month>today.month||month===today.month&&day>today.day?1:0);
 if(!valid(day,month,year??2000)||year!=null&&(ageAt(day,month,year,today)<1||ageAt(day,month,year,today)>120||age!=null&&ageAt(day,month,year,today)!==age)){await i.editReply('❌ Date ou âge incorrect.');return true;}
 if(showAge===true&&year==null){const old=(await pool.query('SELECT day,month,birth_year FROM rss_birthdays WHERE guild_id=$1 AND user_id=$2',[g,u])).rows[0];if(!old||old.day!==day||old.month!==month||old.birth_year==null){await i.editReply('Renseigne ton âge pour pouvoir l’afficher.');return true}}
 const saved=await pool.query('INSERT INTO rss_birthdays(guild_id,user_id,day,month,birth_year,show_age) VALUES($1,$2,$3,$4,$5,COALESCE($6::boolean,FALSE)) ON CONFLICT(guild_id,user_id) DO UPDATE SET day=EXCLUDED.day,month=EXCLUDED.month,birth_year=COALESCE(EXCLUDED.birth_year,CASE WHEN rss_birthdays.day=EXCLUDED.day AND rss_birthdays.month=EXCLUDED.month THEN rss_birthdays.birth_year END),enabled=TRUE,show_age=COALESCE($6::boolean,rss_birthdays.show_age),updated_at=NOW() RETURNING birth_year',[g,u,day,month,year,showAge]);
 await i.editReply('🎂 Anniversaire enregistré : **'+String(day).padStart(2,'0')+'/'+String(month).padStart(2,'0')+'**. '+(saved.rows[0].birth_year!=null?'Ton âge est renseigné pour le cadeau.':'Renseigne aussi ton âge pour bénéficier du cadeau.')+' Le staff valide la récompense.');void tick(client,appStore);
 }catch(e){console.warn('RSS birthday command',e.code||e.name);await i.editReply('❌ Impossible de traiter la demande. Réessaie plus tard.')}
 return true;
}
module.exports={start,handle,calendar,valid,ageAt,nextBirthday,dueDates,listPayload,panelPayload,greeting,cleanup,announceOne,TTL};
