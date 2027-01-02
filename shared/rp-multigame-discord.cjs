'use strict';
const {SlashCommandBuilder,PermissionFlagsBits}=require('discord.js');
const model=require('../dashboard/lib/multi-game-rp.cjs');
const {MODULES,KINDS,PRESETS}=model;
const world=o=>o.setName('monde').setDescription('Serveur / monde RP').setRequired(true).setAutocomplete(true);
const str=(s,name,desc,required=true,max=100)=>s.addStringOption(o=>o.setName(name).setDescription(desc).setRequired(required).setMaxLength(max));
const user=s=>s.addUserOption(o=>o.setName('joueur').setDescription('Joueur Discord').setRequired(true));
const amount=(s,req=true)=>s.addIntegerOption(o=>o.setName('montant').setDescription('Montant en monnaie RP').setRequired(req).setMinValue(req?1:0).setMaxValue(1000000000));
const sub=(cmd,name,description,options)=>cmd.addSubcommand(s=>{s.setName(name).setDescription(description);if(name!=='mondes')s.addStringOption(world);return options?options(s):s;});
function command(){let c=new SlashCommandBuilder().setName('rp-monde').setDescription('RP multijeu · communauté et serveurs indépendants').setDMPermission(false);
 sub(c,'mondes','Voir les mondes RP actifs et leurs jeux');
 sub(c,'fiche','Voir ton personnage RP et les règles');
 sub(c,'identite','Créer ou modifier ton personnage',s=>str(str(str(s,'nom','Nom RP',true,60),'origine','Origine fictive',false,100),'bio','Histoire RP',false,500));
 sub(c,'metier','Choisir un métier RP',s=>str(s,'metier','Nom du métier',true,48));
 sub(c,'salaire','Réclamer ton salaire RP quotidien');
 sub(c,'payer','Payer un autre personnage',s=>amount(user(s)));
 sub(c,'crediter','Staff : créditer le compte RP',s=>amount(user(s)));
 sub(c,'registre','Afficher les dossiers visibles et identifiants',s=>s.addStringOption(o=>o.setName('type').setDescription('Type de dossier').addChoices(...Object.keys(KINDS).map(k=>({name:k,value:k})))));
 sub(c,'dossier','Créer un dossier RP adapté au jeu',s=>{s.addStringOption(o=>o.setName('type').setDescription('Type de dossier').setRequired(true).addChoices(...Object.entries(model.LABELS).map(([value,name])=>({name,value}))));str(str(s,'titre','Titre du dossier',true,120),'details','Description RP',true,1500);amount(s,false);str(s,'cible','ID du groupe pour adhésion / alliance / conflit',false,100);return str(s,'date','Date ISO avec fuseau, pour événement',false,40);});
 sub(c,'voir','Consulter le détail d’un dossier RP',s=>str(s,'id','ID du dossier'));
 sub(c,'accepter','Accepter une mission RP',s=>str(s,'id','ID du dossier'));
 sub(c,'preuve','Soumettre une preuve de mission',s=>str(str(s,'id','ID du dossier'),'preuve','Preuve ou résumé RP',true,1500));
 sub(c,'acheter','Acheter une offre RP (remise en jeu manuelle)',s=>str(s,'id','ID du dossier'));
 sub(c,'valider','Staff : valider ou refuser un dossier',s=>{str(s,'id','ID du dossier');s.addBooleanOption(o=>o.setName('accepter').setDescription('Valider le dossier ?').setRequired(true));return str(s,'note','Commentaire du staff',false,800);});
 sub(c,'annuler','Annuler un dossier autorisé',s=>str(s,'id','ID du dossier'));
 sub(c,'quitter','Quitter son groupe RP');
 sub(c,'rang','Attribuer un rang à un membre du groupe',s=>str(user(s),'rang','Nom du rang',true,24));
 sub(c,'reputation','Staff : ajuster la réputation',s=>{user(s);s.addIntegerOption(o=>o.setName('variation').setDescription('Variation RP').setRequired(true).setMinValue(-100).setMaxValue(100));return str(s,'note','Motif',true,400);});
 sub(c,'amende','Staff : amende fictive après validation RP',s=>amount(user(str(s,'id','ID du dossier RP'))));
 return c;}
