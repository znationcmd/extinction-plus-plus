const battlepass = require('./dashboard/lib/battlepass.cjs');
const fs = require('fs');
const path = require('path');
const { Rcon } = require('rcon-client');
const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ChannelType,
  PermissionFlagsBits,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} = require('discord.js');

const config = require('./config');
const { getGuildTheme, hexToInt } = require('./theme-helper');
const nitradoApi = require('./shared/nitrado-api');
const rconTools = require('./shared/rcon-tools');
const secureStore = require('./shared/secure-store');

function isHttpUrl(value) {
  return typeof value === 'string' && (value.startsWith('http://') || value.startsWith('https://'));
}

const communityEvents = require('./lib/community-member-events');
const finiacCheck = require('./lib/finiac-check');
const client = new Client({ intents: [GatewayIntentBits.Guilds,GatewayIntentBits.GuildMessages,GatewayIntentBits.DirectMessages,GatewayIntentBits.GuildMembers],partials:[require('discord.js').Partials.Channel,require('discord.js').Partials.Message,require('discord.js').Partials.GuildMember] });
require('./lib/community-audit').start(client,'dayz');
client.on('messageCreate',message=>communityEvents.onInterpolMessage(message,'dayz').catch(console.error));
client.on('guildMemberAdd',member=>communityEvents.onJoin(member,'dayz',finiacCheck.check).catch(console.error));
client.on('guildMemberRemove',member=>communityEvents.onLeave(member,'dayz').catch(console.error));
client.once('clientReady',()=>{publishOfficialPortal(client).catch(e=>console.warn('OFFICIAL PORTAL '+e.message));communityEvents.selfTest(client,'dayz').catch(e=>console.warn('community test:',e.message));communityEvents.backfillInterpol(client,'dayz').catch(e=>console.warn('INTERPOL backfill:',e.message));});
const dbPath = path.resolve(__dirname, config.DATABASE_PATH || '../shared/database.json');

const appStore = require('./dashboard/lib/app-store.cjs');
const recruitment = require('./shared/recruitment.cjs').createRecruitment({key:'dayz',game:'DAYZ',publicId:'1501507710116429854',staffId:'1588299616930103306',roleId:'1413542403163426898',announceId:'1482992521809362975',query:async(sql,args)=>(await appStore.ready()).query(sql,args)});
process.env.APP_STORE_SEED = 'bot';
// Retention is isolated from Discord publication and existing application state.
let stopTemporaryLogs;
client.once('clientReady',async()=>{try{const pool=await appStore.ready();const logs=new (require('./lib/cmd-temporary-logs').TemporaryLogs)(pool);await logs.init();stopTemporaryLogs=logs.start(e=>console.warn('Temporary log retention:',e.code||e.name));}catch(e){console.warn('Temporary log retention unavailable:',e.code||e.name);}});
let stopDeliveryRecovery;
client.once('clientReady',async()=>{try{stopDeliveryRecovery=await require('./lib/cmd-delivery-recovery').startDeliveryRecovery(await appStore.ready(),{onError:e=>console.warn('Delivery recovery:',e.code||e.name)});}catch(e){console.warn('Delivery recovery unavailable:',e.code||e.name);}});
client.once('invalidated',()=>{stopTemporaryLogs?.();stopDeliveryRecovery?.();});

async function loadDb() {
  const base = { guilds:{}, users:{}, events:[], pendingWhitelist:[], shopPurchases:[], battlepass:{levels:[]}, quests:[], deliveries:[], interpol:[], alarms:[], rp:{jobs:[]}, shop:[], nitradoAccounts:{}, connectedServers:[], saasAudit:[] };
  return secureStore.ensureSaasDb(await appStore.read(dbPath,base));
}
async function saveDb(db) { await appStore.write(dbPath,db); }
communityEvents.setGuildSettingsLoader(loadDb);
// Read-only audit: verify the exact historical Sakhal seed does not mask the linked service.
client.once('clientReady',()=>{setTimeout(async()=>{try{const g=String(process.env.GUILD_ID||'');if(g!=='1389518899107856405')return;const db=await loadDb(),inv=require('./dashboard/lib/server-inventory.cjs'),v=inv.display(db,g,{includeLegacySources:true}),linked=v.servers.filter(s=>inv.verifiedSakhal(s,g));console.info('SAKHAL INVENTORY '+JSON.stringify({linked:linked.length,legacyHidden:v.archivedCount,serviceVerified:linked.some(s=>String(s.nitradoServiceId||s.nitradoId)==='20210143'),adm:linked.map(s=>inv.liveAdm(db,g,s)?.status||'notYetRead')}));}catch(e){console.warn('SAKHAL INVENTORY audit unavailable',e.code||e.name);}},12000).unref();});
const multiGameRP=require('./shared/rp-multigame-discord.cjs').create({loadDb,appStore});
client.once('clientReady',()=>multiGameRP.register(client).catch(e=>console.warn('RSS RP MULTIGAME registration',e.code||e.name)));
client.once('clientReady',()=>require('./shared/event-channels.cjs').register(client).catch(e=>console.warn('RSS event channels registration:',e.message)));
client.once('clientReady',async()=>{
 try{
  const db=await loadDb();
  for(const [guildId,entry] of Object.entries(db.guilds||{})){
   const id=entry?.eventChannels?.killfeed;
   if(!/^\\d{15,22}$/.test(String(id||'')))continue;
   const key='killfeedTest20270102';
   if(entry[key])continue;
   try{
    const ch=await client.channels.fetch(id).catch(()=>null);
    if(!ch?.isTextBased()||ch.guildId!==guildId)continue;
    const m=await ch.send({embeds:[{title:'☠️ KILLFEED — TEST EXTINCTION++ RSS',color:0x8138c9,description:'🧪 **SIMULATION** — aucune élimination réelle.\\nVictime : Survivant test\\nCause : simulation',footer:{text:'EXTINCTION++ RSS • Test de publication'},timestamp:new Date().toISOString()}],allowedMentions:{parse:[]}});
    const latest=await loadDb();latest.guilds||={};latest.guilds[guildId]||={};latest.guilds[guildId][key]=m.id;await saveDb(latest);
    console.log('RSS KILLFEED TEST PUBLISHED '+guildId+' '+m.id);
   }catch(e){console.warn('RSS killfeed test failed '+guildId+' '+(e.code||e.message));}
  }
 }catch(e){console.warn('RSS killfeed test runner '+e.message);}
});

function getGuild(db, guildId, guildName='') {
  db.guilds = db.guilds || {};
  db.guilds[guildId] = db.guilds[guildId] || { id:guildId, name:guildName, channels:{}, roles:{}, servers:[], shop:[], theme:{} };
  if (guildName) db.guilds[guildId].name = guildName;
  db.guilds[guildId].servers = db.guilds[guildId].servers || [];
  db.guilds[guildId].shop = db.guilds[guildId].shop || [];
  return db.guilds[guildId];
}
function isAdmin(interaction) {
  const founderIds=new Set(["1397096854159622285",...String(process.env.CMD_FOUNDER_DISCORD_IDS||"").split(",").map(x=>x.trim())].filter(id=>/^\d{15,22}$/.test(id)));
  if(founderIds.has(String(interaction.user?.id||"")))return true;
  if (interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return true;
  if (config.ADMIN_ROLE_ID && interaction.member?.roles?.cache?.has(config.ADMIN_ROLE_ID)) return true;
  return false;
}
function addEvent(db, guildId, event) {
  db.events = db.events || [];
  db.events.push({ id:`${Date.now()}_${Math.random().toString(36).slice(2,8)}`, guildId, createdAt:new Date().toISOString(), ...event });
  if (db.events.length > 2000) db.events = db.events.slice(-2000);
}

function getGuildNitrado(db, guildId) {
  const token = secureStore.getGuildToken(db, guildId);
  if(!token)throw new Error('Connecte le compte Nitrado de ce Discord avec /nitrado connect.');
  return nitradoApi.withToken(token);
}

function findGuildServer(cfg, query) {
  const q = String(query || '').toLowerCase();
  return (cfg.servers || []).find(s =>
    String(s.id).toLowerCase() === q ||
    String(s.name).toLowerCase() === q ||
    String(s.nitradoId || s.nitradoServiceId || '').toLowerCase() === q
  );
}
async function sendLog(interaction, content) {
  const db = await loadDb();
  const cfg = getGuild(db, interaction.guildId, interaction.guild?.name);
  const id = cfg.channels?.logs;
  if (!id) return;
  const ch = await interaction.guild.channels.fetch(id).catch(()=>null);
  if (ch) await ch.send(content).catch(()=>null);
}
async function setupGuild(guild) {
  const db = await loadDb();
  const cfg = getGuild(db, guild.id, guild.name);

  let category = await guild.channels.create({ name:'EXTINCTION BOT', type:ChannelType.GuildCategory });
  let panel = await guild.channels.create({ name:'extinction-panel', type:ChannelType.GuildText, parent:category.id });
  let whitelist = await guild.channels.create({ name:'whitelist-demandes', type:ChannelType.GuildText, parent:category.id });
  let logs = await guild.channels.create({ name:'logs-extinction', type:ChannelType.GuildText, parent:category.id });
  let quests = await guild.channels.create({ name:'quetes-preuves', type:ChannelType.GuildText, parent:category.id });
  let role = await guild.roles.create({ name:'Whitelist Validée' }).catch(()=>null);

  cfg.channels = { panel:panel.id, whitelist:whitelist.id, logs:logs.id, quests:quests.id };
  cfg.roles = cfg.roles || {};
  if (role) cfg.roles.whitelist = role.id;
  await saveDb(db);

  const theme = getGuildTheme(db, guild.id);
  const embed = new EmbedBuilder()
    .setTitle(`🎮 ${theme.serverName}`)
    .setDescription('Extinction++ RSS : Shop, whitelist, Battle Pass, quêtes, killfeed.')
    .setColor(hexToInt(theme.embedColor));
  if (isHttpUrl(theme.logoUrl)) embed.setThumbnail(theme.logoUrl);
  if (isHttpUrl(theme.bannerUrl)) embed.setImage(theme.bannerUrl);

  await panel.send({
    embeds:[embed],
    components:[new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('panel_shop').setLabel('🛒 Shop').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('panel_bp').setLabel('🎖️ Battle Pass').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('panel_quests').setLabel('📋 Quêtes').setStyle(ButtonStyle.Secondary)
    )]
  });
  return { panel, whitelist, logs, quests };
}
async function giveArkItem(server, playerId, blueprint, qty=1) {
  if(!server || server.game!=='ark')throw new Error('Serveur ARK de ce Discord introuvable.');
  if(!/^\d{1,20}$/.test(String(playerId)))throw new Error('Player ID ARK numérique requis.');
  if(!/^\d+$/.test(blueprint) && !/^Blueprint'[A-Za-z0-9_/.]+'$/.test(blueprint))throw new Error('Blueprint ARK invalide.');
  const command=blueprint.startsWith('Blueprint')?`GiveItemToPlayer ${playerId} "${blueprint}" ${qty} 0 0`:`GiveItemNumToPlayer ${playerId} ${blueprint} ${qty} 0 0`;
  return rconTools.send(server,command);
}


function getBankAccount(db, guildId, userId) {
  db.bank = db.bank || { accounts: [] };
  db.bank.accounts = db.bank.accounts || [];
  let account = db.bank.accounts.find(a => a.guildId === guildId && a.userId === userId);
  if (!account) {
    account = { guildId, userId, cash: 0, bank: 0, createdAt: new Date().toISOString() };
    db.bank.accounts.push(account);
  }
  return account;
}

function addBankTransaction(db, tx) {
  db.economy = db.economy || { currencies: [], transactions: [] };
  db.economy.transactions = db.economy.transactions || [];
  db.economy.transactions.push({ id: `${Date.now()}_${Math.random().toString(36).slice(2,7)}`, createdAt: new Date().toISOString(), ...tx });
}

async function aiAnswer(message) {
 const result=require('./dashboard/lib/help-assistant.cjs').answer(message);
 return result.answer.slice(0,1750)+'\n\nGuide local gratuit • Aide : '+(process.env.DASHBOARD_URL||'https://dashboard-production-e07b.up.railway.app')+'/help';
}

