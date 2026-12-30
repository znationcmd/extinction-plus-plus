'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const {build}=require('./cmd-dayz-passes.cjs');
const published=require('../dashboard/lib/cmd-dayz-track.cjs');
const channels={battle:'1586731846085906562',season:'1586732973695438918'};
const themes={
 sakhal:{track:'battle',map:'Sakhal',title:'❄️ PASS DE COMBAT • SAKHAL',color:0x75C9FF,file:'sakhal.webp',label:'Mon pass Sakhal',description:'Survis aux infectés dans le grand froid.'},
 nasdara:{track:'battle',map:'Nasdara',title:'☀️ PASS DE COMBAT • NASDARA',color:0xF58B32,file:'nasdara.webp',label:'Mon pass Nasdara',description:'Affronte les infectés dans le désert.'},
 season:{track:'season',title:'🏆 SEASON PASS • EXTINCTION',color:0xD4A54A,file:'season.webp',label:'Mon Season Pass',description:'Un parcours saisonnier commun à Sakhal et Nasdara.'}
};
const portal='https://cmd-extinction-dayz-production.up.railway.app/';
const statusLabels={active:'Actif',upcoming:'À venir',ended:'Historique',unpublished:'À configurer'};
function readTrack(db,guild,user,key){
 const t=themes[key],data=build(db,guild,user,Date.now(),t.map||null);
 return {data,p:data.tracks[t.track]};
}
function field(name,value,inline=false){return {name,value:String(value),inline};}
function dates(p){
 const start=Date.parse(p?.startsAt),end=Date.parse(p?.endsAt);
 return Number.isFinite(start)&&Number.isFinite(end)&&end>start
  ? '<t:'+Math.floor(start/1000)+':d> → <t:'+Math.floor(end/1000)+':d> · '+Math.ceil((end-start)/86400000)+' jours'
  : null;
}
async function publicPayload(key,db,guild){
 const t=themes[key],{p}=readTrack(db,guild,null,key);
 const fields=[field('Niveaux',p.status==='unpublished'?'À configurer':p.levels,true),field('État',statusLabels[p.status]||p.status,true)];
 if(dates(p))fields.push(field('Cycle',dates(p)));
 if(p.status==='active')fields.push(field('Récompenses','Crédits automatiques · objets de survie aux paliers bonus, retrait à la dernière position ADM vérifiée'));
 return {content:null,attachments:[],files:[{name:t.file,attachment:await fs.readFile(path.join(__dirname,'pass-assets',t.file))}],embeds:[{color:t.color,title:t.title,description:t.description,fields,image:{url:'attachment://'+t.file},footer:{text:'EXTINCTION++ RSS • PlayStation'}}],components:[{type:1,components:[{type:2,style:key==='season'?3:1,label:t.label,custom_id:'cmdpass:'+key}]}],allowedMentions:{parse:[]}};
}
const inFlight=new WeakMap();
function start(client,loadDb){
 if(inFlight.has(client))return inFlight.get(client);
 const task=refresh(client,loadDb).finally(()=>inFlight.delete(client));
 inFlight.set(client,task);return task;
}
async function findPanels(c,client,keys){
 const found=new Map();let before;
 while(true){
  const messages=await c.messages.fetch({limit:100,...(before?{before}:{})});
  for(const m of messages.values()){
   if(m.author.id!==client.user.id)continue;
   const buttons=m.components.flatMap(r=>r.components).map(b=>b.customId);
   // Reuse the original shared battle message for Sakhal.
   const key=keys.find(k=>buttons.includes('cmdpass:'+k))||(keys.includes('sakhal')&&buttons.includes('cmdpass:battle')?'sakhal':null);
   if(key&&!found.has(key))found.set(key,m);
  }
  if(found.size===keys.length||messages.size<100)return found;
  before=messages.last().id;
 }
}
async function refresh(client,loadDb){
 const db=await loadDb();
 if(!db)throw Error('Base indisponible');
 for(const [track,id] of Object.entries(channels)){
  try{
   const c=await client.channels.fetch(id);
   if(!c?.isTextBased()||!c.guildId||c.guildId!==String(process.env.GUILD_ID))continue;
   const keys=track==='battle'?['sakhal','nasdara']:['season'];
   const payloads=await Promise.all(keys.map(k=>publicPayload(k,db,c.guildId)));
   const existing=await findPanels(c,client,keys);
   for(const [n,key] of keys.entries()){
    const old=existing.get(key),message=old?await old.edit(payloads[n]):await c.send(payloads[n]);
    const p=readTrack(db,c.guildId,null,key).p;
    console.log('RSS pass panel '+key+' '+(old?'updated':'created')+' '+message.id+' (1 banner, 1 button; '+p.levels+' levels; '+p.status+')');
   }
  }catch(e){console.warn('RSS pass panel '+track,e.code||e.message);}
 }
}
async function handle(i,db,transact){
 if(!i.isButton()||!i.customId.startsWith('cmdpass:'))return false;
 let key=i.customId.split(':')[1];const collect=i.customId.endsWith(':items');if(key==='battle')key='sakhal';
 if(!Object.hasOwn(themes,key))return false;
 const t=themes[key];
 if(i.channelId!==channels[t.track]||i.guildId!==String(process.env.GUILD_ID)){await i.reply({ephemeral:true,content:'Salon non autorisé.'});return true;}
 if(collect){await i.deferReply({ephemeral:true});try{const r=await transact(live=>require('../dashboard/lib/cmd-dayz-pass-items.cjs').claim(live,i.guildId,i.user.id,key));await i.editReply('Objets réservés : '+r.queued+' · déjà réservés : '+r.already+' · en attente : '+r.pending+'. Dépôt au prochain redémarrage géré par le bot, à la dernière position ADM vérifiée. Si des objets restent en attente, connecte-toi sur la bonne carte et réessaie ; les classes et la livraison doivent être validées.');}catch(e){await i.editReply('Réservation indisponible : '+e.message);}return true;}
 const {data,p}=readTrack(db,i.guildId,i.user.id,key),progress=p.progress;
 const fields=[field('État',statusLabels[p.status]||p.status,true),field('Niveaux',p.status==='unpublished'?'À configurer':p.levels,true)];
 let description='Aucune progression vérifiée.';
 if(progress){
  const level=Math.max(0,Math.min(p.levels,progress.level)),filled=Math.floor(10*level/Math.max(1,p.levels));
  description='**NIVEAU '+level+' / '+p.levels+'**\n'+'█'.repeat(filled)+'░'.repeat(10-filled);
  fields.push(field(t.map?'XP enregistrée sur '+t.map:'XP de saison',progress.xp+' / '+p.maxXp,true));
  fields.push(field('Paliers attribués',progress.unlocked.length,true));
 }
 if(dates(p))fields.push(field('Cycle',dates(p)));
 fields.push(field('Cartes liées',data.verifiedMaps.join(', ')||'Aucune'));
 if(p.status==='active'){
  fields.push(field('Gagner de l’XP','Quêtes validées et présence vérifiée en jeu.'));
  const next=progress?Math.min(p.levels,progress.level+1):1;
  if(p.rewards?.[next])fields.push(field('Récompense du niveau '+next,p.rewards[next].title));
 }
 if(t.map)fields.push(field('Carte','XP de '+t.map+' uniquement.'));
 await i.reply({ephemeral:true,embeds:[{color:t.color,title:t.title,description,fields,footer:{text:'EXTINCTION++ RSS'}}],components:[{type:1,components:[{type:2,style:5,label:'CMD EXTINCTION DAYZ',url:portal},{type:2,style:3,label:'Récupérer mes objets',custom_id:'cmdpass:'+key+':items'}]}],allowedMentions:{parse:[]}});return true;
}
const timers=new WeakMap();
function schedule(client,loadDb){
 if(timers.has(client))return start(client,loadDb);
 let signature=[published.cycle('sakhal').id,published.cycle('season').id].join(':');
 const timer=setInterval(()=>{
  const next=[published.cycle('sakhal').id,published.cycle('season').id].join(':');
  if(next===signature)return;
  start(client,loadDb).then(()=>{signature=next;}).catch(e=>console.warn('RSS pass cycle',e.code||e.message));
 },60000);
 timer.unref();timers.set(client,timer);
 return start(client,loadDb);
}
module.exports={start,handle,schedule};