const clean=v=>String(v??'').replace(/[@`]/g,'').slice(0,1600);
const trim=s=>s.length>1900?s.slice(0,1880)+'\n…':s;
function create({loadDb,appStore}){let service;async function context(i){const g=String(i.guildId||'');if(!g)throw Object.assign(Error('Commande réservée à un Discord.'),{status:400});const linked=model.linkedWorlds(await loadDb(),g);service||=model.create(await appStore.ready());return {g,linked,staff:i.guild?.ownerId===i.user.id||Boolean(i.memberPermissions?.has(PermissionFlagsBits.Administrator)||i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)),actor:i.user.id};}
 async function register(client){service||=model.create(await appStore.ready());await service.init();console.info('RSS RP MULTIGAME schema ready');await client.application.commands.create(command().toJSON());console.info('RSS RP MULTIGAME command registered');}
 async function handle(i){if(i.commandName!=='rp-monde')return false;
 if(i.isAutocomplete()){try{const {g,linked,staff}=await context(i),data=await service.list(g,linked,staff),q=String(i.options.getFocused()).toLowerCase();await i.respond(data.worlds.filter(w=>w.config.enabled&&[w.label,w.game].some(v=>v.toLowerCase().includes(q))).slice(0,25).map(w=>({name:(w.label+' · '+PRESETS[w.game].name).slice(0,100),value:w.key})));}catch{await i.respond([]).catch(()=>{});}return true;}
 if(!i.isChatInputCommand())return false;
 await i.deferReply({ephemeral:true});let message;
 try{const {g,linked,actor,staff}=await context(i),o=i.options,sub=o.getSubcommand(),v=k=>o.getString(k),w=v('monde');
 if(sub==='mondes'){const {worlds}=await service.list(g,linked,staff);message=worlds.filter(x=>x.config.enabled).map(x=>'• '+clean(x.label)+' — '+PRESETS[x.game].name).join('\n')||'Aucun monde RP activé. Le fondateur peut les configurer dans le dashboard → Système RP.';}
 else if(sub==='fiche'||sub==='registre'||sub==='voir'){const d=await service.get(g,w,linked,actor,staff),p=PRESETS[d.game],c=d.config;if(!c.enabled)throw Object.assign(Error('RP désactivé.'),{status:409});
 if(sub==='fiche'){message='**'+clean(d.label)+' · '+p.name+'**\n'+clean(p.description)+'\n'+(d.profile?'Personnage : '+clean(d.profile.name)+'\nMétier : '+clean(d.profile.job)+'\nSolde : '+d.profile.balance+' '+clean(c.currency)+'\nRéputation : '+d.profile.reputation:'Crée ton personnage avec /rp-monde identite.')+'\nMétiers : '+Object.keys(c.jobs).map(clean).join(', ')+'\nRègles : '+clean(c.laws||'Non définies')+'\nModules : '+Object.entries(c.modules).filter(([,on])=>on).map(([k])=>MODULES[k]).join(', ');}
 else if(sub==='voir'){const r=d.records.find(r=>r.id===v('id'));if(!r)throw Object.assign(Error('Dossier introuvable ou non visible'),{status:404});message='**'+clean(r.title)+'** · '+p.labels[r.kind]+' · '+r.status+'\n'+clean(r.details)+(r.amount?'\nMontant : '+r.amount+' '+clean(c.currency):'')+(r.at?'\nDate : <t:'+Math.floor(Date.parse(r.at)/1000)+':F>':'');}
 else{message=d.records.filter(r=>!v('type')||r.kind===v('type')).slice(0,12).map(r=>'**'+clean(r.title)+'** · '+p.labels[r.kind]+' · '+r.status+'\nID : '+r.id+(r.amount?' · '+r.amount+' '+clean(c.currency):'')).join('\n')||'Aucun dossier visible.';}}
 else{
 const action={identite:'identity',metier:'job',salaire:'salary',payer:'pay',crediter:'grant',dossier:'create',accepter:'accept',preuve:'proof',acheter:'buy',valider:'review',annuler:'cancel',quitter:'leave_realm',rang:'appoint',reputation:'reputation',amende:'fine'}[sub];
 const input={action};if(sub==='identite')Object.assign(input,{name:v('nom'),origin:v('origine'),bio:v('bio')});if(sub==='metier')input.job=v('metier');if(['payer','crediter','rang','reputation','amende'].includes(sub))input.to=o.getUser('joueur',true).id;if(['payer','crediter','amende','dossier'].includes(sub))input.amount=o.getInteger('montant')??0;if(sub==='dossier')Object.assign(input,{kind:v('type'),title:v('titre'),details:v('details'),target:v('cible'),at:v('date')});if(['accepter','preuve','acheter','valider','annuler','amende'].includes(sub))input.id=v('id');if(sub==='preuve')input.proof=v('preuve');if(sub==='valider')Object.assign(input,{approve:o.getBoolean('accepter'),note:v('note')});if(sub==='rang')input.rank=v('rang');if(sub==='reputation')Object.assign(input,{delta:o.getInteger('variation'),note:v('note')});
 const r=await service.act(g,w,linked,actor,staff,input);message='✅ Action RP enregistrée.'+(r.profile?'\nPersonnage : '+clean(r.profile.name)+' · '+clean(r.profile.job):'')+(r.balance!==undefined?'\nSolde RP : '+r.balance:'')+(r.record?'\n'+clean(r.record.title)+' · '+r.record.status+'\nID : '+r.record.id:'');}
 }catch(e){if(!e.status)console.warn('RSS RP MULTIGAME operation',e.code||e.name);message='❌ '+(e.status?clean(e.message):'Service RP temporairement indisponible.');}
 await i.editReply({content:trim(message),allowedMentions:{parse:[]}});return true;}
 return {register,handle};}
module.exports={command,create};