async function publishXboxPcShop(){
 const channel=await client.channels.fetch('1513807186894258267');
 if(!channel?.guildId||!channel.isTextBased()||typeof channel.send!=='function')throw Error('Salon Xbox/PC inaccessible');
 const url=new URL(process.env.DASHBOARD_URL||'https://dashboard-production-e07b.up.railway.app');url.pathname='/shop';url.searchParams.set('guildId',channel.guildId);
 const title='🛒 EXTINCTION++ RSS — SHOP XBOX & PC';
 const payload={embeds:[new EmbedBuilder().setTitle(title).setColor(0x7c3aed).setDescription('Xbox : Chernarus • Livonia\nPC : LuxRedux • Namalsk • Deer Isle\nConsulte le catalogue et les cartes. Achats et salaires uniquement après activation des serveurs.')],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('🛒 Ouvrir le SHOP').setStyle(ButtonStyle.Link).setURL(url.toString()))]};
 const messages=await channel.messages.fetch({limit:100});
 const existing=messages.find(m=>m.author.id===client.user.id&&m.embeds.some(e=>e.title===title));
 if(existing)await existing.edit(payload);else await channel.send(payload);
 console.log('SHOP Xbox/PC publié dans '+channel.id);
}
client.once('clientReady', () => {
  require('./shared/pin-notice-cleanup.cjs').start(client);
  require('./shared/restart-message-cleanup.cjs').start({client,channelIds:['1517230501360963676',...String(process.env.RSS_RESTART_CHANNEL_IDS||'').split(',').map(s=>s.trim())]});
  // Restart panel is owned exclusively by dayz-entertainment.
  require('./shared/dayz-restart-image-archive.cjs').archive(client,loadDb,saveDb).then(r=>console.log('RSS restart image archive status',r)).catch(e=>console.warn('RSS restart image archive failed',e.message));
  let cmdDayzVoteBusy=false;
  async function cmdDayzVotePanel(){
    if(cmdDayzVoteBusy)return;cmdDayzVoteBusy=true;
    try{
      const ch=await client.channels.fetch('1395147376393453630');
      const title='🧟CMD EXTINCTION — VOTE POUR LE SERVEUR';
      const url='https://cmd-top-serveur-production.up.railway.app/jeu/vote/serveur/0d72a228-7ad2-4fe9-9bb1-249076c5fcd9';
      const recent=await ch.messages.fetch({limit:100});
      const existing=recent.find(m=>m.author.id===client.user.id&&m.embeds.some(e=>e.title===title)&&m.components.some(row=>row.components.some(c=>c.url===url)));
      // Always attempt image recovery, even when the existing text panel is recent.
      // Keep vote artwork on Railway's persistent volume, independent of Discord messages.
      const voteAssetDir=process.env.CMD_ASSETS_DIR||'/cmd-assets';
      const voteAssetPath=path.join(voteAssetDir,'dayz-vote.png');
      // Explicitly supplied original artwork message ID: recover before using any fallback.
      const originalVoteMessageId='1588861276916813897';
      try{
        let original=await ch.messages.fetch(originalVoteMessageId).catch(()=>null);
        if(!original){
          const guild=ch.guild;
          if(guild){
            const channels=await guild.channels.fetch();
            for(const candidate of channels.values()){
              if(!candidate?.isTextBased?.()||candidate.id===ch.id||!candidate.messages?.fetch)continue;
              original=await candidate.messages.fetch(originalVoteMessageId).catch(()=>null);
              if(original)break;
            }
          }
        }
        if(original){
          const urls=[...original.attachments.values()].filter(a=>String(a.contentType||'').startsWith('image/')||/\\.(png|jpe?g|webp|gif)$/i.test(a.name||'')).map(a=>a.url);
          for(const embed of original.embeds||[])if(embed.image?.url)urls.push(embed.image.url);
          for(const url of urls){
            const response=await fetch(url,{signal:AbortSignal.timeout(15000)});
            if(!response.ok)continue;
            const bytes=Buffer.from(await response.arrayBuffer());
            const valid=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||bytes.subarray(0,3).toString('hex')==='ffd8ff'||bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP'||bytes.subarray(0,3).toString()==='GIF';
            if(!valid||bytes.length<1000||bytes.length>8*1024*1024)continue;
            fs.mkdirSync(voteAssetDir,{recursive:true});
            const tmp=voteAssetPath+'.tmp';fs.writeFileSync(tmp,bytes);fs.renameSync(tmp,voteAssetPath);
            if(!fs.readFileSync(voteAssetPath).equals(bytes))throw Error('original vote image failed verification');
            const hash=require('crypto').createHash('sha256').update(bytes).digest('hex');
            console.log('CMD DayZ ORIGINAL vote artwork archived and verified message='+originalVoteMessageId+' bytes='+bytes.length+' sha256='+hash);
            break;
          }
        }else console.warn('CMD DayZ original vote message inaccessible id='+originalVoteMessageId);
      }catch(e){console.warn('CMD DayZ original artwork recovery failed',e.code||e.message);}
      let image=null;
      try{if(fs.existsSync(voteAssetPath)){const saved=fs.readFileSync(voteAssetPath);if(saved.length>0&&saved.length<=8*1024*1024)image=saved;}}catch(e){console.warn('CMD DayZ vote archive read',e.code||e.message);}
      if(!image){
        // Recover previously archived artwork from PostgreSQL before querying deleted Discord messages.
        try{
          const pool=await require('./dashboard/lib/bot-jobs.cjs').ready();
          const exists=await pool.query("SELECT to_regclass('public.cmd_artwork_archive') AS name");
          if(exists.rows[0]?.name){
            const saved=await pool.query('SELECT source_id,mime,image FROM cmd_artwork_archive WHERE source_id=$1',['1587553698945437840']);
            const bytes=saved.rows[0]?.image;
            if(bytes&&bytes.length>1000&&bytes.length<=8*1024*1024){
              image=Buffer.from(bytes);
              fs.mkdirSync(voteAssetDir,{recursive:true});
              const tmp=voteAssetPath+'.tmp';fs.writeFileSync(tmp,image);fs.renameSync(tmp,voteAssetPath);
              if(!fs.readFileSync(voteAssetPath).equals(image))throw Error('archive volume verification failed');
              console.log('CMD DayZ vote recovered from PostgreSQL and verified on volume bytes='+image.length);
            }else console.log('CMD DayZ vote PostgreSQL archive checked; source image absent');
          }else console.log('CMD DayZ vote PostgreSQL artwork archive table absent');
        }catch(e){console.warn('CMD DayZ vote PostgreSQL recovery',e.code||e.message);}
      }
      if(!image){
        const source=await ch.messages.fetch('1587553698945437840').catch(()=>null);
        const candidates=[...(source?[...source.attachments.values()].map(a=>a.url):[]),...(source?source.embeds.map(e=>e.image?.url):[]),...(existing?[...existing.attachments.values()].map(a=>a.url):[])].filter(Boolean);
        // Older posts may still hold the original image after the source message disappears.
        let before;
        for(let page=0;page<10;page++){
          const batch=await ch.messages.fetch({limit:100,...(before?{before}:{})}).catch(()=>null);
          if(!batch?.size)break;
          for(const message of batch.values()){
            const relevant=message.id==='1587553698945437840'||message.author?.id===client.user.id&&message.embeds?.some(e=>e.title===title);
            for(const attachment of message.attachments.values())if(attachment.id==='1588861276916813897'||attachment.id==='1587553698945437840'||String(attachment.name||'').toLowerCase().startsWith('dayz-vote.')||String(attachment.name||'').toLowerCase().startsWith('vote.')||relevant&&String(attachment.contentType||'').startsWith('image/'))candidates.push(attachment.url);
          }
          before=batch.last()?.id;
          if(batch.size<100)break;
        }
        for(const u of candidates){try{const res=await fetch(u,{signal:AbortSignal.timeout(12000)});if(res.ok){const buf=Buffer.from(await res.arrayBuffer());if(buf.length>0&&buf.length<=8*1024*1024){image=buf;break;}}}catch{}}
        if(image){try{fs.mkdirSync(voteAssetDir,{recursive:true});const tmp=voteAssetPath+'.tmp';fs.writeFileSync(tmp,image);fs.renameSync(tmp,voteAssetPath);const verified=fs.readFileSync(voteAssetPath);if(!verified.equals(image))throw Error('CMD DayZ vote archive verification failed');console.log('CMD DayZ vote artwork archived and verified',voteAssetPath);}catch(e){console.warn('CMD DayZ vote archive write',e.code||e.message);}}
      }
      if(!image)console.warn('CMD DayZ vote image unavailable; publishing text panel until artwork is recovered');
      const payload={embeds:[{title,description:'🚀 **NOUVEAUTÉ — EXCLUSIVITÉ CMD**\n\nDécouvrez CMD TOP SERVEUR, notre nouvelle plateforme de vote et de classement dédiée aux communautés gaming.\n\n⭐ Votez, soutenez votre serveur préféré, laissez vos avis et participez à son classement !\n\n🔥 Un vote toutes les 2 heures.',color:0x9b40e8,...(image?{image:{url:'attachment://dayz-vote.png'}}:{})}],...(image?{files:[{attachment:image,name:'dayz-vote.png'}]}:{}),components:[{type:1,components:[{type:2,style:5,label:'🗳️ Voter sur CMD TOP SERVEUR',url}]}],allowedMentions:{parse:[]}};
      if(existing&&!image){console.warn('CMD DayZ vote original artwork still unavailable; preserving existing panel '+existing.id);return;}
      const posted=existing?await existing.edit(payload):await ch.send(payload);
      console.log('CMD DayZ vote panel updated '+posted.id+' image='+Boolean(image));
    }catch(e){console.warn('CMD DayZ vote panel failed',e.code||e.message)}finally{cmdDayzVoteBusy=false}
  }
  cmdDayzVotePanel();setInterval(cmdDayzVotePanel,60000).unref();
  // Separate official Top-Serveurs DayZ announcement. Never replace CMD TOP SERVEUR.
  let legacyDayzVoteBusy=false;
  async function legacyDayzVotePanel(){
    if(legacyDayzVoteBusy)return;legacyDayzVoteBusy=true;
    try{
      const ch=await client.channels.fetch('1395147376393453630');
      if(!ch?.messages?.fetch)return;
      const title='🗳️ TOP-SERVEURS — VOTE DAYZ';
      const url='https://cmd-top-serveur-production.up.railway.app/jeu/vote/serveur/0d72a228-7ad2-4fe9-9bb1-249076c5fcd9';
      const recent=await ch.messages.fetch({limit:100});
      const existing=recent.find(m=>m.author?.id===client.user.id&&m.embeds?.some(e=>e.title===title||e.title==='📣 EXTINCTION DAYZ — VOTE TOP-SERVEURS'));
      // Update the existing panel in place instead of adding another message.
      const description=[
        '📢 **Soutenez le serveur Extinction !** 📢',
        '',
        'Ci-dessous, vous trouverez un lien pour voter et laisser un avis sur notre serveur :',
        '🔗 **Votez sur CMD TOP SERVEUR avec le bouton ci-dessous.**',
        '',
        'Chaque vote nous aide à gagner en visibilité et à agrandir notre communauté.',
        'C’est grâce à vous que le serveur peut continuer à évoluer !',
        '',
        '⏱️ Vous pouvez voter **toutes les 2 heures** via ce même lien.',
        '',
        '🎁 **Récompenses :**',
        '✅ **10 votes = 2 500 € virtuels**',
        '✅ **1 avis = 10 000 € virtuels**',
        '',
        '🙏 Merci pour votre soutien, et bon jeu à tous !'
      ].join('\n');
      const payload={embeds:[{title:'🗳️ TOP-SERVEURS — VOTE DAYZ',description,color:0x9b40e8}],components:[{type:1,components:[{type:2,style:5,label:'Voter sur CMD TOP SERVEUR',url}]}],allowedMentions:{parse:[]}};
      const posted=existing?await existing.edit(payload):await ch.send(payload);
      console.log('Legacy DayZ Top-Serveurs vote panel posted '+posted.id);
    }catch(e){console.warn('Legacy DayZ Top-Serveurs panel failed',e.code||e.message)}
    finally{legacyDayzVoteBusy=false}
  }
  legacyDayzVotePanel();setInterval(legacyDayzVotePanel,10*60*1000).unref();

  require('./shared/dayz-status-panel').start({client,loadDb});
  (async()=>{
   const g=String(process.env.GUILD_ID||'');if(!g)return;
   const guild=await client.guilds.fetch(g),roles=await guild.roles.fetch();
   const ids=['1389520102646481006','1446583190432124948','1397099987258576949'];
   if(ids.some(id=>!roles.has(id)||roles.get(id).managed||id===g))throw Error('Rôles fournis non vérifiés dans le Discord CMD');
   const db=await loadDb(),admin=require('./dashboard/lib/admin-shop.cjs');
   if(db.cmdStaffRoleSetup20261230)return;
   for(const id of ids)admin.setRole(db,g,roles.get(id),true,guild.ownerId);
   db.cmdStaffRoleSetup20261230=true;await saveDb(db);
   console.log('CMD STAFF ROLES AUTHORIZED '+ids.join(','));
  })().catch(e=>console.warn('CMD STAFF ROLES BLOCKED '+e.message));

  let lockTestBusy=false;
  const tryLockTest=async()=>{
   if(process.env.CMD_TREASURE_POSITION_TEST)return;
   if(lockTestBusy)return;lockTestBusy=true;try{
   const g=String(process.env.GUILD_ID||'');if(!g)return;
   const db=await loadDb();const marker='sakhal-lock-test-5353-10156-20261230';
   if(db.cmdRequestedTests?.[marker])return;
   const s=require('./shared/rss-dayz').targetServers(db,g).find(s=>require('./shared/cmd-dayz-positions.cjs').target(s)?.key==='sakhal');
   if(!s)throw Error('Sakhal introuvable');
   const guild=await client.guilds.fetch(g);
   const b=await require('./shared/cmd-shop-ground-test.cjs').queue(db,g,{...s,guildId:g},guild.ownerId,5353,10156,{treasure:true});
   db.cmdRequestedTests||={};db.cmdRequestedTests[marker]=b.id;db.cmdRequestedTests['sakhal-treasure-test-5353-10156-20261230']=b.id;
   await saveDb(db);console.log('CMD LOCK TEST QUEUED '+b.id+' Sakhal X5353 Z10156');
   }finally{lockTestBusy=false;}
  };
  const runLockTest=()=>require('./shared/restart-cycle-lock.cjs').run(tryLockTest,{tryOnly:true}).catch(e=>console.warn('CMD LOCK TEST BLOCKED '+e.message));
  setTimeout(runLockTest,30000).unref();
  setInterval(runLockTest,120000).unref();
  const tryTreasureTest=async()=>{
   if(process.env.CMD_TREASURE_POSITION_TEST)return;
   const g=String(process.env.GUILD_ID||'');if(!g)return;
   const db=await loadDb(),marker='sakhal-treasure-test-5353-10156-20261230';
   if(db.cmdRequestedTests?.[marker])return;
   const lockId=db.cmdRequestedTests?.['sakhal-lock-test-5353-10156-20261230'];
   if(!lockId||!(db.restartBatches||[]).some(b=>b.id===lockId&&b.status==='complete'))return;
   const s=require('./shared/rss-dayz').targetServers(db,g).find(s=>require('./shared/cmd-dayz-positions.cjs').target(s)?.key==='sakhal');
   if(!s)return;
   const guild=await client.guilds.fetch(g);
   const b=await require('./shared/cmd-shop-ground-test.cjs').queue(db,g,{...s,guildId:g},guild.ownerId,5353,10156,{treasure:true});
   db.cmdRequestedTests||={};db.cmdRequestedTests[marker]=b.id;await saveDb(db);
   console.log('CMD TREASURE TEST QUEUED '+b.id);
  };
  setInterval(()=>require('./shared/restart-cycle-lock.cjs').run(tryTreasureTest,{tryOnly:true}).catch(e=>console.warn('CMD TREASURE TEST BLOCKED '+e.message)),60000).unref();


  require('./shared/dayz-entertainment').start({client,loadDb});
  require('./shared/dayz-birthdays.cjs').start(client,appStore);
  recruitment.start(client);
  require('./shared/rss-tickets').aiRefresh(client,loadDb).catch(e=>console.warn('RSS NEURIA refresh',e.code||e.name));
  require('./shared/rss-tickets').publish(client,loadDb,saveDb).catch(e=>console.warn('RSS tickets',e.code||e.name));
  require('./shared/cmd-pass-panels').schedule(client,loadDb).catch(e=>console.warn('Pass panels: '+e.message));
 publishXboxPcShop().catch(e=>console.error('SHOP Xbox/PC publication impossible:',e.message));
  for(const name of ['shop','bank','economy','vehicule','annuler','shop-admin','portefeuille']){const command=require('./deploy-commands').commands.find(c=>c.name===name);if(command){client.application.commands.create(command.toJSON()).then(()=>console.log('Commande /'+name+' enregistrée.')).catch(e=>console.error('Enregistrement /'+name+' indisponible:',e.code||e.name));const gid=String(process.env.GUILD_ID||'');if(/^\d{17,20}$/.test(gid))client.guilds.fetch(gid).then(g=>g.commands.create(command.toJSON())).then(()=>console.log('Commande locale /'+name+' enregistrée.')).catch(e=>console.error('Enregistrement local /'+name+' indisponible:',e.code||e.name));}}
  require('./shared/community-commands').register(client).then(()=>console.log('Commandes pass, quêtes, primes, factions, profil et tickets enregistrées.')).catch(()=>console.error('Commandes communautaires : enregistrement Discord indisponible.'));
  require('./shared/arcade-commands').register(client).then(()=>console.log('Commandes casino, loterie et mini-jeux enregistrées.')).catch(()=>console.error('Enregistrement des commandes arcade indisponible.'));
  console.log(`✅ Bot connecté : ${client.user.tag}`);
  if(process.send)process.send({type:'discordReady',ready:true});
  require('./shared/dayz-mod-worker').startWorker({ client, loadDb });
  require('./shared/bot-job-worker').start({client,loadDb,saveDb});
  require('./shared/game-log-worker').start({client,loadDb,saveDb});
  require('./shared/treasure-visuals.cjs').start({client,loadDb,saveDb});
  require('./shared/faction-fiches').register(client).then(()=>console.log('Fiches faction : commandes enregistrées.')).catch(()=>console.warn('Fiches faction : commandes indisponibles.'));
  require('./shared/faction-fiches').start({client,loadDb,saveDb});
  require('./shared/rp-administration').start({client,loadDb,saveDb}).catch(e=>console.warn('RP : '+e.message));
  require('./shared/radio').start({client,loadDb,saveDb});
  require('./shared/nasdara').register(client).then(()=>console.log('Commande Nasdas enregistrée.')).catch(e=>console.error('Commande Nasdas indisponible :', e.message));
});

