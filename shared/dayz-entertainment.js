'use strict';
const {ActionRowBuilder:Row,ButtonBuilder:Button,ButtonStyle:Style,ModalBuilder:Modal,TextInputBuilder:Input,TextInputStyle}=require('discord.js');
const JOKES='1420052371341447308',RIDDLES='1587514023841234995',RESTART='1517230501360963676',PHOTO='1587813655989457029';
const MAPS=[['NASDARA','20127649','#70fa65'],['SAKHAL','20210143','#7edcff']];
const HOUR=3600000,RIDDLE_MS=2*HOUR;
const jokes=[
'Pourquoi les infectés ne jouent jamais à cache-cache ? Parce qu’ils te retrouvent même quand eux-mêmes ne savent pas où ils sont.',
'Sur DayZ, j’ai trouvé un frigo. Dedans : rien. Enfin un objet qui correspond à mon inventaire.',
'Un survivant entre dans un bar. Il demande une bière. Le barman lui répond : désolé, le loot n’a pas respawn.',
'J’ai passé deux heures à réparer une voiture. Elle a démarré, puis elle a décidé qu’elle était un hélicoptère.',
'Pourquoi les zombies détestent les conserves ? Parce que même morts, ils n’arrivent pas à trouver un ouvre-boîte.',
'Mon ami m’a dit : « Je connais un raccourci. » On cherche encore son corps.',
'Le vrai mode difficile de DayZ ? Porter une batterie de voiture et découvrir que tu as oublié la bougie.',
'Pourquoi les survivants collectionnent les chaussures ? Parce que la marche rapide est le seul véhicule fiable.',
'Un zombie me poursuit. J’ai fermé la porte. Il m’a regardé comme si j’étais le malpoli de l’histoire.',
'J’avais une base secrète. Puis j’ai posté un selfie avec le panneau du village derrière.',
'Dans DayZ, le plus grand prédateur n’est ni le loup ni l’ours : c’est l’ami qui dit « Tire, je suis derrière toi ».',
'J’ai trouvé une M4 et une boîte de munitions. Pas de chargeur. DayZ m’a offert une décoration murale.',
'Pourquoi le survivant dort-il avec sa pelle ? Parce que « enterrer ses problèmes » est littéralement son plan.',
'Je suis entré dans un hôpital pour des bandages. Je suis ressorti avec trois pantalons et une carotte.',
'Le zombie a fait du bruit dans la cuisine. Au moins, quelqu’un préparait enfin le dîner.',
'Mon GPS DayZ, c’est mon pote. Sa phrase préférée : « Attends, on est où ? »',
'La règle d’or des survivants : si tu vois une voiture parfaite, regarde si elle a quatre roues. Puis si elle existe encore.',
'J’ai dit au zombie que j’étais pressé. Il a pris ça pour une invitation à courir ensemble.',
'Le meilleur endroit pour trouver de la nourriture ? Le sac de ton ami qui prétend ne plus rien avoir.',
'Dans DayZ, tu peux survivre à la faim, aux loups et au froid. Mais pas au « redémarrage dans 30 secondes » quand tu portes tout ton loot.',
'Pourquoi les zombies n’ont-ils pas de boîte mail ? Parce qu’ils préfèrent les messages en chair et en os.',
'J’ai enfin trouvé de l’eau potable. Mon personnage avait déjà choisi de s’évanouir pour fêter ça.',
'Pourquoi le survivant ne joue-t-il jamais au loto ? Il a déjà dépensé toute sa chance en trouvant une clé de voiture.',
'Mon abri est tellement bien caché que même moi je ne sais plus où il est.',
'Il y a deux types de survivants : ceux qui ferment les portes, et ceux que les zombies remercient.'
];
const riddles=[
['Journal du survivant','Je te réchauffe, je transforme tes aliments, mais sans combustible je disparais. Qui suis-je ?',['feu','feu de camp','un feu','un feu de camp','le feu']],
['Le sac abandonné','Je suis plein de poches, mais je ne porte jamais de vêtement. Tu me portes sur le dos. Qui suis-je ?',['sac','sac a dos','un sac','un sac a dos','le sac a dos']],
['Dernier message radio','Je n’ai pas de bouche, mais je transporte ta voix à distance. Qui suis-je ?',['radio','talkie walkie','talkie-walkie','une radio','la radio']],
['Mystère de la forêt','Je peux couper du bois, ouvrir une conserve avec difficulté, et mon tranchant s’use. Je tiens dans une main ; qui suis-je ?',['couteau','un couteau','le couteau']],
['L’énigme du médecin','Je suis un tissu que l’on serre autour d’une blessure pour arrêter un saignement. Qui suis-je ?',['bandage','un bandage','le bandage','pansement','un pansement']],
['Le pêcheur','Je suis courbée avec une pointe, mais je ne suis pas un couteau. Au bout d’une ligne, j’attends le poisson. Qui suis-je ?',['hamecon','un hamecon','l hamecon']],
['Le voyageur perdu','Je possède une aiguille mais je ne couds rien, et je t’indique le nord. Qui suis-je ?',['boussole','une boussole','la boussole','compas']],
['Le repas interdit','J’ai une coquille et je peux être mangé, mais je ne suis pas un œuf. Je tombe d’un arbre et certains me ramassent. Qui suis-je ?',['noix','une noix','la noix','noisette','une noisette']],
['Les ruines','J’ai des dents mais je ne mords pas. Je traverse le bois en avançant et reculant. Qui suis-je ?',['scie','une scie','la scie']],
['La nuit de Sakhal','On m’allume pour éclairer le chemin, mais je ne suis ni le soleil ni un feu de camp. Je fonctionne avec une pile. Qui suis-je ?',['lampe','lampe torche','une lampe torche','lampe de poche','torche electrique']],
['L’atelier oublié','Sans moi, un moteur à essence ne peut normalement pas produire son étincelle. Je suis petite et vissée. Qui suis-je ?',['bougie','bougie d allumage','une bougie','la bougie']],
['Le coffre du nomade','Je suis un liquide dont le survivant a besoin chaque jour. Je peux paraître limpide et pourtant rendre malade. Qui suis-je ?',['eau','l eau','de l eau','eau potable','eau non potable']],
['Le piège','Je suis fait de métal, je ferme mes mâchoires sans être vivant, et je peux capturer un animal. Qui suis-je ?',['piege','piege a ours','un piege','le piege','un piege a ours']],
['La vieille carte','Je représente des villages, des routes et des reliefs, mais je ne suis pas un paysage réel. Qui suis-je ?',['carte','map','une carte','la carte']],
['Les pas dans la neige','Plus tu avances, plus tu en laisses derrière toi ; tu ne peux pas les emporter. Que sont-ils ?',['traces','empreintes','pas','empreintes de pas','traces de pas']],
['L’objet du bunker','Je peux être pleine ou vide, je possède des maillons, et je ferme parfois une grille avec une clé. Qui suis-je ?',['chaine','une chaine','la chaine']],
['Le survivant silencieux','Je n’ai pas de bouche mais je siffle quand le vent me traverse. Je peux être ouverte ou fermée dans une maison. Qui suis-je ?',['fenetre','une fenetre','la fenetre','porte','une porte']],
['Le casse-tête du campement','On peut me casser sans me toucher, et je disparais dès que quelqu’un parle. Qui suis-je ?',['silence','le silence','un silence']]
];
const normalize=s=>String(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const picked=(length,previous)=>{let n=Math.floor(Math.random()*length);if(length>1&&n===previous)n=(n+1)%length;return n;};
const canChannel=async(client,id)=>{const ch=await client.channels.fetch(id);return ch?.guildId===String(process.env.GUILD_ID||'')&&ch.isTextBased()&&typeof ch.send==='function'?ch:null;};
let jBusy=false,rBusy=false,answerBusy=false,restBusy=false,base=null;
const footer=(m,p)=>{const match=m.embeds?.[0]?.footer?.text?.match(p);return match;};
async function jokeTick(client){if(jBusy)return;jBusy=true;try{const ch=await canChannel(client,JOKES);if(!ch)return;const ms=await ch.messages.fetch({limit:50}),old=ms.find(m=>m.author.id===client.user.id&&footer(m,/RSS BLAGUE \d+$/));if(old&&Date.now()-old.createdTimestamp<HOUR)return;const n=picked(jokes.length,Number(footer(old||{},/RSS BLAGUE (\d+)/)?.[1]));await ch.send({embeds:[{title:'🧟 La blague du survivant',description:jokes[n],color:0x9a6b45,footer:{text:'RSS BLAGUE '+n}}],allowedMentions:{parse:[]}});console.log('RSS blague publiée');}finally{jBusy=false;}}
const riddleMarker=/RSS ÉNIGME (\d+) · (\d+)$/;
const newestRiddle=(ms,client)=>ms.find(m=>m.author.id===client.user.id&&footer(m,riddleMarker));
const rBtn=()=>new Row().addComponents(new Button().setCustomId('rssriddle:answer').setLabel('Répondre à l’énigme').setStyle(Style.Primary));
async function publishRiddle(ch,client,old,previous){const n=picked(riddles.length,previous??Number(footer(old||{},riddleMarker)?.[1]));const [title,q]=riddles[n],end=Math.floor((Date.now()+RIDDLE_MS)/1000);const sent=await ch.send({embeds:[{author:{name:'EXTINCTION++ RSS  •  DÉFI DU SURVIVANT'},title:'🧩  '+title.toUpperCase(),description:'**UNE ÉNIGME. UNE CHANCE DE BRILLER.**\n\n> '+q+'\n\n━━━━━━━━━━━━━━━━━━━━',fields:[{name:'⏳  FIN DU DÉFI',value:'<t:'+end+':R>  •  <t:'+end+':t>',inline:true},{name:'🎯  COMMENT JOUER',value:'Appuie sur **Répondre à l’énigme** et tente ta chance.',inline:false}],color:0x8c55d9,footer:{text:'RSS ÉNIGME '+n+' · '+end}}],components:[rBtn()],allowedMentions:{parse:[]}});if(old&&old.author.id===client.user.id)await old.delete().catch(()=>{});console.log('RSS énigme publiée');return sent;}
async function riddleTick(client){if(rBusy||answerBusy)return;rBusy=true;try{const ch=await canChannel(client,RIDDLES);if(!ch)return;const ms=await ch.messages.fetch({limit:100}),old=newestRiddle(ms,client),end=Number(footer(old||{},riddleMarker)?.[2]);if(old&&end*1000>Date.now())return;await publishRiddle(ch,client,old);}finally{rBusy=false;}}
async function tryAnswer(client,ch,user,q){if(answerBusy||rBusy)return 'Une autre réponse est en cours de vérification.';answerBusy=true;try{if(ch.id!==RIDDLES||ch.guildId!==process.env.GUILD_ID)return 'Salon non autorisé.';const ms=await ch.messages.fetch({limit:100}),old=newestRiddle(ms,client),f=footer(old||{},riddleMarker);if(!old||!f||Number(f[2])*1000<=Date.now())return 'Énigme expirée.';const answer=normalize(q).replace(/^(?:je pense que c est|c est|la reponse est)\s+/,'');if(!riddles[Number(f[1])]?.[2].some(x=>normalize(x)===answer))return 'Ce n’est pas encore la bonne réponse.';await old.edit({embeds:[{title:'Énigme résolue',description:'Bonne réponse : **'+riddles[Number(f[1])][2][0]+'**',color:0x2ecc71}],components:[],allowedMentions:{parse:[]}});await ch.send({content:'🎉 Bravo <@'+user+'> ! Tu as trouvé la bonne réponse. Une nouvelle énigme arrive.',allowedMentions:{parse:[]}});await publishRiddle(ch,client,old,Number(f[1]));return 'Bonne réponse !';}finally{answerBusy=false;}}
async function message(m){if(m.author.bot||m.channelId!==RIDDLES||m.guildId!==process.env.GUILD_ID||!m.content)return;await tryAnswer(m.client,m.channel,m.author.id,m.content);}
async function handle(i){if(!String(i.customId||'').startsWith('rssriddle:'))return false;if(i.channelId!==RIDDLES||i.guildId!==process.env.GUILD_ID){await i.reply({ephemeral:true,content:'Salon non autorisé.'});return true;}if(i.customId==='rssriddle:answer'){await i.showModal(new Modal().setCustomId('rssriddle:submit').setTitle('Répondre à l’énigme').addComponents(new Row().addComponents(new Input().setCustomId('answer').setLabel('Ta réponse').setStyle(TextInputStyle.Short).setMaxLength(100).setRequired(true))));return true;}await i.deferReply({ephemeral:true});await i.editReply(await tryAnswer(i.client,i.channel,i.user.id,i.fields.getTextInputValue('answer')));return true;}
function parseTime(value,zone){const s=String(value||'');if(/(?:Z|[+-]\d\d:\d\d)$/.test(s))return Date.parse(s);const m=s.match(/^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d):(\d\d)$/);if(!m||!zone)return NaN;try{const target=Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6]),format=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});let t=target;for(let i=0;i<3;i++){const p=Object.fromEntries(format.formatToParts(new Date(t)).map(x=>[x.type,x.value]));t+=target-Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);}return t;}catch{return NaN;}}
function taskValues(root){const out=[];const seen=new Set();const walk=(v,depth=0)=>{if(depth>8||!v||typeof v!=='object'||seen.has(v))return;seen.add(v);if(Array.isArray(v)){for(const x of v)walk(x,depth+1);return;}const keys=Object.keys(v);if(keys.some(k=>/type|action|command|method|operation|task|next|schedule|cron|hour|time|start|repeat|interval|frequency|enabled|status/i.test(k)))out.push(v);for(const x of Object.values(v))if(x&&typeof x==='object')walk(x,depth+1);};walk(root);return out;}
function nextTaskTime(task,now=Date.now()){const zone=task.timezone||task.time_zone||task.schedule?.timezone||'Europe/Paris';const candidates=[task.next_run,task.nextRun,task.next_execution,task.nextExecution,task.next_run_at,task.nextRunAt,task.schedule?.next_run,task.schedule?.nextRun,task.schedule?.next_execution,task.execution_time,task.run_at];for(const v of candidates){if(v===undefined||v===null)continue;const n=typeof v==='number'?(v>1e12?v:v*1000):parseTime(v,zone);if(Number.isFinite(n)&&n>now)return n;}const hour=task.hour??task.schedule?.hour??task.settings?.hour;const minute=task.minute??task.schedule?.minute??task.settings?.minute??0;if(Number.isInteger(Number(hour))&&Number(hour)>=0&&Number(hour)<24&&Number.isInteger(Number(minute))&&Number(minute)>=0&&Number(minute)<60){const f=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});const p=Object.fromEntries(f.formatToParts(new Date(now)).map(x=>[x.type,x.value]));const day=p.year+'-'+p.month+'-'+p.day;let n=parseTime(day+'T'+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')+':00',zone);if(n<=now)n=parseTime(new Date(Date.UTC(+p.year,+p.month-1,+p.day+1)).toISOString().slice(0,10)+'T'+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')+':00',zone);if(Number.isFinite(n)&&n>now)return n;}return null;}
async function schedules(db){const token=require('./secure-store').getGuildToken(db,process.env.GUILD_ID)||process.env.NITRADO_TOKEN;if(!token)return MAPS.map(([map,id,color])=>({map,id,color,next:null}));const api=require('./nitrado-api').withToken(token);return Promise.all(MAPS.map(async([map,id,color])=>{try{const data=await api.request('/services/'+id+'/tasks',{signal:AbortSignal.timeout(10000)});const items=taskValues(data?.data?.tasks||data?.tasks||data);console.log('RSS restart '+map+' methods='+items.filter(x=>x.action_method!==undefined).map(x=>String(x.action_method).slice(0,90)).join(',')+' next_runs='+items.filter(x=>x.next_run!==undefined).map(x=>String(x.next_run).slice(0,32)).join(','));console.log('RSS restart '+map+' response keys='+Object.keys(data||{}).join(',')+' task fields='+items.slice(0,6).map(x=>Object.keys(x).join('|')).join(';'));const times=items.filter(x=>x.enabled!==false&&x.active!==false&&!['disabled','inactive'].includes(String(x.status||'').toLowerCase())).filter(x=>{const fields=[x.type,x.action,x.task,x.name,x.command,x.method,x.operation,x.task_type,x.type_name,x.schedule?.action,x.settings?.action,x.command?.name,x.action?.name,x.task?.name,x.description,x.action_method,x.action_data?.method,x.action_data?.action];return fields.some(v=>/restart|redemarr|reboot|gameserver_restart/i.test(String(v||'')));}).map(x=>nextTaskTime(x)).filter(Number.isFinite).sort((a,b)=>a-b);console.log('RSS restart '+map+' tasks='+items.length+' verified='+times.length+' keys='+items.slice(0,3).map(x=>Object.keys(x).join(',')).join(';'));return {map,id,color,next:times[0]||null,verified:true};}catch(e){console.warn('RSS restart schedule '+map+' unavailable',e.name);return {map,id,color,next:null};}}));}
async function photo(ch){if(base)return base;let m=await ch.messages.fetch(PHOTO).catch(()=>null);const hasImage=x=>x?.attachments?.some(a=>(a.contentType?.startsWith('image/')||/\.(?:png|jpe?g|webp)$/i.test(a.name||''))&&a.size<8*1024*1024);if(!hasImage(m)){const candidate=await ch.client.channels.fetch(PHOTO).catch(()=>null);if(candidate?.guildId===ch.guildId&&candidate.isTextBased()){const messages=await candidate.messages.fetch({limit:100}).catch(()=>null);m=messages?.find(hasImage)||null;}}if(!hasImage(m)){const messages=await ch.messages.fetch({limit:100}).catch(()=>null);m=messages?.find(x=>x.author.id!==ch.client.user.id&&hasImage(x))||null;}const a=m?.attachments?.find(x=>(x.contentType?.startsWith('image/')||/\.(?:png|jpe?g|webp)$/i.test(x.name||''))&&x.size<8*1024*1024);if(!a){console.warn('RSS restart source photo missing',PHOTO,'channel',ch.id);return null;}const res=await fetch(a.url,{signal:AbortSignal.timeout(10000)});if(!res.ok){console.warn('RSS restart source photo HTTP',res.status);return null;}base=Buffer.from(await res.arrayBuffer());console.log('RSS restart source photo loaded',m.id,'bytes',base.length);return base;}
const cleaner=require('./restart-message-cleanup.cjs'),countdown=require('./restart-countdown.cjs');
let scheduleAt=0,scheduleCache=new Map(),renderLead=2400,panelId=null,cleaned=false,archivedImage=null;
async function restartTick(client,loadDb){
 if(restBusy)return;restBusy=true;
 try{
  const ch=await canChannel(client,RESTART);if(!ch)return;
  if(Date.now()>=scheduleAt){
   scheduleAt=Date.now()+60000;
   const fresh=await schedules(await loadDb());
   for(const r of fresh)if(r.verified)scheduleCache.set(r.map,r);
  }
  const now=Date.now();
  const rows=MAPS.map(([map,id,color])=>{const r=scheduleCache.get(map);return {map,id,color,next:r?.next>now?r.next:null};});
  const ms=await ch.messages.fetch({limit:100});
  let existing=panelId&&await ch.messages.fetch(panelId).catch(()=>null);
  if(existing?.author?.id!==client.user.id||!cleaner.isAnimatedPanel(existing))existing=ms.filter(m=>m.author.id===client.user.id&&cleaner.isAnimatedPanel(m)).sort((a,b)=>b.createdTimestamp-a.createdTimestamp).first();
  // Never publish a static fallback or a second message when Nitrado or rendering fails.
  if(!rows.some(r=>r.next)&&(!existing||!scheduleCache.size)){if(existing){panelId=existing.id;const r=await cleaner.cleanChannel(ch,client.user.id,{keepId:panelId});console.log('RSS restart retained verified GIF; duplicates removed='+r.removed);}console.warn('RSS restart no confirmed schedule; blank panel suppressed');return;}
  if(!archivedImage){const stored=await loadDb(),archived=stored.restartImageArchive;if(archived?.sourceMessageId===PHOTO&&archived.imageBase64){const candidate=Buffer.from(archived.imageBase64,'base64');const meta=await require('sharp')(candidate).metadata().catch(()=>null);if(meta?.width<meta?.height)archivedImage=candidate;}}
  const img=archivedImage||await photo(ch).catch(()=>null);
  if(!img){console.warn('RSS restart original missing; retaining existing panel');return;}
  const prepared=await countdown.prepare(img);
  const started=Date.now(),firstFrameAt=started+Math.round(renderLead);
  const gif=await countdown.render(prepared,rows,firstFrameAt);
  if(!gif.length||gif.length>=8*1024*1024)throw Error('Restart GIF size invalid');
  const payload={content:'',embeds:[],files:[{attachment:gif,name:'restart-dayz.gif'}],allowedMentions:{parse:[]}};
  if(existing)existing=await existing.edit({...payload,attachments:[]});else existing=await ch.send(payload);
  const publishMs=Date.now()-started;renderLead=Math.max(500,Math.min(15000,Math.round(renderLead*.25+publishMs*.75)));
  const verified=await ch.messages.fetch({message:existing.id,force:true});
  if(verified?.author?.id!==client.user.id||!cleaner.isAnimatedPanel(verified)||verified.attachments.size!==1)throw Error('Restart GIF Discord non confirmé');
  panelId=verified.id;
  const removed=await cleaner.cleanChannel(ch,client.user.id,{keepId:panelId,pages:cleaned?1:20});cleaned=true;
  console.log('RSS restart panel '+panelId+' verified gif=true frames='+countdown.FRAMES+' confirmed='+rows.filter(r=>r.next).length+' removed='+removed.removed+' failed='+removed.failed+' publicationMs='+publishMs+' offsetMs='+(publishMs-(firstFrameAt-started)));
  for(const r of rows.filter(r=>r.next&&r.next-Date.now()<=180000&&r.next>Date.now())){
   const mark='RSS RESTART '+r.map+' '+r.next;
   if(ms.some(m=>m.author.id===client.user.id&&m.embeds.some(e=>e.footer?.text===mark)))continue;
   await ch.send({content:'@everyone',embeds:[{title:'⚠️ '+r.map+' redémarre bientôt',description:'Redémarrage prévu <t:'+Math.floor(r.next/1000)+':R>. Mets ton personnage en sécurité.',color:0xe67e22,footer:{text:mark}}],allowedMentions:{parse:['everyone']}});
  }
 }finally{restBusy=false;}
}
function start({client,loadDb}){const run=(fn,ms)=>{const tick=()=>fn().catch(e=>console.warn('RSS animation',e.code||e.name));setTimeout(tick,15000).unref();setInterval(tick,ms).unref();};run(()=>jokeTick(client),60000);run(()=>riddleTick(client),30000);run(()=>restartTick(client,loadDb),25000);}
module.exports={start,message,handle,parseTime,normalize};