client.on('shardDisconnect',()=>{if(process.send)process.send({type:'discordReady',ready:false});});
client.on('shardResume',()=>{if(process.send)process.send({type:'discordReady',ready:true});});

client.on('messageCreate',message=>require('./shared/rss-quest-dm.cjs').message(message,{loadDb,saveDb}).catch(e=>console.warn('RSS QUEST DM',e.message)));
client.on('messageCreate',message=>require('./shared/treasure-claims.cjs').message(message,{loadDb,saveDb}).catch(e=>console.warn('RSS treasure claim',e.code||e.name)));
client.on('messageCreate',message=>require('./shared/dayz-entertainment').message(message).catch(e=>console.warn('RSS riddle answer',e.code||e.name)));
client.on('messageCreate',message=>require('./shared/rss-tickets').onMessage(message,{client,loadDb,saveDb}).catch(e=>console.warn('RSS NEURIA message',e.code||e.name)));
client.on('raw',packet=>{if(packet?.t==='INTERACTION_CREATE'){const d=packet.d||{};console.info('RSS GATEWAY INTERACTION '+JSON.stringify({type:d.type,applicationId:d.application_id,customId:String(d.data?.custom_id||'').slice(0,100),channelId:d.channel_id,guildId:d.guild_id}));}});
client.on('interactionCreate', async interaction => {
  try {
    if(await require('./shared/event-channels.cjs').handle(interaction,{loadDb,saveDb}))return;
    if(await multiGameRP.handle(interaction))return;
    if(await recruitment.handle(interaction,client))return;
    if(interaction.isButton()&&interaction.channelId==='1508416117788639272')console.info('DAYZ BUTTON ROUTE '+JSON.stringify({customId:String(interaction.customId||'').slice(0,100),applicationId:interaction.applicationId,botId:client.user?.id,channelId:interaction.channelId,guildId:interaction.guildId}));
    if(await require('./shared/dayz-birthdays.cjs').handle(interaction,client,appStore))return;
    if(interaction.isChatInputCommand()&&interaction.commandName==='portefeuille')return await require('./shared/rp-wallet').handle(interaction,{loadDb});
    // Priorité aux boutons du statut DayZ : accusé de réception avant les autres traitements asynchrones.
    if(String(interaction.customId||'').startsWith('cmd-dayz-status:')) {
      if(await require('./shared/dayz-status-panel').handle(interaction,{client,loadDb}))return;
    }
    if(interaction.isAutocomplete()&&interaction.commandName==='annuler'){
      if(!interaction.guildId)return interaction.respond([]);
      const db=await loadDb(),v=require('./dashboard/lib/vehicle-ce.cjs'),g=interaction.guildId,u=interaction.user.id,admin=interaction.guild?.ownerId===u||Boolean(interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)),q=String(interaction.options.getFocused()||'').toLowerCase();
      const choices=v.list(db,g,u,admin).filter(d=>['vehicle_queued','vehicle_active','vehicle_cancel_queued'].includes(d.status)).filter(d=>[d.id,d.itemName,d.map,d.userId].some(s=>String(s||'').toLowerCase().includes(q))).slice(0,25).map(d=>({name:(String(d.itemName||'Véhicule')+' — '+d.map+' · '+d.id.slice(0,8)).slice(0,100),value:d.id}));
      return interaction.respond(choices);
    }
    if(await require('./shared/rss-quest-dm.cjs').button(interaction,{loadDb,saveDb}))return;
    if(interaction.isChatInputCommand()&&interaction.commandName==='quete'){
      const reply=await require('./shared/rss-quest-dm.cjs').start(interaction,{loadDb});
      return interaction.reply({content:reply,ephemeral:true});
    }
    if(await require('./shared/treasure-visuals.cjs').handle(interaction,{loadDb,saveDb,isAdmin}))return;
    if(await require('./shared/dayz-entertainment').handle(interaction))return;
    if(await require('./shared/rss-tickets').aiHandle(interaction,{loadDb,saveDb,client}))return;
    if(await require('./shared/rss-tickets').handle(interaction,{loadDb,saveDb,client}))return;
    const shopControl=interaction.customId||'';
    const adminShop=require('./dashboard/lib/admin-shop.cjs');
    const staffControl=shopControl.startsWith('adminshop:');
    const staffCommand=interaction.isChatInputCommand()&&interaction.commandName==='shop-admin';
    const staffSub=staffCommand?interaction.options.getSubcommand():null;
    const staffMode=staffControl||staffSub==='acheter'||staffSub==='catalogue';
    if(shopControl.startsWith('cmdshop:qty:'))return await require('./shared/cmd-shop-ui').openQuantity(interaction);
    if(shopControl==='panel_shop'&&interaction.isButton()){await interaction.deferReply({ephemeral:true});interaction.reply=async options=>{if(typeof options==='string')return interaction.editReply(options);const {ephemeral,flags,...rest}=options;return interaction.editReply(rest);};}
    else if((shopControl.startsWith('cmdshop:')&&!shopControl.startsWith('cmdshop:buy:')||staffControl&&!shopControl.startsWith('adminshop:buy:')&&!shopControl.startsWith('adminshop:qty:'))&&typeof interaction.deferUpdate==='function')await interaction.deferUpdate();
    if(interaction.isChatInputCommand()){await interaction.deferReply({ephemeral:true});interaction.reply=async options=>{if(typeof options==='string')return interaction.editReply(options);const {ephemeral,flags,...rest}=options;return interaction.editReply(rest);};}
    const db = await loadDb();
    const scope=require('./dashboard/lib/dayz-scope.cjs');const catalogUI=require('./shared/cmd-shop-ui');const catalog=require('./dashboard/lib/cmd-shop.cjs');
    const catalogBuy=interaction.isButton()&&/^(cmdshop|adminshop):buy:/.test(shopControl);
    if(staffMode&&interaction.guild&&db.guilds?.[interaction.guildId]&&!db.guilds[interaction.guildId].cmdStaffRoleSetup20261230){
      const ids=['1389520102646481006','1446583190432124948','1397099987258576949'];
      const roles=await interaction.guild.roles.fetch();
      if(ids.every(id=>roles.has(id)&&!roles.get(id).managed&&id!==interaction.guildId)){
        for(const id of ids)adminShop.setRole(db,interaction.guildId,roles.get(id),true,interaction.guild.ownerId);
        db.guilds[interaction.guildId].cmdStaffRoleSetup20261230=true;await saveDb(db);
        console.log('CMD STAFF ROLES AUTHORIZED '+interaction.guildId);
      }
    }
    const staffRole=staffMode?adminShop.accessRole(db,interaction.guildId,adminShop.memberRoles(interaction.member)):null;
    if(staffMode&&!staffRole){const deny={content:'Accès refusé : aucun rôle autorisé au shop staff de ce Discord.',ephemeral:true};if(interaction.deferred)return staffControl&&!catalogBuy?interaction.followUp(deny):interaction.editReply({content:deny.content});return interaction.reply(deny);}
    if(staffControl&&shopControl.startsWith('adminshop:qty:'))return catalogUI.openQuantity(interaction,true);
    if(staffCommand&&['autoriser','autoriser-equipe','retirer-role','roles'].includes(staffSub)){
      const g=interaction.guildId,u=interaction.user.id;
      if(!g||!(interaction.guild?.ownerId===u||interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)))throw Error('Réservé au propriétaire ou aux administrateurs de ce Discord.');
      if(staffSub==='roles'){const ids=adminShop.roleIds(db,g);return interaction.reply({content:ids.length?'Rôles autorisés au shop staff : '+ids.map(id=>'<@&'+id+'>').join(', '):'Shop staff fermé : aucun rôle autorisé. Utilise /shop-admin autoriser.',allowedMentions:{parse:[]}});}
      if(staffSub==='autoriser-equipe'){
        const roles=await interaction.guild.roles.fetch();
        const allowed=roles.filter(role=>!role.managed&&role.id!==g&&/^(fondateur|founder|admin|administrateur|administrator|superviseur|supervisor)$/i.test(role.name.trim()));
        if(!allowed.size)throw Error('Aucun rôle standard trouvé. Utilise /shop-admin autoriser pour les rôles décorés.');
        for(const role of allowed.values())adminShop.setRole(db,g,role,true,u);
        await saveDb(db);return interaction.reply({content:'Rôles staff autorisés : '+[...allowed.values()].map(role=>'<@&'+role.id+'>').join(', '),allowedMentions:{parse:[]}});
      }
      const selected=interaction.options.getRole('role',true);
      const role=await interaction.guild.roles.fetch(selected.id);
      if(!role)throw Error('Rôle introuvable.');
      adminShop.setRole(db,g,role,staffSub==='autoriser',u);await saveDb(db);
      return interaction.reply({content:(staffSub==='autoriser'?'Accès staff à 0 € autorisé : ':'Accès staff retiré : ')+'<@&'+role.id+'>',allowedMentions:{parse:[]}});
    }
    let shopUrl;try{shopUrl=new URL(config.SHOP_URL||'http://localhost:3000/shop');shopUrl.searchParams.set('guildId',interaction.guildId);if(staffMode)shopUrl.pathname='/shop-admin';}catch{}
    if(catalogBuy){await interaction.deferReply({ephemeral:true});interaction.reply=async options=>{if(typeof options==='string')return interaction.editReply(options);const {ephemeral,flags,...rest}=options;return interaction.editReply(rest);};}
    if(await require('./shared/cmd-pass-panels').handle(interaction,db,fn=>appStore.transact(dbPath,fn)))return;
    if(await require('./shared/rp-administration').handle(interaction,{db,saveDb,client}))return;
    if(staffSub==='catalogue')return interaction.reply(catalogUI.staffPayload(catalogUI.root(adminShop.staffView(db,interaction.guildId),interaction.guildId,shopUrl?.toString())));
    if(staffControl&&!catalogBuy){if(await catalogUI.handle(interaction,adminShop.staffView(db,interaction.guildId),shopUrl?.toString(),true))return;throw Error('Action staff inconnue.');}
    if(await catalogUI.handle(interaction,db,shopUrl?.toString()))return;
    if(await require('./shared/rss-dayz').handle(interaction,{db,saveDb,isAdmin}))return;
    if(await require('./shared/faction-fiches').handle(interaction,{db,saveDb,isAdmin,client}))return;
    if(interaction.isChatInputCommand()&&await require('./shared/arcade-commands').handle(interaction,{db,saveDb}))return;
    if(interaction.isChatInputCommand()&&await require('./shared/community-commands').handle(interaction,{db,saveDb,isAdmin,client}))return;
    if(interaction.isChatInputCommand()&&await require('./shared/radio').handle(interaction,{db,saveDb,isAdmin,client}))return;
    if(interaction.isChatInputCommand()&&await require('./shared/nasdara').handle(interaction,{db,saveDb,isAdmin,client}))return;

    if (interaction.isButton()) {
      if (interaction.customId === 'panel_shop') return interaction.reply({ ephemeral:true, content:'Utilise `/shop list` pour voir le shop.' });
      if (interaction.customId === 'panel_bp') return interaction.reply({ ephemeral:true, content:'Utilise `/battlepass`.' });
      if (interaction.customId === 'panel_quests') return interaction.reply({ ephemeral:true, content:'Utilise `/quete liste`.' });

      if (interaction.customId.startsWith('wlpanel_')) {
        const [, server, map] = interaction.customId.split('|');
        const modal = new ModalBuilder().setCustomId(`wlmodal|${server}|${map}`).setTitle(`Whitelist ${map}`);
        const pseudo = new TextInputBuilder().setCustomId('pseudo').setLabel('Pseudo / Gamertag / SteamID').setStyle(TextInputStyle.Short).setRequired(true);
        const plateforme = new TextInputBuilder().setCustomId('plateforme').setLabel('Plateforme PC/Xbox/PlayStation').setStyle(TextInputStyle.Short).setRequired(true);
        modal.addComponents(new ActionRowBuilder().addComponents(pseudo), new ActionRowBuilder().addComponents(plateforme));
        return interaction.showModal(modal);
      }
    }

    if (interaction.isModalSubmit()) {
      if (interaction.customId.startsWith('wlmodal|')) {
        const [, server, map] = interaction.customId.split('|');
        const pseudo = interaction.fields.getTextInputValue('pseudo');
        const plateforme = interaction.fields.getTextInputValue('plateforme');
        const cfg = getGuild(db, interaction.guildId, interaction.guild.name);
        db.pendingWhitelist = db.pendingWhitelist || [];
        db.pendingWhitelist.push({ id:`${Date.now()}_${interaction.user.id}`, guildId:interaction.guildId, userId:interaction.user.id, server, map, plateforme, pseudo, createdAt:new Date().toISOString() });
        await saveDb(db);
        const ch = cfg.channels?.whitelist ? await interaction.guild.channels.fetch(cfg.channels.whitelist).catch(()=>null) : null;
        if (ch) await ch.send(`🛡️ **Demande whitelist**\nJoueur: <@${interaction.user.id}>\nServeur: **${server}**\nMap: **${map}**\nPlateforme: **${plateforme}**\nPseudo: **${pseudo}**`);
        return interaction.reply({ ephemeral:true, content:'✅ Demande envoyée.' });
      }
    }

    if (!interaction.isChatInputCommand()&&!catalogBuy) return;



    if (interaction.commandName === 'shoplink') {
      const db = await loadDb();
      const theme = getGuildTheme(db, interaction.guildId);
      const url=new URL(config.SHOP_URL||'http://localhost:3000/shop');url.searchParams.set('guildId',interaction.guildId);

      const embed = new EmbedBuilder()
        .setTitle('🛒 Shop Extinction++ RSS')
        .setDescription('Ouvre le Shop public pour faire tes achats.')
        .setColor(hexToInt(theme.embedColor));

      if (isHttpUrl(theme.logoUrl)) embed.setThumbnail(theme.logoUrl);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel('🛒 Ouvrir le Shop')
          .setStyle(ButtonStyle.Link)
          .setURL(String(url))
      );

      return interaction.reply({
        ephemeral: true,
        embeds: [embed],
        components: [row]
      });
    }

    if (interaction.commandName === 'dashboard') {
      if (!isAdmin(interaction)) return interaction.reply({ ephemeral: true, content: "❌ Vous n'avez pas l'autorisation d'accéder au Dashboard." });
      const db = await loadDb();
      const theme = getGuildTheme(db, interaction.guildId);
      const url = config.DASHBOARD_URL || 'http://localhost:3000';

      const embed = new EmbedBuilder()
        .setTitle('🌐 Dashboard Extinction++ RSS')
        .setDescription('Ouvre le Dashboard depuis PC, téléphone ou tablette.')
        .setColor(hexToInt(theme.embedColor));

      if (isHttpUrl(theme.logoUrl)) embed.setThumbnail(theme.logoUrl);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel('🌐 Ouvrir Dashboard')
          .setStyle(ButtonStyle.Link)
          .setURL(String(url))
      );

      return interaction.reply({
        ephemeral: true,
        embeds: [embed],
        components: [row]
      });
    }

    if (interaction.commandName === 'setup') {
      if (!isAdmin(interaction)) return interaction.reply({ ephemeral:true, content:'❌ Admin uniquement.' });
      if(!interaction.deferred)await interaction.deferReply({ ephemeral:true });
      const r = await setupGuild(interaction.guild);
      return interaction.editReply(`✅ Discord configuré.\nPanel: ${r.panel}\nWhitelist: ${r.whitelist}\nLogs: ${r.logs}\nQuêtes: ${r.quests}`);
    }

    if (interaction.commandName === 'panel') {
      const cfg = getGuild(db, interaction.guildId, interaction.guild.name);
      const theme = getGuildTheme(db, interaction.guildId);
      const embed = new EmbedBuilder().setTitle(`🎮 ${theme.serverName}`).setDescription('Extinction++ RSS').setColor(hexToInt(theme.embedColor));
      if (isHttpUrl(theme.logoUrl)) embed.setThumbnail(theme.logoUrl);
      if (isHttpUrl(theme.bannerUrl)) embed.setImage(theme.bannerUrl);
      return interaction.reply({ embeds:[embed] });
    }



    if (interaction.commandName === 'nitrado') {
      if (!isAdmin(interaction)) return interaction.reply({ ephemeral:true, content:'❌ Admin uniquement.' });
      if(!interaction.deferred)await interaction.deferReply({ ephemeral:true });
      const sub = interaction.options.getSubcommand();
      const cfg = getGuild(db, interaction.guildId, interaction.guild.name);

      if (sub === 'connect') {
        const token = interaction.options.getString('token');
        const api = nitradoApi.withToken(token);
        const data = await api.listServices();
        const services = nitradoApi.servicesSummary(data);
        secureStore.setGuildToken(db, interaction.guildId, token, {
          guildName: interaction.guild.name,
          ownerId: interaction.guild.ownerId || '',
          serviceCount: services.length
        });
        await saveDb(db);
        return interaction.editReply(`✅ Compte Nitrado connecté pour **${interaction.guild.name}**. Services trouvés : **${services.length}**.
Le token est chiffré dans la base.`);
      }

      if (sub === 'disconnect') {
        secureStore.removeGuildToken(db, interaction.guildId);
        await saveDb(db);
        return interaction.editReply('✅ Token Nitrado supprimé pour ce Discord.');
      }

      const account = db.nitradoAccounts?.[String(interaction.guildId)];
      const api = getGuildNitrado(db, interaction.guildId);

      if (sub === 'status') {
        return interaction.editReply(account
          ? `✅ Nitrado connecté pour ce Discord : **${account.tokenPreview}** — mis à jour le ${account.updatedAt}`
          : '❌ Aucun token Nitrado connecté pour ce Discord. Utilise `/nitrado connect token:...`.');
      }

      if (sub === 'test') {
        const data = await api.listServices();
        const services = nitradoApi.servicesSummary(data);
        return interaction.editReply(`✅ Connexion Nitrado OK pour **${interaction.guild.name}**. Services trouvés : ${services.length}`);
      }

      if (sub === 'services') {
        const data = await api.listServices();
        const services = nitradoApi.servicesSummary(data);
        if (!services.length) return interaction.editReply('Aucun service Nitrado trouvé avec ce token.');
        return interaction.editReply(services.slice(0, 20).map(s => `• **${s.id}** — ${s.name} — ${s.address || 'adresse inconnue'} — ${s.status}`).join('\n'));
      }

      if (sub === 'link-server') {
        const serviceId = interaction.options.getString('service_id');
        const name = interaction.options.getString('nom');
        const game = interaction.options.getString('jeu') || 'dayz_pc';
        const map = interaction.options.getString('map') || '';
        const whitelistPath = interaction.options.getString('whitelist_path') || '';
        const server = {
          id:`${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
          guildId: interaction.guildId,
          game, name, map, provider:'nitrado',
          nitradoId: serviceId, nitradoServiceId: serviceId,
          whitelistPath, whitelistEnabled: !!whitelistPath, shopEnabled:true, battlepassEnabled:true,
          createdAt:new Date().toISOString()
        };
        if(scope.isDayz(server)){const found=await require('./dashboard/lib/dayz-discovery.cjs').discover(secureStore.getGuildToken(db,interaction.guildId),server);Object.assign(server,{map:found.map,ip:found.ip,port:found.port,mapIdentity:found,...(found.game?{game:found.game,platform:found.platform}:{})});}scope.requireServer(db,interaction.guildId,server);
        cfg.servers = cfg.servers || [];
        cfg.servers.push(scope.newIdentity(server));
        db.connectedServers = db.connectedServers || [];
        db.connectedServers.push(scope.newIdentity(server));
        await saveDb(db);
        return interaction.editReply(`✅ Serveur Nitrado lié : **${name}**
Service ID: **${serviceId}**
Whitelist path: **${whitelistPath || 'non configuré'}**
Personnalise son image dans le dashboard → Serveurs.`);
      }

      if (sub === 'info') {
        const id = interaction.options.getString('service_id');
        const data = await api.getGameServer(id);
        return interaction.editReply('```json\n' + JSON.stringify(data, null, 2).slice(0, 1800) + '\n```');
      }

      if (sub === 'fileserver') {
        const id = interaction.options.getString('service_id');
        const data = await api.getFileServer(id);
        return interaction.editReply('```json\n' + JSON.stringify(data, null, 2).slice(0, 1800) + '\n```');
      }

      if (sub === 'restart') {
        const id = interaction.options.getString('service_id');
        const linked=scope.servers(db,interaction.guildId).filter(s=>String(s.nitradoId||s.nitradoServiceId||'')===String(id)&&require('./dashboard/lib/hosting.cjs').isNitrado(s));
        if(linked.length>1)throw Error('Plusieurs serveurs liés à ce service Nitrado : vérifie la configuration avant de redémarrer.');
        if(linked.length===1){const result=await require('./shared/restart-shop-worker').power({db,server:linked[0],action:'restart',actorId:interaction.user.id,loadDb,saveDb});return interaction.editReply('✅ '+result);}
        await api.restart(id);
        return interaction.editReply(`✅ Redémarrage demandé pour le service Nitrado **${id}** (aucun serveur lié au Shop).`);
      }

      if (sub === 'raw') {
        const endpoint = interaction.options.getString('endpoint');
        const data = await api.request(endpoint);
        return interaction.editReply('```json\n' + JSON.stringify(data, null, 2).slice(0, 1800) + '\n```');
      }
    }

    if (interaction.commandName === 'rcon') {
      if (!isAdmin(interaction)) return interaction.reply({ ephemeral:true, content:'❌ Admin uniquement.' });
      if(!interaction.deferred)await interaction.deferReply({ ephemeral:true });
      const sub = interaction.options.getSubcommand();
      const query = interaction.options.getString('serveur');
      const server = rconTools.findServer(db, interaction.guildId, query);
      if (!server) return interaction.editReply('❌ Serveur introuvable. Utilise `/serveur liste`.');
      let commande = interaction.options.getString('commande');
      if (sub === 'test') {
        const game = String(server.game || '').toLowerCase();
        commande = game === 'ark' ? 'ListPlayers' : game === 'palworld' ? 'ShowPlayers' : game === 'conan' ? 'listplayers' : 'players';
      }
      const response = await rconTools.send(server, commande);
      return interaction.editReply(`✅ RCON OK sur **${server.name}**\nCommande: \`${commande}\`\n\`\`\`\n${String(response || 'OK').slice(0,1800)}\n\`\`\``);
    }

    const quickLinks = {
      quetes: ['/quests-admin', '🎯 Ouvrir les Quêtes', 'Quêtes Extinction++ RSS'],
      rp: ['/rp', '🎭 Ouvrir le RP', 'Système RP Extinction++ RSS'],
      stats: ['/stats', '📊 Ouvrir les Stats', 'Statistiques Extinction++ RSS'],
      economy: ['/economy', '💰 Ouvrir Économie', 'Économie & Banque Extinction++ RSS'],
      tickets: ['/tickets', '🎫 Ouvrir Tickets', 'Tickets Extinction++ RSS'],
      leaderboard: ['/leaderboard', '🏆 Ouvrir Classements', 'Classements Extinction++ RSS'],
      ownerconfig: ['/owner-config', '🔑 Config propriétaire', 'Configuration propriétaire Discord Extinction++ RSS']
    };
    if (quickLinks[interaction.commandName]) {
      const [pathUrl, label, text] = quickLinks[interaction.commandName];
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(`${config.DASHBOARD_URL}${pathUrl}`).setLabel(label)
      );
      return interaction.reply({ ephemeral:true, content:text, components:[row] });
    }

    if (interaction.commandName === 'bank') {
      const sub = interaction.options.getSubcommand();
      const account = getBankAccount(db, interaction.guildId, interaction.user.id);

      if (sub === 'solde') {
        await saveDb(db);
        return interaction.reply({ ephemeral:true, content:`🏦 Banque RSS
Cash: **${account.cash || 0}**
Banque: **${account.bank || 0}**` });
      }

      if (sub === 'add') {
        if (!isAdmin(interaction)) return interaction.reply({ ephemeral:true, content:'❌ Admin uniquement.' });
        const target = interaction.options.getUser('joueur');
        const amount = interaction.options.getInteger('montant');
        const reason = interaction.options.getString('raison') || 'Ajout admin';
        if(!Number.isSafeInteger(amount)||amount<=0)return interaction.reply({ephemeral:true,content:'❌ Montant positif requis.'});
        const targetAccount = getBankAccount(db, interaction.guildId, target.id);
        targetAccount.bank = (targetAccount.bank || 0) + amount;
        addBankTransaction(db, { guildId: interaction.guildId, type:'admin_add', from: interaction.user.id, to: target.id, amount, reason });
        await saveDb(db);
        return interaction.reply({ ephemeral:true, content:`✅ ${amount} ajouté à la banque de ${target}.` });
      }

      if (sub === 'pay') {
        const target = interaction.options.getUser('joueur');
        const amount = interaction.options.getInteger('montant');
        const reason = interaction.options.getString('raison') || 'Paiement joueur';
        if (target.id === interaction.user.id) return interaction.reply({ ephemeral:true, content:'❌ Tu ne peux pas te payer toi-même.' });
        if (amount <= 0) return interaction.reply({ ephemeral:true, content:'❌ Montant invalide.' });
        if ((account.bank || 0) < amount) return interaction.reply({ ephemeral:true, content:'❌ Solde banque insuffisant.' });
        const targetAccount = getBankAccount(db, interaction.guildId, target.id);
        account.bank -= amount;
        targetAccount.bank = (targetAccount.bank || 0) + amount;
        addBankTransaction(db, { guildId: interaction.guildId, type:'player_pay', from: interaction.user.id, to: target.id, amount, reason });
        await saveDb(db);
        return interaction.reply({ ephemeral:true, content:`✅ Tu as payé **${amount}** à ${target}.` });
      }
    }

    if (interaction.commandName === 'ia') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'aide') {
        return interaction.reply({ ephemeral:true, content:'🤖 Assistant gratuit : utilise `/ia question message:...` pour demander de l’aide sur les cartes, groupes, saisons, quêtes et les fonctions du bot.' });
      }
      const msg = interaction.options.getString('message');
      if(!interaction.deferred)await interaction.deferReply({ ephemeral:true });
      const answer = await aiAnswer(msg);
      return interaction.editReply(`🤖 **Assistant Extinction++ RSS**
${answer}`);
    }

    if (interaction.commandName === 'interpol') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'signaler') {
        const db = await loadDb();
        db.interpol = db.interpol || [];
        const report = {
          id: `${Date.now()}_${interaction.user.id}`,
          guildId: interaction.guildId,
          reporter: interaction.user.id,
          player: interaction.options.getString('joueur'),
          reason: interaction.options.getString('raison'),
          status: 'pending',
          createdAt: new Date().toISOString()
        };
        db.interpol.push(report);
        await saveDb(db);
        return interaction.reply({ ephemeral:true, content:`🚓 Signalement Interpol enregistré pour **${report.player}**.` });
      }
    }

    if (interaction.commandName === 'alarme') {
      if (interaction.guildId!==process.env.GUILD_ID||interaction.channel?.parentId!=='1394335123398332559'||!interaction.memberPermissions?.has('Administrator')) return interaction.reply({ ephemeral:true, content:'❌ Admin uniquement.' });
      const db = await loadDb();
      db.alarms = db.alarms || [];
      const member=interaction.options.getUser('membre');
      if(!member||member.bot)return interaction.reply({ephemeral:true,content:'Sélectionne un membre humain.'});
      const target=require('./rss-dayz').targetServers(db,interaction.guildId).find(s=>s.id===interaction.options.getString('serveur')||require('./cmd-dayz-positions.cjs').target(s).key===interaction.options.getString('serveur').toLowerCase());
      if(!target)return interaction.reply({ephemeral:true,content:'Serveur Sakhal ou Nasdara requis.'});
      const alarm = {
        recipientUserId:member.id,
        id: `${Date.now()}`,
        guildId: interaction.guildId,
        serverId: target.id,
        name: interaction.options.getString('nom'),
        x: interaction.options.getNumber('x'),
        z: interaction.options.getNumber('z'),
        radius: interaction.options.getInteger('rayon'),
        allowed: [...(db.playerLinks||[]).filter(l=>l.guildId===interaction.guildId&&l.serverId===target.id&&l.userId===member.id&&l.verified).map(l=>l.uid),...(interaction.options.getString('autorises')||'').split(',').map(x=>x.trim()).filter(Boolean)],
        enabled: true,
        createdAt: new Date().toISOString()
      };
      db.alarms.push(alarm);
      await saveDb(db);
      return interaction.reply({ ephemeral:true, content:`🚨 Alarme créée : **${alarm.name}**.` });
    }

    if (interaction.commandName === 'serveur') {
      const cfg = getGuild(db, interaction.guildId, interaction.guild.name);
      const sub = interaction.options.getSubcommand();
      if (sub === 'ajouter') {
        if (!isAdmin(interaction)) return interaction.reply({ ephemeral:true, content:'❌ Admin uniquement.' });
        const game = interaction.options.getString('jeu');
        const name = interaction.options.getString('nom');
        const map = interaction.options.getString('map');
        const platform = interaction.options.getString('plateforme') || '';
        const nitradoId = interaction.options.getString('nitrado_id') || '';
        const ip = interaction.options.getString('ip') || '';
        const port = interaction.options.getString('port') || '';
        const provider = interaction.options.getString('provider') || (nitradoId ? 'nitrado' : 'other');
        const rconHost = interaction.options.getString('rcon_host') || ip || '';
        const rconPort = interaction.options.getInteger('rcon_port') || 0;
        const rconPassword = interaction.options.getString('rcon_password') || '';
        const rconProtocol=interaction.options.getString('rcon_protocol')||'';
        const image = interaction.options.getString('image') || '';require('./dashboard/lib/server-images.cjs').validateUrl(image);
        const server=scope.newIdentity({ id:`${Date.now()}_${Math.random().toString(36).slice(2,6)}`, game, name, map, platform, provider, nitradoId, nitradoServiceId:nitradoId, ip, port, rconHost, rconPort, rconProtocol, rconPassword:secureStore.encrypt(rconPassword), image, enabled:true, createdAt:new Date().toISOString() });if(scope.isDayz(server)&&server.provider==='nitrado'&&secureStore.getGuildToken(db,interaction.guildId)&&(server.ip||server.nitradoId)){const found=await require('./dashboard/lib/dayz-discovery.cjs').discover(secureStore.getGuildToken(db,interaction.guildId),server);Object.assign(server,{map:found.map,ip:found.ip,port:found.port,nitradoId:found.nitradoId,nitradoServiceId:found.nitradoId,mapIdentity:found,...(found.game?{game:found.game,platform:found.platform}:{})});}scope.requireServer(db,interaction.guildId,server);cfg.servers.push(server);
        await saveDb(db);
        return interaction.reply({ ephemeral:true, content:`✅ Serveur ajouté : **${name}** — ${game} — ${map}
Hébergeur: **${provider}**
Nitrado ID: **${nitradoId || 'non'}**
RCON: **${rconHost && rconPort && rconPassword ? 'configuré' : 'non configuré'}**` });
      }
      return interaction.reply({ ephemeral:true, content: cfg.servers.filter(s=>scope.allowedServer(db,interaction.guildId,s)).length ? cfg.servers.filter(s=>scope.allowedServer(db,interaction.guildId,s)).map(s=>`• **${s.id}** — **${s.name}** — ${s.game} — ${s.map} — ${s.provider || 'other'} — Nitrado:${s.nitradoId || s.nitradoServiceId || 'non'} — RCON:${(s.rconHost && s.rconPort) ? 'oui' : 'non'}`).join('\n') : 'Aucun serveur.' });
    }

    if (interaction.commandName === 'whitelist-panel') {
      if (!isAdmin(interaction)) return interaction.reply({ ephemeral:true, content:'❌ Admin uniquement.' });
      const server = interaction.options.getString('serveur');
      const map = interaction.options.getString('map');
      const salon = interaction.options.getChannel('salon');
      const label = interaction.options.getString('label') || `Whitelist ${map}`;
      await salon.send({
        content:`🛡️ **${label}**\nClique sur le bouton pour faire ta demande.`,
        components:[new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`wlpanel_|${server}|${map}`).setLabel(label).setStyle(ButtonStyle.Success)
        )]
      });
      return interaction.reply({ ephemeral:true, content:`✅ Panneau envoyé dans ${salon}.` });
    }

    // Vehicle administration is strictly scoped to this Discord, never the global project founder.
    if(interaction.isChatInputCommand()&&['vehicule','annuler'].includes(interaction.commandName)){
      if(!interaction.guildId)throw Error('Commande disponible dans un Discord.');
      const v=require('./dashboard/lib/vehicle-ce.cjs'),g=interaction.guildId,u=interaction.user.id,admin=interaction.guild?.ownerId===u||Boolean(interaction.memberPermissions?.has(PermissionFlagsBits.Administrator));
      if(interaction.commandName==='vehicule'){
        const target=interaction.options.getUser('joueur'),all=interaction.options.getBoolean('toutes')===true;
        if((target&&target.id!==u||all)&&!admin)throw Error('Administration de ce Discord requise.');
        const rows=v.list(db,g,u,admin&&(all||!!target)).filter(d=>!target||d.userId===target.id).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
        const per=7,pages=Math.max(1,Math.ceil(rows.length/per)),page=Math.min(pages,interaction.options.getInteger('page')||1);
        return interaction.reply({content:rows.length?'**Commandes véhicules • page '+page+'/'+pages+'**\n'+rows.slice((page-1)*per,page*per).map(d=>'• '+d.itemName+' — '+d.map+' — '+v.statusLabel(d.status)+'\nRéf. `'+d.id+'` — X '+d.x+' / Z '+d.z).join('\n'):'Aucune commande véhicule.',allowedMentions:{parse:[]}});
      }
      const d=v.cancel(db,g,interaction.options.getString('reference',true),{actorId:u,admin});
      await saveDb(db);
      return interaction.reply({content:d.status==='cancelled'?'Commande annulée avant installation. Si un achat a été payé, remboursement unique enregistré.':d.status==='vehicle_cancelled'?'Commande déjà annulée : respawn désactivé.':'Annulation enregistrée. Le bot désactivera le respawn de ce véhicule au prochain redémarrage qu’il traite. Pas de remboursement d’un véhicule déjà installé ; retrait du véhicule existant non garanti.',allowedMentions:{parse:[]}});
    }
    if (interaction.commandName === 'shop'||catalogBuy||staffSub==='acheter') {
      const cfg = getGuild(db, interaction.guildId, interaction.guild.name);
      const sub = catalogBuy||staffSub==='acheter'?'buy':interaction.options.getSubcommand();
      if(sub==='test-vehicule'||sub==='valider-vehicule'){
        const g=interaction.guildId,u=interaction.user.id;
        if(!g||!(interaction.guild?.ownerId===u||interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)))throw Error('Administrateur de ce Discord uniquement.');
        const v=require('./dashboard/lib/vehicle-ce.cjs');
        if(sub==='test-vehicule'){
          const item=cfg.shop.find(i=>i.id===interaction.options.getString('id',true)&&i.cmdVehicle&&i.cmdCatalog);
          if(!item||!scope.itemAllowed(db,g,item))throw Error('Fiche véhicule introuvable sur ce Discord.');
          const server=rconTools.findServer(db,g,item.serverId);if(!server||server.id!==item.serverId)throw Error('Serveur du véhicule introuvable.');
          const s={...server,guildId:g};
          if(!require('./shared/cmd-shop-ground-test.cjs').empty(await require('./dashboard/lib/panel-api.cjs').status(db,s)))throw Error('Le serveur doit être vide pour préparer le test.');
          const d=v.queueTest(db,s,item,u,{x:interaction.options.getInteger('x',true),z:interaction.options.getInteger('z',true)});
          await saveDb(db);return interaction.reply('Test gratuit réservé. Référence : '+d.id+' — lance Redémarrer via le bot sur serveur vide. En jeu, déplace le véhicule, redémarre normalement, vérifie sa position et l’absence de doublon puis détruis-le et vérifie son retour au point initial. Confirme avec /shop valider-vehicule. Aucun débit.');
        }
        const d=v.confirmTest(db,g,interaction.options.getString('reference',true),u,{persisted:interaction.options.getBoolean('persistance',true),respawned:interaction.options.getBoolean('respawn',true)});
        await saveDb(db);return interaction.reply('Test physique enregistré. Le véhicule de test sera désactivé au prochain redémarrage du bot. La vente de cette classe sur ce serveur pourra alors être activée.');
      }
      if (['test-sol','valider-sol','test-pass','valider-pass','test-cadenas','valider-cadenas'].includes(sub)) {
        if(!isAdmin(interaction)||interaction.guildId!==String(process.env.GUILD_ID||''))throw Error('Réservé aux administrateurs CMD EXTINCTION.');
        const g=interaction.guildId, targetKey=interaction.options.getString('serveur',true);
        const s=require('./shared/rss-dayz').targetServers(db,g).find(s=>require('./shared/cmd-dayz-positions.cjs').target(s)?.key===targetKey);
        if(!s)throw Error('Serveur CMD introuvable.');
        const test=require('./shared/cmd-shop-ground-test.cjs'),server={...s,guildId:g};
        const fullPass=sub==='test-pass'||sub==='valider-pass',locks=sub==='test-cadenas'||sub==='valider-cadenas';
        if(!interaction.deferred)await interaction.deferReply({ephemeral:true});
        if(sub==='test-sol'||sub==='test-pass'||sub==='test-cadenas'){
          if(interaction.options.getBoolean('redemarrages',true)!==true)throw Error('Confirme les deux redémarrages avant de lancer ce test.');
          let x=locks?null:interaction.options.getInteger('x'),z=locks?null:interaction.options.getInteger('z');
          if((fullPass||locks)&&x==null&&z==null){const p=require('./dashboard/lib/dayz-positions.cjs').latest(db,g,server,interaction.user.id);x=Math.round(p.x);z=Math.round(p.z);}
          const b=await test.queue(db,g,server,interaction.user.id,x,z,{fullPass,locks});
          await saveDb(db);
          return interaction.editReply('Test gratuit réservé. Référence : '+b.id+' — deux redémarrages sur serveur vide, ne te reconnecte pas avant la fin du nettoyage. Point X '+x+' / Z '+z+'. Retrouve '+(locks?'les 10 cadenas digitaux puis /shop valider-cadenas.':fullPass?'TOUS les objets : '+b.ceOrder.items.map(i=>i.className).join(', ')+' puis /shop valider-pass.':'le bandage en jeu puis /shop valider-sol.')+' Aucun débit.');
        }
        if(interaction.options.getBoolean(locks?'cadenas-retrouves':fullPass?'objets-retrouves':'bandage-retrouve',true)!==true)throw Error('Confirmation physique de tous les objets du lot requise.');
        const b=test.confirm(db,g,server,interaction.options.getString('reference',true),interaction.user.id,{fullPass,locks});
        const status=catalog.sync(db,g,require('./shared/rss-dayz').targetServers(db,g).map(s=>({...s,guildId:g})));
        await saveDb(db);
        return interaction.editReply('Livraison au sol validée : '+targetKey+' · '+status.ready+' articles prêts sur les serveurs CMD. Seules les classes testées sont activées. Référence : '+b.id);
      }
      if (sub === 'create') {
        if (!isAdmin(interaction)) return interaction.reply({ ephemeral:true, content:'❌ Admin uniquement.' });
        const item = {
          id:`${Date.now()}_${Math.random().toString(36).slice(2,7)}`,
          game:interaction.options.getString('jeu'),
          server:interaction.options.getString('serveur'),
          map:interaction.options.getString('map'),
          name:interaction.options.getString('name'),
          category:interaction.options.getString('category'),
          price:interaction.options.getInteger('price'),
          type:interaction.options.getString('type') || 'item',
          blueprint:interaction.options.getString('blueprint') || '',
          hidden:false,
          createdAt:new Date().toISOString()
        };
        scope.requireItem(db,interaction.guildId,item);cfg.shop.push(item);
        await saveDb(db);
        return interaction.reply({ ephemeral:true, content:`✅ Item créé : **${item.name}**\nID: **${item.id}**` });
      }
      if (sub === 'list') {
        const game = interaction.options.getString('jeu');
        const server = interaction.options.getString('serveur');
        let items = (cfg.shop || []).filter(i=>scope.itemAllowed(db,interaction.guildId,i));
        if (game) items = items.filter(i=>i.game===game);
        if (server) items = items.filter(i=>String(i.serverId||i.server||'').toLowerCase()===server.toLowerCase());
        if(items.some(i=>i.cmdCatalog&&!i.hidden))return interaction.reply(catalogUI.root(db,interaction.guildId,shopUrl?.toString()));
        items=items.filter(i=>!i.hidden&&i.enabled!==false);
        return interaction.reply({ ephemeral:true, content:items.length ? items.slice(0,15).map(i=>`• **${i.id}** — ${i.name} — ${i.price} coins — ${i.server} / ${i.map}`).join('\n').slice(0,1900) : 'Aucun item.' });
      }
      if (sub === 'recompense' || sub === 'retirer') {
        const item = cfg.shop.find(row => row.id === interaction.options.getString('id', true));
        if (!item || !scope.itemAllowed(db,interaction.guildId,item) || item.deliveryMode !== 'dayz_restart' || item.hidden || item.enabled === false) {
          throw new Error('Article DayZ actif au redémarrage introuvable.');
        }
        const server = rconTools.findServer(db, interaction.guildId, item.serverId || item.server);
        if (!server || server.game !== 'dayz_ps') throw new Error('Serveur DayZ PlayStation requis.');
        const rewards = require('./dashboard/lib/dayz-reward-orders.cjs');
        if (sub === 'recompense') {
          if (!isAdmin(interaction)) return interaction.reply('Admin uniquement.');
          rewards.assign(cfg, item.id, interaction.options.getString('source', true), interaction.options.getInteger('palier', true));
          await saveDb(db);
          return interaction.reply('Récompense associée à ' + item.name + '.');
        }
        const position = require('./shared/cmd-dayz-positions.cjs').choose(db,interaction.guildId,server,interaction.user.id,{
          x: interaction.options.getInteger('x'),
          y: interaction.options.getNumber('y'),
          z: interaction.options.getInteger('z')
        });
        const order = rewards.claim(db, {
          guildId: interaction.guildId, userId: interaction.user.id, cfg, item, server, position
        });
        await saveDb(db);
        return interaction.reply('Récompense réservée pour le prochain redémarrage lancé par le bot. Référence : ' + order.id);
      }
      if (sub === 'buy') {
        const id = catalogBuy?interaction.customId.split(':')[2]:interaction.options.getString('id');
        const playerId = catalogBuy||staffMode?null:interaction.options.getString('playerid');
        const x = catalogBuy?null:interaction.options.getInteger('x');
        const z = catalogBuy?null:interaction.options.getInteger('z');
        const y = catalogBuy?null:interaction.options.getNumber('y');
        let item = (cfg.shop || []).find(i=>i.id===id);
        if (!item||!scope.itemAllowed(db,interaction.guildId,item)) return interaction.reply({ ephemeral:true, content:'❌ Article ou carte non disponible sur ce Discord. Aucun débit.' });

        if(staffMode&&!item.cmdCatalog)throw Error('Article DayZ du catalogue requis.');
        if(catalogBuy&&(!item.cmdCatalog||String(staffMode?0:item.price)!==interaction.customId.split(':')[3]))return interaction.reply({ephemeral:true,content:'Le prix ou l’article a changé. Recharge le shop.'});
        if(item.cmdCatalog){
          const quantity=catalogBuy?Number(interaction.customId.split(':')[4]||1):(interaction.options.getInteger('quantite')??1);
          const orderId=catalogBuy?'cmd-order-'+require('node:crypto').createHash('sha256').update([interaction.guildId,interaction.user.id,interaction.message.id,id,...(staffMode?['staff']:[])].join(':')).digest('hex').slice(0,32):(staffMode?'staff-order-':'discord-order-')+interaction.id;
          const order=await appStore.transact(dbPath,live=>require('./dashboard/lib/dayz-checkout.cjs').checkout(live,{guildId:interaction.guildId,userId:interaction.user.id,roles:adminShop.memberRoles(interaction.member),staff:staffMode,itemId:id,quantity,expectedUnitPrice:catalogBuy?Number(interaction.customId.split(':')[3]):undefined,position:{x,y,z},source:'discord',orderId}));
          return interaction.reply({ephemeral:true,content:(order.alreadyRecorded?'Commande déjà enregistrée : ':'✅ Commande enregistrée : ')+order.itemName+' × '+order.quantity+' — '+catalog.formatPrice(order.price)+'\n'+order.map+' · X '+order.x+' / Z '+order.z+'\nRéférence : '+order.id+'\nLivraison au prochain redémarrage préparé par le bot.'+(order.deliveryMode==='dayz_vehicle_ce'?' Respawn permanent au point initial ; /vehicule commandes · /annuler commande-vehicule.':'')});
        }
        if(item.hidden || item.enabled===false)return interaction.reply({ephemeral:true,content:'❌ Article indisponible.'});
        require('./dashboard/lib/multigame.cjs').validate({...item,serverId:item.serverId||item.server},db,interaction.guildId);
        const shopServer=rconTools.findServer(db,interaction.guildId,item.serverId||item.server);if(shopServer&&(shopServer.enabled===false||shopServer.shopEnabled===false))throw new Error('Boutique désactivée sur ce serveur.');
        if(!Number.isSafeInteger(item.price)||item.price<0)throw new Error('Prix invalide.');
        const orderQuantity=catalogBuy?Number(interaction.customId.split(':')[4]||1):(interaction.options.getInteger('quantite')??1);
        item=catalog.withQuantity(item,orderQuantity);
        let staffAudit={};if(staffMode){const free=adminShop.freeOrder(item,staffRole,interaction.user.id);item=free.item;staffAudit=free.audit;}
        const account=staffMode?null:getBankAccount(db,interaction.guildId,interaction.user.id);
        if(account&&account.bank<item.price)return interaction.reply({ephemeral:true,content:'❌ Solde banque insuffisant.'});
        const idOrder=catalogBuy?'cmd-order-'+require('node:crypto').createHash('sha256').update([interaction.guildId,interaction.user.id,interaction.message.id,id,...(staffMode?['staff']:[])].join(':')).digest('hex').slice(0,32):staffMode?'staff-order-'+interaction.id:require('node:crypto').randomUUID();
        if((db.shopPurchases||[]).some(o=>o.id===idOrder))return interaction.reply({ephemeral:true,content:'Cette commande a déjà été enregistrée.'});
        const purchase={id:idOrder,guildId:interaction.guildId,userId:interaction.user.id,itemId:id,itemName:item.name,game:item.game,server:item.serverId||item.server,map:item.map,x,z,...(Number.isFinite(y)?{y}:{}),price:item.price,unitPrice:item.unitPrice,orderQuantity:item.orderQuantity,status:'awaiting_staff',...staffAudit,createdAt:new Date().toISOString()};
        const delivery={...purchase,serverId:item.serverId||item.server};
        const bridgeServer=item.deliveryMode==='bridge'?rconTools.findServer(db,interaction.guildId,item.serverId||item.server):null;
        if(item.deliveryMode==='bridge'){
          if(!bridgeServer?.bridgeEnabled||!bridgeServer.bridgeState?.capabilities?.delivery||Date.parse(bridgeServer.bridgeState.checkedAt)<Date.now()-120000)throw new Error('L’adaptateur de livraison du serveur est absent ou hors ligne.');
          const link=require('./dashboard/lib/game-operations.cjs').linked;const identity=(db.playerLinks||[]).find(l=>l.guildId===interaction.guildId&&l.serverId===bridgeServer.id&&l.userId===interaction.user.id&&l.verified);
          if(!identity)throw new Error('Lie et vérifie ton compte du jeu avec /profil lier avant cet achat.');
          const contents=require('./dashboard/lib/shop-items.cjs').items(item);if(item.kitItems&&!bridgeServer.bridgeState.capabilities.kits)throw new Error('L’adaptateur installé ne prend pas en charge les kits.');
          Object.assign(delivery,{serverId:bridgeServer.id,playerUid:identity.uid,className:contents[0].className,quantity:contents[0].quantity,items:contents,status:'bridge_queued'});purchase.status='bridge_queued';
        }
        let cfPrepared;if(item.deliveryMode==='cftools'){const server=rconTools.findServer(db,interaction.guildId,item.serverId||item.server);if(!server)throw new Error('Serveur DayZ PC introuvable.');const identity=(db.playerLinks||[]).find(l=>l.guildId===interaction.guildId&&l.serverId===server.id&&l.userId===interaction.user.id&&l.verified);if(!identity)throw new Error('Identité du jeu vérifiée requise.');cfPrepared=await require('./dashboard/lib/external-admin.cjs').cfDelivery({...server,guildId:interaction.guildId},identity,item);purchase.status=delivery.status='processing';}
        if(item.deliveryMode==='bridge_restart'){if(!shopServer)throw new Error('Serveur ARK introuvable.');Object.assign(delivery,require('./dashboard/lib/restart-shop.cjs').prepareBridge(db,{...shopServer,guildId:interaction.guildId},item,{x,y,z}));purchase.status='bridge_queued';Object.assign(purchase,{x,y,z,deliveryMode:'bridge_restart'});}
        if(item.deliveryMode==='dayz_vehicle_ce'){
          if(!shopServer||shopServer.id!==item.serverId||!item.cmdVehicle||!item.cmdCatalog)throw Error('Serveur ou véhicule officiel introuvable.');
          const s={...shopServer,guildId:interaction.guildId};
          if(s.game==='dayz_ps')require('./dashboard/lib/dayz-reward-orders.cjs').verifiedLink(db,interaction.guildId,s.id,interaction.user.id);
          const pos=x==null&&z==null?require('./shared/cmd-dayz-positions.cjs').latest(db,interaction.guildId,s,interaction.user.id):{x,z};
          const prepared=require('./dashboard/lib/vehicle-ce.cjs').prepare(db,s,item,pos,idOrder);
          Object.assign(delivery,prepared);Object.assign(purchase,prepared);
        }
        if(item.deliveryMode==='dayz_restart'){if(!shopServer)throw new Error('Serveur DayZ introuvable.');if(shopServer.game==='dayz_ps')require('./dashboard/lib/dayz-reward-orders.cjs').verifiedLink(db,interaction.guildId,shopServer.id,interaction.user.id);const position=require('./shared/cmd-dayz-positions.cjs').choose(db,interaction.guildId,shopServer,interaction.user.id,{x,y,z});Object.assign(delivery,require('./dashboard/lib/restart-shop.cjs').prepare(db,{...shopServer,guildId:interaction.guildId},item,position),position);purchase.status='restart_queued';Object.assign(purchase,{...position,deliveryMode:'dayz_restart'});}
        const automatic=(!item.deliveryMode||item.deliveryMode==='rcon')&&item.game==='ark'&&!!item.blueprint&&!!playerId;
        let arkServer;
        if(automatic){arkServer=rconTools.findServer(db,interaction.guildId,item.serverId||item.server);if(!arkServer||arkServer.game!=='ark')throw new Error('Serveur ARK lié introuvable.');rconTools.getRconConfig(arkServer);purchase.status=delivery.status='processing';}
        if(account){
          account.bank-=item.price;
          addBankTransaction(db,{guildId:interaction.guildId,userId:interaction.user.id,to:interaction.user.id,amount:-item.price,type:'shop_purchase',reason:item.name+' × '+item.orderQuantity,orderId:idOrder});
        }
        (db.shopPurchases||=[]).push(purchase);(db.deliveries||=[]).push(delivery);
        await saveDb(db);
        if(cfPrepared){let error;try{await cfPrepared.execute();}catch(e){error=e;}const current=await loadDb();for(const list of [current.shopPurchases,current.deliveries]){const row=list.find(r=>r.id===idOrder);row.status=error?'delivery_uncertain':'cftools_acknowledged';}await saveDb(current);return interaction.reply({ephemeral:true,content:error?`Commande ${idOrder} : livraison GameLabs non confirmée. Le staff doit vérifier avant toute nouvelle tentative.`:`Commande ${idOrder} acquittée par CFTools GameLabs. Vérifie ton inventaire en jeu.`});}
        if(automatic){
          let response,error;
          try{response=await giveArkItem(arkServer,playerId,item.blueprint,1);}catch(e){error=e;}
          const current=await loadDb();
          for(const list of [current.shopPurchases,current.deliveries]){const row=list.find(r=>r.id===idOrder);row.status=error?'delivery_uncertain':'rcon_acknowledged';}
          await saveDb(current);
          return interaction.reply({ephemeral:true,content:error?`⚠️ Commande ${idOrder} : livraison à vérifier par le staff avant toute nouvelle tentative. Paiement conservé pour éviter une double livraison.`:`✅ Banque débitée. Commande ARK acquittée pour **${item.name}**. Vérifie l’inventaire en jeu.`});
        }
        if(item.deliveryMode==='dayz_vehicle_ce')return interaction.reply({ephemeral:true,content:'🚗 Commande véhicule '+idOrder+' enregistrée'+(staffMode?' · STAFF 0 €':'')+' — X '+purchase.x+' / Z '+purchase.z+'. Installation au prochain redémarrage compatible (bot ou Nitrado si activé). Le point initial reste celui du respawn. Suivi : /vehicule commandes · Annulation : /annuler commande-vehicule.'});
        if(item.deliveryMode==='dayz_restart')return interaction.reply({ephemeral:true,content:`Commande ${idOrder} (×${item.orderQuantity}, ${catalog.formatPrice(item.price)}) réservée pour X ${purchase.x}, altitude ${purchase.y==null?'automatique au sol':'Y '+purchase.y}, Z ${purchase.z}. Elle sera préparée au prochain démarrage ou redémarrage compatible (bot, planification ou Nitrado si la détection est activée). Le staff confirmera son apparition en jeu.`});
        if(['bridge','bridge_restart'].includes(item.deliveryMode))return interaction.reply({ephemeral:true,content:`Achat ${idOrder} enregistré. Livraison en attente de l’adaptateur du jeu ; consulte son état dans Livraisons.`});
        await sendLog(interaction,`🛒 Commande ${idOrder} — <@${interaction.user.id}> — ${item.name} — livraison manuelle sur ${item.server}`);
        return interaction.reply({ephemeral:true,content:`✅ ${staffMode?'Commande staff gratuite enregistrée':'Achat enregistré et banque débitée'} : **${item.name}**. Livraison par le staff en attente. Référence : ${idOrder}`});
      }
    }

    if (interaction.commandName === 'event') {
      if(!isAdmin(interaction))return interaction.reply({ephemeral:true,content:'❌ Admin uniquement.'});
      const sub = interaction.options.getSubcommand();
      const game = interaction.options.getString('jeu');
      const server = interaction.options.getString('serveur');
      if (sub === 'kill') {
        const killer = interaction.options.getString('killer');
        const victim = interaction.options.getString('victim');
        const weapon = interaction.options.getString('weapon') || 'arme inconnue';
        const distance = interaction.options.getInteger('distance');
        addEvent(db, interaction.guildId, { type:'kill', game, server, killer, victim, weapon, distance });
        await saveDb(db);
        await sendLog(interaction, `☠️ **Kill Feed** — ${server}\n**${killer}** → **${victim}** avec **${weapon}**${distance ? ` à ${distance}m` : ''}`);
        return interaction.reply({ ephemeral:true, content:'✅ Kill ajouté.' });
      }
      const pseudo = interaction.options.getString('player') || interaction.options.getString('pseudo');
      addEvent(db, interaction.guildId, { type:sub, game, server, player:pseudo });
      await saveDb(db);
      return interaction.reply({ ephemeral:true, content:`✅ ${sub} enregistré.` });
    }

    if (interaction.commandName === 'battlepass') {
      const bp=battlepass.config(db,interaction.guildId),season=battlepass.active(bp);
      if(bp.seasons?.length&&!season)return interaction.reply({ephemeral:true,content:'🎖️ Aucune saison active. Les saisons précédentes sont conservées.'});
      const progress=battlepass.progress(db,interaction.guildId,interaction.user.id,season),levels=season?.levels||bp.levels||[];
      const dates=season?`\nDu ${new Date(season.startsAt).toLocaleString('fr-FR',{timeZone:'Europe/Paris'})} au ${new Date(season.endsAt).toLocaleString('fr-FR',{timeZone:'Europe/Paris'})}`:'';
      return interaction.reply({ephemeral:true,content:`🎖️ ${season?.name||bp.name||'Battle Pass historique'} — ${progress.xp} XP${dates}\n${levels.length?levels.map(l=>`Niveau ${l.level} : ${l.xp} XP — ${l.reward||0} banque${l.premium?' (piste premium)':progress.claimed?.includes(l.id)?' ✅':''}`).join('\n').slice(0,1600):'Aucun niveau configuré.'}`});
    }
    if (interaction.commandName === 'quetes-suivi' && ['quotidienne','photo','verifier'].includes(interaction.options.getSubcommand())) {
      const daily=require('./dashboard/lib/rss-daily-quests.cjs'),sub=interaction.options.getSubcommand();
      if(sub==='quotidienne'){
        if(interaction.channelId!==daily.CHANNEL_ID)throw new Error('Utilise le salon <#'+daily.CHANNEL_ID+'>.');
        const s=rconTools.findServer(db,interaction.guildId,interaction.options.getString('serveur'));
        if(!s||s.enabled===false||!/dayz/i.test(String(s.game||'')))throw new Error('Serveur DayZ introuvable.');
        const category=interaction.options.getString('categorie');
        const pool=(db.quests||[]).filter(q=>q.guildId===interaction.guildId&&q.enabled!==false&&(!q.serverId||[s.id,s.name].includes(q.serverId))&&String(q.category||q.kind||'').toLowerCase()===category);
        if(!pool.length)throw new Error('Aucune mission '+category+' configurée pour ce serveur. Ajoute les objectifs depuis le dashboard.');
        const template=pool[Math.floor(Math.random()*pool.length)];
        const objectives=Array.isArray(template.objectives)?template.objectives:(template.objective?[template.objective]:[]);
        const map=String(s.map||s.mapName||s.name);
        // Persist before sending a DM; failure to DM must not award or duplicate a quest.
        const q=daily.assign(db,{guildId:interaction.guildId,userId:interaction.user.id,serverId:s.id,map,category,objectives});
        await saveDb(db);
        const msg='📜 **Quête quotidienne EXTINCTION++ RSS**\\nCarte : '+map+'\\nCatégorie : '+category+'\\n'+objectives.map((o,n)=>(n+1)+'. '+o).join('\\n')+'\\nRécompense : 5 000 € après validation\\nID : '+q.id+'\\nEnvoie tes captures avec /quete photo dans le serveur.';
        const sent=await interaction.user.send({content:msg,allowedMentions:{parse:[]}}).then(()=>true).catch(()=>false);
        return interaction.reply({ephemeral:true,content:sent?'📩 Quête envoyée en message privé.':'⚠️ Quête enregistrée, mais tes messages privés Discord sont fermés. ID : '+q.id});
      }
      if(sub==='photo'){
        const photo=interaction.options.getAttachment('photo');
        if(!photo?.contentType?.startsWith('image/'))throw new Error('Une image est requise.');
        const proof=daily.submitProof(db,{guildId:interaction.guildId,userId:interaction.user.id,questId:interaction.options.getString('id'),objectiveIndex:interaction.options.getInteger('objectif')-1,attachmentUrl:photo.url});
        await saveDb(db);
        return interaction.reply({ephemeral:true,content:'📸 Photo enregistrée. Vérification en attente. ID preuve : '+proof.id});
      }
      if(!isAdmin(interaction))throw new Error('Validation réservée aux administrateurs.');
      const result=daily.review(db,{guildId:interaction.guildId,questId:interaction.options.getString('id'),proofId:interaction.options.getString('preuve'),approved:interaction.options.getString('decision')==='approve',reviewerId:interaction.user.id});
      await saveDb(db);
      return interaction.reply({ephemeral:true,content:result.complete?'✅ Quête terminée : 5 000 € crédités.':'✅ Preuve traitée.'});
    }
    if (interaction.commandName === 'quetes-suivi') {
      const selectedGame=interaction.options.getString('jeu')?require('./dashboard/lib/games.cjs').normalize(interaction.options.getString('jeu')):null,serverQuery=interaction.options.getString('serveur');const selectedServer=serverQuery?rconTools.findServer(db,interaction.guildId,serverQuery):null;if(serverQuery&&!selectedServer)throw new Error('Serveur introuvable.');
      const quests=(db.quests||[]).filter(q=>q.guildId===interaction.guildId&&q.enabled!==false&&(!selectedGame||!q.game||q.game===selectedGame)&&(!selectedServer||!q.serverId||[selectedServer.id,selectedServer.name].includes(q.serverId)));
      if(interaction.options.getSubcommand()==='liste')return interaction.reply({ephemeral:true,content:quests.length?quests.map(q=>{const key=require('./dashboard/lib/quests.cjs').period(q);const progress=(db.questProgress||[]).find(p=>p.guildId===interaction.guildId&&p.userId===interaction.user.id&&p.questId===q.id&&p.periodKey===key);return `**${q.title}** — ${q.game||'Tous jeux'} / ${q.serverId||'Tous serveurs'} — ${q.objective||''} — ${q.reward||0} banque / ${q.xp||0} XP — ${q.type||'once'}${q.eventType&&q.eventType!=='manual'?` — ${progress?.count||0}/${q.target}`:''} — ID : ${q.id}`;}).join('\n').slice(0,1900):'Aucune quête active.'});
      const questId=interaction.options.getString('id'),photo=interaction.options.getAttachment('photo');
      const quest=quests.find(q=>q.id===questId);
      if(!quest||!photo)return interaction.reply({ephemeral:true,content:'❌ ID de quête active et photo de preuve requis.'});
      if(quest.eventType&&quest.eventType!=='manual')throw new Error('Cette quête progresse automatiquement depuis les événements du jeu.');
      const periodKey=require('./dashboard/lib/quests.cjs').period(quest);if(require('./dashboard/lib/quests.cjs').awarded(db,interaction.guildId,interaction.user.id,quest,periodKey))throw new Error('Quête déjà récompensée pour cette période.');
      if((db.questProofs||[]).some(p=>p.guildId===interaction.guildId&&p.userId===interaction.user.id&&p.questId===questId&&p.status==='pending'&&(p.periodKey||'once')===periodKey))throw new Error('Une preuve attend déjà la validation du staff.');
      (db.questProofs||=[]).push({periodKey,game:quest.game,serverId:quest.serverId,id:require('node:crypto').randomUUID(),guildId:interaction.guildId,userId:interaction.user.id,questId,photo:photo.url,status:'pending',createdAt:new Date().toISOString()});
      await saveDb(db);return interaction.reply({ephemeral:true,content:'✅ Preuve enregistrée pour validation par le staff.'});
    }
    return interaction.reply({ephemeral:true,content:'Cette commande n’est pas reconnue. Mets les commandes Discord à jour.'});

  } catch (e) {
    console.error(e);
    if (interaction.deferred || interaction.replied) return interaction.editReply(`❌ ${String(e.message||'Action impossible.').slice(0,300)}`);
    return interaction.reply({ ephemeral:true, content:`❌ ${String(e.message||'Action impossible.').slice(0,300)}` });
  }
});

async function startDiscord(){try{const a=await client.rest.setToken(config.DISCORD_TOKEN).get('/oauth2/applications/@me');console.info('RSS DISCORD INTERACTION ROUTING '+JSON.stringify({applicationId:a.id,interactionsEndpointConfigured:Boolean(a.interactions_endpoint_url),botUserId:client.user?.id||null}));const enabled=Boolean(Number(a.flags||0)&((1<<18)|(1<<19)));if(enabled)client.options.intents.add(GatewayIntentBits.MessageContent);console.log('RSS NEURIA message_content='+enabled+(enabled?'':' (bouton ou mention disponibles)'));}catch(e){console.warn('RSS NEURIA intent check unavailable',e.code||e.name);}await client.login(config.DISCORD_TOKEN);}startDiscord().catch(e=>{console.error('Discord login failed',e.code||e.name);process.exit(1);});

async function publishOfficialPortal(bot){
 const channel=await bot.channels.fetch('1585560441697079326');
 if(!channel?.messages?.fetch)return;
 const url='https://cmd-extinction-dayz-production.up.railway.app/?', marker='🌐 Site officiel — CMD EXTINCTION DAYZ';
 const recent=await channel.messages.fetch({limit:100});
 const existing=recent.find(m=>m.author.id===bot.user.id&&m.content===marker);

 const archivePool=await appStore.ready();await archivePool.query('CREATE TABLE IF NOT EXISTS cmd_portal_archive (source_id text PRIMARY KEY, filename text NOT NULL, image bytea NOT NULL)');const sourceId='1587904910962331770';let entry=(await archivePool.query('SELECT filename,image FROM cmd_portal_archive WHERE source_id=$1',[sourceId])).rows[0];let bytes=entry?.image||null;let filename=entry?.filename||'portal.png';if(!bytes){const state=await loadDb();const saved=state.officialPortalArchive?.[sourceId];if(saved?.base64){bytes=Buffer.from(saved.base64,'base64');filename=saved.filename||filename;}}
 if(!bytes){
 let source=existing?.attachments.size?existing:await channel.messages.fetch('1587904910962331770').catch(()=>null);
 if(!source){for(const c of channel.guild.channels.cache.values()){if(c.id===channel.id||!c.messages?.fetch)continue;source=await c.messages.fetch('1587904910962331770').catch(()=>null);if(source)break;}}
 const a=source?.attachments.find(a=>a.contentType?.startsWith('image/')||/\.(png|jpe?g|gif|webp)$/i.test(a.name||''));
 const image=a?.url||source?.embeds.find(e=>e.image?.url)?.image?.url;
 if(!image)throw Error('Portal source image missing');
 const res=await fetch(image,{signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('Portal image HTTP '+res.status);
 bytes=Buffer.from(await res.arrayBuffer());
 if(!bytes.length||bytes.length>8*1024*1024)throw Error('Portal image size');
filename=a?.name||'portal.png';}if(!entry){await archivePool.query('INSERT INTO cmd_portal_archive(source_id,filename,image) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[sourceId,filename,bytes]);entry=(await archivePool.query('SELECT filename,image FROM cmd_portal_archive WHERE source_id=$1',[sourceId])).rows[0];if(!entry?.image?.equals(bytes))throw Error('archive verification failed');console.log('OFFICIAL PORTAL ARCHIVED IN SEPARATE TABLE '+sourceId+' bytes='+bytes.length);}
 if(existing?.attachments.size&&existing.components.length)return;
 const payload={content:marker,files:[{attachment:bytes,name:filename}],components:[{type:1,components:[{type:2,style:5,label:'Accéder au site officiel',emoji:{name:'🌐'},url}]}],allowedMentions:{parse:[]}};
 const posted=existing?await existing.edit(payload):await channel.send(payload);
 console.log('OFFICIAL PORTAL PUBLISHED '+posted.id+' channel='+channel.id);
}

