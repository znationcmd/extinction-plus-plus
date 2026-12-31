/* CMD Sphere 2026-10-08: functional server settings and Discord-style menus.
   Does not modify a Discord server without a confirmation from the user. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=v=>encodeURIComponent(String(v||''));
const notify=(msg,ok=true)=>{try{if(typeof toast==='function')toast(msg,ok);else alert(msg)}catch{alert(msg)}};
let ctx=null,currentTab='home',newIcon=null,editing=null,opening=false,hostingRoleData=null,nativeMemberCache=null;
const config=[
 ['Paramètres',['overview|ⓘ|Vue d’ensemble','channels|☰|Salons','integrations|▣|Intégrations','tag|◇|Tag du serveur','template|◉|Modèle de serveur']],
 ['Expression',['emoji|☻|Émoji','stickers|▧|Autocollants']],
 ['Personnes',['members|♟|Membres','roles|♙|Rôles','invites|♧|Invitations']],
 ['Audio',['voicecfg|🎙|Paramètres vocaux']],
 ['Modération',['moderation|⚒|Modération','automod|◈|AutoMod','audit|▤|Logs du serveur','bans|⚑|Bannissements','security|⬡|Sécurité']],
 ['Communauté',['announcements|📢|Relais d’annonces','rules|▤|Règlement du serveur','onboarding|✦|Accueil et rôles','community|⌂|Paramètres de communauté','analytics|↗|Analyses de serveur']]
];
const settingTitle=tab=>{for(const [,items] of config)for(const item of items){const [id,,label]=item.split('|');if(id===tab)return label}return 'Paramètres du serveur'};
async function request(path,body,method){
 const res=await fetch(path,{method:method||(body===undefined?'GET':'POST'),credentials:'same-origin',cache:'no-store',headers:body===undefined?{}:{'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 let json={};try{json=await res.json()}catch{}
 if(!res.ok||json.error)throw Error(json.error||'Erreur HTTP '+res.status);
 return json;
}
function state(){try{return typeof S!=='undefined'?S:null}catch{return null}}
function id(){return String(ctx?.data?.guild?.id||'')}
function isNative(){return ctx?.mode==='native'}
function canEdit(){return !!ctx?.admin}
function canEditRoles(){return isNative()?!!ctx?.owner:canEdit()}
function canEditChannels(){return isNative()?(!!ctx?.owner||canEdit()||!!ctx?.data?.permissions?.manageChannels||!!ctx?.data?.permissions?.administrator):canEdit()}
function discordUrl(){return /^\d{15,22}$/.test(String(ctx?.source||''))?'https://discord.com/channels/'+safe(ctx.source):''}
function gicon(){const v=String(newIcon||ctx?.data?.guild?.icon||'');return /^https?:\/\//.test(v)||/^data:image\//.test(v)?'<img src="'+escapeHtml(v)+'" alt="">':'🏠'}
function intro(s,sub){return '<h2 class="csm-title">'+escapeHtml(s)+'</h2><p class="csm-lead">'+escapeHtml(sub||'')+'</p>'}
function btn(label,action,klass){return '<button type="button" data-csm-action="'+escapeHtml(action)+'" class="csm-btn '+(klass||'')+'">'+escapeHtml(label)+'</button>'}
function field(label,name,value,attrs){return '<label class="csm-field">'+escapeHtml(label)+'<input name="'+escapeHtml(name)+'" value="'+escapeHtml(value??'')+'" '+(attrs||'')+'></label>'}
function info(s){return '<div class="csm-info">'+escapeHtml(s)+'</div>'}
function toDiscord(){return discordUrl()?'<a class="csm-btn" target="_blank" rel="noopener noreferrer" href="'+discordUrl()+'">Ouvrir la plateforme connectée ↗</a>':''}
function note(){return ctx.source&&isNative()?'Serveur importé dans CMD Sphere : les modifications locales de salons et de rôles ne changent jamais Discord. La synchronisation depuis Discord est une action distincte et explicite.':'Enregistrez pour appliquer les modifications autorisées.'}
async function getContext(){
 const s=state();if(!s?.nativeGuild&&!s?.guild)throw Error('Sélectionne d’abord un serveur.');
 if(s.nativeGuild){
  const data=await request('/api/native/guild/'+safe(s.nativeGuild.id));
  ctx={mode:'native',data,admin:['owner','admin'].includes(String(data.member?.membership_role||'')),owner:String(data.member?.membership_role)==='owner',source:data.guild?.source_discord_id||'',bot:null};
 }else{
  const g=s.guild,d=s.bot?await request('/api/dashboard/structure?guildId='+safe(g.id)+'&bot='+safe(s.bot)):{channels:[],roles:[]};
  ctx={mode:'discord',data:{guild:g,channels:d.channels||[],roles:d.roles||[]},admin:!!s.bot,owner:false,source:g.id,bot:s.bot};
 }
}
function nav(){
 const guild=ctx?.data?.guild||{};
 return '<nav class="csm-nav" aria-label="Menu paramètres du serveur"><div class="csm-mobile-identity"><div class="csm-mobile-guild-icon">'+gicon()+'</div><strong>'+escapeHtml(guild.name||'Serveur')+'</strong></div>'+config.map(([group,links])=>'<div class="csm-nav-group"><h3>'+group+'</h3>'+links.map(s=>{const [tab,ico,label]=s.split('|');return '<button type="button" data-csm-tab="'+tab+'" class="'+(currentTab===tab?'chosen':'')+'"><span>'+ico+'</span>'+label+'</button>'}).join('')+'</div>').join('')+'</nav>';
}
function overview(){
 const g=ctx.data.guild;
 if(!isNative())return intro('Vue d’ensemble','Paramètres généraux du serveur externe.')+info('Les réglages du serveur lié sont contrôlés par la plateforme externe. La modification des salons et rôles dans CMD Sphere ne modifie pas Discord.')+toDiscord();
 const disabled=ctx.owner?'':' disabled',enabled=!!ctx.owner;
 const checkbox=(name,label,checked,description='')=>'<label class="csm-discord-toggle"><span><strong>'+escapeHtml(label)+'</strong>'+(description?'<small>'+escapeHtml(description)+'</small>':'')+'</span><input type="checkbox" name="'+name+'" '+(checked?'checked':'')+disabled+'></label>';
 const notifications=(g.default_notifications==='all')?'all':'mentions';
 return '<form id="csm-identity" class="csm-form csm-discord-overview">'+
  '<section class="csm-discord-group">'+
   '<h2>Nom du serveur</h2>'+field('','name',g.name,'required maxlength="100"'+disabled)+
   '<div class="csm-icon-picker"><div class="csm-icon-preview">'+gicon()+'</div><div><b>Icône du serveur</b><p>Choisis une photo, pince avec deux doigts pour zoomer, déplace-la et valide son cadrage.</p>'+
   '<label for="csm-icon-input" class="csm-btn">Changer la photo</label><input id="csm-icon-input" type="file" accept="image/*,.heic,.heif" hidden'+disabled+'></div></div>'+
  '<label class="csm-field">Bannière du serveur (2 Mo maximum)<input name="serverBanner" type="file" accept="image/png,image/jpeg,image/webp,image/gif" '+disabled+'></label>'+
  '</section>'+
  '<section class="csm-discord-group"><h2>Paramètres des messages système</h2>'+
   '<p>Configure le message de bienvenue destiné aux nouveaux membres de ce serveur CMD Sphere.</p>'+
   '<div class="csm-discord-panel">'+checkbox('welcomeMessage',"Envoyer un message de bienvenue lorsqu’un membre rejoint ce serveur",g.welcome_message!==false)+'</div></section>'+
  '<section class="csm-discord-group"><h2>Paramètres des notifications par défaut</h2>'+
   '<p>Détermine les notifications que reçoivent les membres qui n’ont pas personnalisé les leurs.</p>'+
   '<div class="csm-discord-panel csm-discord-radio">'+
    '<label><span>Tous les messages</span><input type="radio" name="defaultNotifications" value="all" '+(notifications==='all'?'checked':'')+disabled+'></label>'+
    '<label><span>@mentions seulement</span><input type="radio" name="defaultNotifications" value="mentions" '+(notifications==='mentions'?'checked':'')+disabled+'></label>'+
   '</div></section>'+
  '<section class="csm-discord-group"><h2>Barre de progression de boost</h2>'+
   '<p>Affiche la progression des boosts dans la liste des salons de ce serveur.</p>'+
   '<div class="csm-discord-panel">'+checkbox('showBoostBar','Afficher la barre de progression de boost',g.show_boost_bar!==false)+'</div></section>'+
  '<section class="csm-discord-group"><h2>Description du serveur</h2>'+
   '<textarea name="description" maxlength="1000" placeholder="Présente ce serveur à ta communauté."'+disabled+'>'+escapeHtml(g.server_description||'')+'</textarea>'+
   '<p>Cette description peut apparaître sur le profil et les invitations du serveur.</p></section>'+
  '<section class="csm-discord-group"><h2>Visibilité du serveur</h2>'+
   '<div class="csm-discord-panel">'+checkbox('isPublic','Serveur visible dans Découvrir',g.is_public)+'</div></section>'+
  (isNative()?'<section class="csm-discord-group"><h2>Vérification des nouveaux membres</h2>'+
   '<p>Les membres existants conservent leur accès. Seules les nouvelles invitations sont contrôlées.</p>'+
   '<label class="csm-field">Niveau de vérification<select name="verificationLevel"'+disabled+'>'+
   options(String(g.verification_level||'none'),[['none','Désactivée'],['email','Adresse e-mail vérifiée'],['email_5m','E-mail vérifié et compte CMD de 5 minutes'],['email_1d','E-mail vérifié et compte CMD de 24 heures']])+'</select></label></section>':'')+
  (enabled?'<button type="submit" class="csm-btn primary csm-discord-save">Enregistrer les modifications</button>':info('Seul le propriétaire peut modifier les paramètres généraux de ce serveur.'))+
 '</form>'+info(note())+(isNative()?(enabled?'<section class="csm-server-lifecycle"><h3>Propriété du serveur</h3><p>Les opérations de transfert et suppression ne concernent que ce serveur CMD Sphere.</p><div class="csm-actions">'+btn('Transférer la propriété','transfer-guild')+btn('Supprimer ce serveur','delete-guild','danger')+'</div><div id="csm-transfer-ui" aria-live="polite"></div></section>':'<section class="csm-server-lifecycle"><h3>Quitter le serveur</h3><p>Quitter le serveur ne supprime pas les messages des autres membres.</p>'+btn('Quitter ce serveur','leave-guild','danger')+'</section>'):'');
}
function options(chosen,arr){return arr.map(([value,label])=>'<option value="'+escapeHtml(value)+'" '+(String(value)===String(chosen)?'selected':'')+'>'+escapeHtml(label)+'</option>').join('')}
const types=[['text','# Texte'],['voice','🔊 Vocal'],['announcement','📢 Annonces'],['forum','🗂️ Forum'],['media','🖼️ Médias'],['category','📁 Catégorie']];
function chanItem(c){
 const ico=c.type==='category'?'📁':c.type==='voice'?'🔊':c.type==='forum'?'🗂️':c.type==='media'?'🖼️':'#';
 return '<div class="csm-line"><span>'+ico+'</span><div><strong>'+escapeHtml(c.name)+'</strong><small>'+escapeHtml(c.topic||c.type||'')+'</small></div>'+(canEditChannels()?'<button type="button" data-csm-edit-channel="'+escapeHtml(c.id)+'" class="csm-btn">Modifier</button>':'')+'</div>';
}
function categoryIndex(cats){
 const aliases=new Map();
 for(const cat of cats){const key=String(cat.source_channel_id||cat.id);aliases.set(String(cat.id),key);aliases.set(key,key)}
 return aliases;
}
function categoryOf(channel,aliases){return aliases.get(String(channel.source_parent_id||channel.parentId||''))||''}
function channels(){
 const all=(ctx.data.channels||[]).slice(),sort=(a,b)=>Number(a.position||0)-Number(b.position||0)||String(a.name||'').localeCompare(String(b.name||''),'fr');
 const cats=all.filter(x=>x.type==='category').sort(sort),rooms=all.filter(x=>x.type!=='category').sort(sort),edit=canEditChannels();
 const aliases=categoryIndex(cats);
 const create=edit?'<form id="csm-create-channel" class="csm-form csm-sub" hidden><h3>Créer un salon ou une catégorie</h3>'+field('Nom','name','','required maxlength="100"')+'<label class="csm-field">Type<select name="type">'+options('text',types)+'</select></label><label class="csm-field">Catégorie<select name="parentId">'+options('',[['','Aucune'],...cats.map(x=>[x.id,x.name])])+'</select></label><button type="submit" class="csm-btn primary">Créer</button></form>':info('Permissions insuffisantes pour modifier les salons.');
 return '<div class="csm-discord-channels"><header class="csm-discord-channels-head"><h2>Salons</h2>'+(edit?'<button id="csm-reorder-open" type="button">Réorganiser</button>':'')+'</header>'+
  (ctx.source&&isNative()?'<div class="csm-actions">'+btn('↻ Synchroniser depuis la plateforme liée','sync-native')+btn('Sauvegarde des messages accessibles','mirror-history')+'</div>':'')+
  '<div id="csm-channel-editor"></div>'+create+
  '<div class="csm-discord-channels-list">'+cats.map(c=>'<section class="csm-discord-category"><header><strong>'+escapeHtml(c.name)+'</strong>'+(edit?'<button type="button" data-csm-edit-channel="'+escapeHtml(c.id)+'">Modifier</button>':'')+'</header>'+rooms.filter(x=>categoryOf(x,aliases)===String(c.source_channel_id||c.id)).map(chanItem).join('')+'</section>').join('')+
  rooms.filter(x=>!categoryOf(x,aliases)).map(chanItem).join('')+(all.length?'':info('Aucun salon disponible.'))+'</div>'+
  (edit?'<button type="button" id="csm-open-create" class="csm-discord-create-fab">＋ Créer</button>':'')+'<p class="csm-discord-channels-caption">'+escapeHtml(note())+'</p></div>';
}
/* Discord-style permission categories; CMD Hosting remains a separate owner-controlled server permission. */
const permissionGroups=[
 ['Générales',[['viewChannels','Voir les salons'],['manageChannels','Gérer les salons'],['manageRoles','Gérer les rôles'],['manageGuild','Gérer le serveur'],['viewAuditLog',"Voir le journal d'audit"],['manageWebhooks','Gérer les webhooks'],['manageEmojisAndStickers','Gérer les expressions'],['manageEvents','Gérer les événements'],['createInstantInvite','Créer des invitations'],['administrator','Administrateur']]],
 ['Membres',[['kickMembers','Expulser des membres'],['banMembers','Bannir des membres'],['moderateMembers','Exclure temporairement des membres'],['changeNickname','Modifier son pseudo'],['manageNicknames','Gérer les pseudos']]],
 ['Salons textuels',[['sendMessages','Envoyer des messages'],['sendTTSMessages','Envoyer des messages de synthèse vocale'],['manageMessages','Gérer les messages'],['embedLinks','Intégrer des liens'],['attachFiles','Joindre des fichiers'],['readHistory',"Voir l'historique des messages"],['mentionEveryone','Mentionner @everyone et tous les rôles'],['useExternalEmojis','Utiliser des emojis externes'],['useExternalStickers','Utiliser des stickers externes'],['addReactions','Ajouter des réactions'],['createPublicThreads','Créer des fils publics'],['createPrivateThreads','Créer des fils privés'],['sendMessagesInThreads','Envoyer des messages dans les fils'],['manageThreads','Gérer les fils'],['sendVoiceMessages','Envoyer des messages vocaux'],['sendPolls','Créer des sondages']]],
 ['Salons vocaux',[['connect','Se connecter'],['speak','Parler'],['stream','Vidéo'],['useVAD','Utiliser la détection de voix'],['prioritySpeaker','Parole prioritaire'],['muteMembers','Rendre des membres muets'],['deafenMembers','Rendre des membres sourds'],['moveMembers','Déplacer des membres'],['useSoundboard','Utiliser la table de mixage'],['useExternalSounds','Utiliser des sons externes']]],
 ['Applications et événements',[['useApplicationCommands','Utiliser les commandes des applications'],['createEvents','Créer des événements'],['manageEvents','Gérer les événements'],['requestToSpeak','Demander à prendre la parole']]]
];
function roleEditor(role){
 const p=role?.permissions&&typeof role.permissions==='object'?role.permissions:{};
 return '<form id="csm-role-form" class="csm-form csm-sub"><h3>'+(role?'Modifier le rôle':'Créer un rôle')+'</h3>'+field('Nom','name',role?.name||'','required maxlength="100"')+
 '<label class="csm-field">Couleur<input type="color" name="color" value="'+(/^#[0-9a-f]{6}$/i.test(String(role?.color||''))?role.color:'#5865f2')+'"></label>'+
 '<label class="csm-check"><input type="checkbox" name="hoist" '+(role?.hoist?'checked':'')+'>Afficher séparément</label>'+
 '<label class="csm-check"><input type="checkbox" name="mentionable" '+(role?.mentionable?'checked':'')+'>Autoriser les mentions</label>'+
 permissionGroups.map(([group,items])=>'<h4>'+group+'</h4>'+items.map(([key,label])=>'<label class="csm-check"><input type="checkbox" data-csm-permission="'+key+'" '+(p[key]?'checked':'')+'>'+label+'</label>').join('')).join('')+
 '<h4>CMD Hosting — permission supplémentaire</h4><label class="csm-check"><input type="checkbox" data-csm-hosting-permission '+(role&&hostingRoleData?.roles?.some(r=>String(r.id)===String(role.id)&&r.enabled)?'checked':'')+' '+(!role||!ctx.owner?'disabled':'')+'>Gérer le serveur CMD Hosting associé (démarrer, arrêter, redémarrer)</label><p class="csm-info">Accès accordé uniquement aux membres auxquels le propriétaire attribue ce rôle. Aucun accès à la facturation ou aux autres serveurs.</p>'+

 '<div class="csm-actions"><button type="submit" class="csm-btn primary">Enregistrer</button>'+(role&&role.name!=='@everyone'?btn('Supprimer','delete-role','danger'):'')+btn('Annuler','cancel-role')+'</div></form>';
}
function roles(){
 const all=ctx.data.roles||[];
 return intro('Rôles','Crée des rôles personnalisés, règle leurs permissions et attribue plusieurs rôles par membre.')+(canEditRoles()?btn('＋ Nouveau rôle','new-role','primary'):'')+'<div id="csm-role-editor"></div><div class="csm-lines">'+all.map(role=>'<div class="csm-line"><i class="csm-role-color" style="background:'+( /^#[0-9a-f]{6}$/i.test(String(role.color||''))?role.color:'#5865f2')+'"></i><div><strong>'+escapeHtml(role.name)+'</strong><small>Position '+escapeHtml(role.position||0)+'</small></div>'+(canEditRoles()?'<button type="button" data-csm-edit-role="'+escapeHtml(role.id)+'" class="csm-btn">Modifier et attribuer</button>':'')+'</div>').join('')+'</div>'+(isNative()&&ctx.owner?'<section id="csm-hosting-role-permissions" aria-live="polite"><h3>🎮 Accès CMD Hosting</h3>'+info('Chargement des autorisations…')+'</section>':'')+info(note());
}
function other(){
 if(currentTab==='voicecfg')return intro('Paramètres vocaux','Réglages des salons vocaux CMD Sphere.')+(isNative()?'<section id="csm-native-voicecfg" aria-live="polite">'+info('Chargement des salons vocaux…')+'</section><section id="csm-native-afk" aria-live="polite" style="margin-top:16px">'+info('Chargement de la configuration AFK…')+'</section>':info('Disponible pour les serveurs CMD Sphere uniquement.'));
 if(currentTab==='tag')return intro('Tag du serveur','Personnalise l’identité du serveur sur CMD Sphere.')+(isNative()?'<a class="csm-btn primary" href="/profile?server='+safe(id())+'">Ouvrir le profil du serveur</a>':info('Option disponible uniquement pour les serveurs CMD Sphere.'));
 if(currentTab==='template')return intro('Modèle de serveur','Crée un nouveau serveur à partir d’un modèle.')+info('Utilise le bouton Créer un serveur et choisis ton modèle. Un modèle ne modifie pas le serveur existant.');
 if(currentTab==='emoji')return intro('Émoji','Gère les émojis du serveur.')+info('Ouvre un salon du serveur puis le sélecteur Émoji pour accéder aux émojis disponibles. Les paramètres spécifiques seront ajoutés dans cette rubrique.');
 if(currentTab==='stickers')return intro('Autocollants','Autocollants du serveur CMD Sphere.')+info('Ouvre le sélecteur de stickers dans un salon pour voir les autocollants disponibles.');
 if(currentTab==='moderation')return intro('Modération','Gestion des personnes et accès du serveur.')+btn('Gérer les membres','members','primary')+btn('Gérer les rôles','roles')+btn('Paramètres de sécurité','security');
 if(currentTab==='bans')return intro('Bannissements','Gestion des membres bannis.')+info('Le panneau de bannissements doit être relié à la liste des membres bannis du serveur avant de permettre la levée d’un bannissement.');
 if(currentTab==='rules')return intro('Règlement du serveur','Le propriétaire définit le règlement. Les membres acceptent sa version en vigueur avant d’écrire.')+(isNative()?'<section id="csm-native-rules" aria-live="polite">'+info('Chargement du règlement…')+'</section>':info('Disponible sur les serveurs CMD Sphere.'));
 if(currentTab==='onboarding')return intro('Accueil des nouveaux membres','Le propriétaire choisit des rôles sans droits de modération. Chaque membre peut choisir une seule fois.')+(isNative()?'<section id="csm-native-onboarding" aria-live="polite">'+info('Chargement de l’accueil…')+'</section>':info('Disponible sur les serveurs CMD Sphere uniquement.'));
 if(currentTab==='announcements')return intro('Relais d’annonces','Partager volontairement les annonces d’un serveur public vers un autre serveur dont tu es administrateur.')+(isNative()?'<section id="csm-native-follows" aria-live="polite">'+info('Chargement des abonnements…')+'</section>':info('Uniquement pour les serveurs CMD Sphere.'));
 if(currentTab==='community')return intro('Communauté et découverte','Annuaire volontaire : ton serveur reste invisible tant que tu ne le publies pas.')+(isNative()?'<section id="csm-native-discovery" aria-live="polite">'+info('Chargement des paramètres…')+'</section>':info('Annuaire réservé aux serveurs CMD Sphere.'))+btn('Modifier la visibilité du serveur','overview');
 if(currentTab==='analytics')return intro('Analyses de serveur','Statistiques enregistrées sur CMD Sphere, sans suivi externe.')+(isNative()?'<section id="csm-native-insights" aria-live="polite" aria-label="Statistiques de la communauté">'+info('Chargement des statistiques…')+'</section>':info('Les données du serveur externe ne sont pas accessibles ici.'));

 if(currentTab==='invites')return intro('Invitations','Fais rejoindre les membres à ton serveur.')+(isNative()?'<div class="csm-invite">'+escapeHtml(ctx.data.inviteUrl||'')+'</div>'+btn('Copier le lien','copy-invite','primary'):info('Les invitations du service connecté sont générées depuis la plateforme liée.'))+toDiscord();
 if(currentTab==='integrations')return intro('Intégrations','Bots et webhooks du serveur.')+'<div class="csm-actions">'+(isNative()?'<a class="csm-btn primary" href="/apps/directory">＋ Inviter un bot CMD Sphere</a><a class="csm-btn" href="/developers">CMD Sphere Développeur</a>':'')+btn('Voir les bots','bots','primary')+btn('Tous mes webhooks externes','all-webhooks')+(isNative()&&ctx.source&&canEdit()?btn('Récupérer bots et webhooks ici','import-integrations','primary'):'')+'</div>'+(isNative()?'<section id="csm-installed-cmd-apps" aria-live="polite">'+info('Chargement des bots CMD Sphere installés…')+'</section>':'')+'<section id="csm-native-webhooks" aria-live="polite"></section><section id="csm-webhooks" aria-live="polite">'+info('Chargement des webhooks…')+'</section>';
 if(currentTab==='appearance')return intro('Personnalisation','Icône, description et identité du serveur.')+btn('Modifier la vue d’ensemble','overview','primary')+(isNative()?'<a class="csm-btn" href="/profile?server='+safe(id())+'">Profil du serveur ↗</a>':'')+toDiscord();
 if(currentTab==='members')return intro('Membres','Membres réellement inscrits sur ce serveur et rôles CMD Sphere associés.')+
  (isNative()?'<div id="csm-native-members" aria-live="polite">'+info('Chargement des membres du serveur CMD Sphere…')+'</div>':info('Les membres du serveur externe doivent être gérés sur sa plateforme.')+toDiscord());
 if(currentTab==='security')return intro('Permissions et sécurité','Permissions d’accès et sécurité du serveur.')+btn('Configurer les rôles','roles','primary')+info('Pour les permissions propres à un salon, ouvre la rubrique Salons et catégories.')+(isNative()?'<section id="csm-native-raid" aria-live="polite">'+info('Chargement de la protection anti-raid…')+'</section>':info('La protection anti-raid des serveurs externes est gérée par leur plateforme.')+toDiscord());
 if(currentTab==='automod')return intro('AutoMod','Blocage facultatif des expressions dans les messages CMD Sphere natifs.')+(isNative()?'<section id="csm-native-automod" aria-live="polite">'+info('Chargement…')+'</section>':info('La modération du serveur externe reste gérée sur sa plateforme.')+toDiscord());
 return intro('Journal d’audit','Historique privé des modifications des salons et des rôles du serveur.')+
  (isNative()?'<section id="csm-native-audit" aria-live="polite">'+info('Chargement du journal…')+'</section>':
  info('Pour les serveurs externes, utilise le journal de leur plateforme.')+toDiscord());
}

async function loadHostingRoles(){
 const area=$('#csm-hosting-role-permissions');if(!area||!ctx?.owner||!isNative())return;
 const guildId=id();area.textContent="Chargement des autorisations…";
 try{
  hostingRoleData=await request('/api/cmd-hosting/roles?guildId='+safe(guildId));
  if(!area.isConnected||guildId!==id())return;
  area.replaceChildren();
  const heading=document.createElement('h3');heading.textContent='🎮 Gestion CMD Hosting';area.append(heading);
  const note=document.createElement('p');note.textContent='Comme dans les rôles CMD Sphere : ouvre un rôle, règle ses permissions et attribue-le aux membres. La permission CMD Hosting est réservée au propriétaire du serveur.';area.append(note);
  const newIds=new Set((hostingRoleData.roles||[]).map(r=>String(r.id)));
  if((ctx.data.roles||[]).some(r=>newIds.has(String(r.id)))===false&&newIds.size){
   // The default Hosting role is created on first visit, so refresh the server's role list once.
   const fresh=await request('/api/native/guild/'+safe(guildId));
   ctx.data.roles=fresh.roles||ctx.data.roles;
   if(currentTab==='roles'&&!editing){render();return}
  }
  const selected=(ctx.data.roles||[]).find(r=>r.id===editing?.id);
  if(selected){const check=$('#csm-role-editor [data-csm-hosting-permission]');if(check)check.checked=!!hostingRoleData.roles?.find(r=>String(r.id)===String(selected.id))?.enabled;renderHostingRoleMembers(selected)}
 }catch(e){area.textContent='Rôles CMD Hosting indisponibles : '+e.message}
}
function renderHostingRoleMembers(role){
 const parent=$('#csm-role-editor');if(!parent||!role||!ctx?.owner||!hostingRoleData)return;
 parent.querySelector('.csm-hosting-role-members')?.remove();
 const group=document.createElement('section');group.className='csm-hosting-role-members';group.style.cssText='padding:12px;margin:12px 0;border:1px solid #ffffff26;border-radius:12px';
 const title=document.createElement('h4');title.textContent='Membres ayant ce rôle';group.append(title);
 const text=document.createElement('p');text.textContent='Le créateur peut porter ce rôle sans perdre ses droits, et l’attribuer aux membres du serveur.';group.append(text);
 for(const member of hostingRoleData.members||[]){
  // The creator can wear Hosting roles; ownership rights are always independent.
  const label=document.createElement('label');label.className='csm-check';
  const checkbox=document.createElement('input');checkbox.type='checkbox';
  checkbox.checked=(hostingRoleData.grants||[]).some(g=>String(g.role_id)===String(role.id)&&String(g.user_id)===String(member.user_id));
  label.append(checkbox,document.createTextNode(member.name));
  checkbox.onchange=async()=>{const enabled=checkbox.checked;checkbox.disabled=true;
   try{await request('/api/cmd-hosting/roles?guildId='+safe(id()),{kind:'member',roleId:role.id,userId:member.user_id,enabled});
    if(enabled)hostingRoleData.grants.push({role_id:role.id,user_id:member.user_id});
    else hostingRoleData.grants=hostingRoleData.grants.filter(g=>String(g.role_id)!==String(role.id)||String(g.user_id)!==String(member.user_id));
    notify('Attribution du rôle enregistrée');
   }catch(e){checkbox.checked=!enabled;notify(e.message,false)}finally{checkbox.disabled=false}
  };group.append(label);
 }
 parent.append(group);
}


const csmRoleStyle=document.createElement('style');csmRoleStyle.textContent="\n/* Native role editor improvements (safe for iPhone and desktop). */\n.csm-role-member-assignments{margin:18px 0 26px;border:1px solid #9874c56b;border-radius:17px;padding:16px;background:#251d31}\n.csm-role-member-assignments h4{font-size:17px;margin:0 0 9px}\n.csm-member-search{width:100%;max-width:100%;padding:13px;background:#17141d;border:1px solid #ffffff4d;color:#fff;border-radius:12px;font:16px system-ui}\n.csm-role-member-list,.csm-members-list{display:grid;gap:5px;margin-top:12px}\n.csm-member-row{display:flex;align-items:center;gap:12px;padding:12px 9px;min-width:0;min-height:62px;border-radius:11px;background:#ffffff09;overflow-wrap:anywhere}\n.csm-member-row[hidden]{display:none!important}\n.csm-member-row>input[type=checkbox]{width:22px;height:22px;flex:none;margin-left:auto;accent-color:#9462db}\n.csm-member-avatar{width:42px;height:42px;flex:none;border-radius:50%;object-fit:cover}\n.csm-member-placeholder{display:grid;place-items:center;background:#44334f;font-size:23px}\n.csm-member-name,.csm-member-detail{flex:1;min-width:0;font-weight:750}\n.csm-member-detail small,.csm-member-status{display:block;font-size:12px;color:#d1b9e4;font-weight:400;overflow-wrap:anywhere}\n.csm-role-member-assignments .csm-lead{margin:0 0 12px}\n@media(max-width:460px){.csm-role-member-assignments{padding:12px}.csm-member-row{gap:7px}.csm-member-avatar{width:36px;height:36px}}\n";document.head.append(csmRoleStyle);
/* CMD Sphere native member assignments: owner-authorized, never alter a linked Discord guild. */
async function fetchNativeMemberCache(force=false){
 if(!isNative())return {members:[]};
 if(!nativeMemberCache||force)nativeMemberCache=await request('/api/native/members?guildId='+safe(id()));
 return nativeMemberCache;
}
function roleLabels(member){
 return (member.role_ids||[]).map(roleId=>(ctx.data.roles||[]).find(r=>String(r.id)===String(roleId))?.name).filter(Boolean);
}
function memberAvatarNode(member){
 const value=String(member.avatar||'');
 if(/^https:\/\//i.test(value)||/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(value)){
  const img=document.createElement('img');img.src=value;img.alt='';img.loading='lazy';img.className='csm-member-avatar';return img;
 }
 const icon=document.createElement('span');icon.className='csm-member-avatar csm-member-placeholder';icon.textContent='👤';return icon;
}
async function renderRoleAssignments(role){
 const host=$('#csm-role-member-assignments');if(!host||!ctx?.owner||!isNative()||!role||role.name==='@everyone')return;
 const currentGuild=id();host.textContent='Chargement des membres du rôle…';
 try{
  const data=await fetchNativeMemberCache();
  if(!host.isConnected||currentGuild!==id())return;
  const members=data.members||[];
  host.replaceChildren();
  const title=document.createElement('h4');title.textContent='Attribuer ce rôle aux membres';host.append(title);
  const help=document.createElement('p');help.className='csm-lead';help.textContent='Sélectionne les membres à ajouter ou à retirer. La modification est enregistrée sur CMD Sphere, sans modifier Discord.';host.append(help);
  if(!members.length){
   const empty=document.createElement('p');empty.className='csm-info';empty.textContent='Aucun autre membre dans ce serveur. Une personne doit accepter ton invitation et rejoindre ce serveur CMD Sphere avant de recevoir un rôle.';host.append(empty);
   const invite=document.createElement('button');invite.type='button';invite.className='csm-btn primary';invite.textContent='🔗 Inviter quelqu’un';
   invite.onclick=()=>{const gid=id();if(typeof window.cmdOpenServerInvites==='function'){close();void window.cmdOpenServerInvites(gid)}else{currentTab='invites';editing=null;render()}};
   host.append(invite);
   return;
  }
  const search=document.createElement('input');search.type='search';search.placeholder='Rechercher un membre';search.className='csm-member-search';search.setAttribute('aria-label','Rechercher un membre');host.append(search);
  const list=document.createElement('div');list.className='csm-role-member-list';host.append(list);
  let ownerSelfButton=null;
  for(const member of members){
   const row=document.createElement('label');row.className='csm-member-row';
   row.append(memberAvatarNode(member));
   const name=document.createElement('span');name.className='csm-member-name';name.textContent=(member.display_name||'Membre')+(member.membership_role==='owner'?' · Propriétaire (toi)':'');row.append(name);
   const box=document.createElement('input');box.type='checkbox';box.checked=(member.role_ids||[]).some(x=>String(x)===String(role.id));box.setAttribute('aria-label','Attribuer '+role.name+' à '+(member.display_name||'Membre'));row.append(box);
   const msg=document.createElement('small');msg.className='csm-member-status';row.append(msg);
   box.onchange=async()=>{
    const enabled=box.checked;box.disabled=true;msg.textContent='Enregistrement…';
    try{
     const result=await request('/api/native/roles/assign',{guildId:currentGuild,userId:String(member.user_id),roleId:String(role.id),enabled});
     if(!result.saved)throw Error('Modification non confirmée');
     member.role_ids=result.user?.role_ids||[];
     msg.textContent=enabled?'Ajouté':'Retiré';
    }catch(error){box.checked=!enabled;msg.textContent='Erreur : '+error.message;notify(error.message,false)}
    finally{box.disabled=false;if(member.membership_role==='owner'&&ownerSelfButton){ownerSelfButton.disabled=false;ownerSelfButton.textContent=box.checked?'Retirer ce rôle de mon profil':'M’attribuer ce rôle'}}
   };
   list.append(row);
   if(member.membership_role==='owner'){
    ownerSelfButton=document.createElement('button');ownerSelfButton.type='button';ownerSelfButton.className='csm-btn primary';
    ownerSelfButton.textContent=box.checked?'Retirer ce rôle de mon profil':'M’attribuer ce rôle';
    ownerSelfButton.onclick=()=>{if(box.disabled)return;ownerSelfButton.disabled=true;box.click()};
    host.insertBefore(ownerSelfButton,search);
   }
  }
  search.oninput=()=>{const term=search.value.trim().toLocaleLowerCase();list.querySelectorAll('.csm-member-row').forEach(row=>{row.hidden=!row.querySelector('.csm-member-name').textContent.toLocaleLowerCase().includes(term)})};
 }catch(error){host.textContent='Impossible de charger les membres : '+error.message}
}
/* Edit roles directly from the member list, including the server creator. */
function csmOpenMemberRoles(member,slot,summary){
 if(slot.querySelector('.csm-member-role-picker')){slot.replaceChildren();return}
 slot.replaceChildren();
 const panel=document.createElement('section');panel.className='csm-member-role-picker';
 panel.style.cssText='margin:8px 0 16px;padding:14px;border:1px solid #9465c888;border-radius:14px;background:#241b30';
 const title=document.createElement('h4');title.textContent='Rôles de '+(member.display_name||'ce membre');panel.append(title);
 const note=document.createElement('p');note.className='csm-lead';
 note.textContent=member.membership_role==='owner'?'Le propriétaire conserve tous les droits du serveur, même sans rôle personnalisé.':'Les rôles cochés sont enregistrés sur ce serveur CMD Sphere.';
 panel.append(note);
 const roles=(ctx.data.roles||[]).filter(role=>role.name!=='@everyone');
 if(!roles.length){const empty=document.createElement('p');empty.className='csm-info';empty.textContent='Aucun rôle personnalisé. Crée d’abord un rôle dans la rubrique Rôles.';panel.append(empty)}
 for(const role of roles){
  const row=document.createElement('label');row.className='csm-member-row';
  const label=document.createElement('span');label.className='csm-member-name';label.textContent=role.name;
  const checkbox=document.createElement('input');checkbox.type='checkbox';
  checkbox.checked=(member.role_ids||[]).some(value=>String(value)===String(role.id));
  checkbox.setAttribute('aria-label','Attribuer '+role.name+' à '+(member.display_name||'ce membre'));
  const status=document.createElement('small');status.className='csm-member-status';
  row.append(label,checkbox,status);panel.append(row);
  checkbox.onchange=async()=>{
   const enabled=checkbox.checked;checkbox.disabled=true;status.textContent='Enregistrement…';
   try{
    const result=await request('/api/native/roles/assign',{guildId:id(),userId:String(member.user_id),roleId:String(role.id),enabled});
    if(!result.saved)throw Error('Enregistrement non confirmé');
    member.role_ids=result.user?.role_ids||[];
    status.textContent=enabled?'Attribué':'Retiré';
    if(summary)summary.textContent=[member.membership_role==='owner'?'Propriétaire':member.membership_role==='admin'?'Administrateur':'Membre',...roleLabels(member)].join(' · ');
   }catch(error){checkbox.checked=!enabled;status.textContent='Erreur : '+error.message;notify(error.message,false)}
   finally{checkbox.disabled=false}
  };
 }
 const close=document.createElement('button');close.type='button';close.className='csm-btn';close.textContent='Fermer';close.onclick=()=>slot.replaceChildren();panel.append(close);slot.append(panel);
}

async function renderNativeMembersTab(){
 const host=$('#csm-native-members');if(!host||!isNative())return;
 const guild=id();host.textContent='Chargement des membres…';
 try{
  const data=await fetchNativeMemberCache(true);
  if(!host.isConnected||id()!==guild)return;
  host.replaceChildren();
  const all=Array.isArray(data.members)?data.members:[];
  const summary=document.createElement('p');summary.className='csm-lead';summary.textContent=all.length+' membre'+(all.length>1?'s':'')+' sur ce serveur.';host.append(summary);
  if(all.length<=1){const notice=document.createElement('p');notice.className='csm-info';notice.textContent='Ton serveur ne compte pas encore d’autre membre. Invite une personne et attends son arrivée avant de lui attribuer un rôle.';host.append(notice);const invite=document.createElement('button');invite.type='button';invite.className='csm-btn primary';invite.textContent='🔗 Inviter des personnes';invite.onclick=()=>{const gid=id();if(typeof window.cmdOpenServerInvites==='function'){close();void window.cmdOpenServerInvites(gid)}else{currentTab='invites';editing=null;render()}};host.append(invite)}
  if(ctx.owner){
   const link=document.createElement('button');link.type='button';link.className='csm-btn primary';link.textContent='Gérer les rôles et leurs membres';link.onclick=()=>{currentTab='roles';render()};host.append(link);
  }
  const list=document.createElement('div');list.className='csm-members-list';host.append(list);
  for(const member of all){
   const row=document.createElement('div');row.className='csm-member-row';
   row.append(memberAvatarNode(member));
   const details=document.createElement('div');details.className='csm-member-detail';
   const strong=document.createElement('strong');strong.textContent=member.display_name||'Membre';details.append(strong);
   const small=document.createElement('small');small.textContent=[member.membership_role==='owner'?'Propriétaire':member.membership_role==='admin'?'Administrateur':'Membre',...roleLabels(member)].join(' · ');details.append(small);row.append(details);
   if(ctx.owner){
    const button=document.createElement('button');button.type='button';button.className='csm-btn';button.textContent=member.membership_role==='owner'?'Mes rôles':'Attribuer des rôles';row.append(button);
    const slot=document.createElement('div');slot.className='csm-member-role-slot';list.append(row,slot);button.onclick=()=>csmOpenMemberRoles(member,slot,small);
   }else list.append(row);
  }
 }catch(error){host.textContent='Liste des membres inaccessible : '+error.message}
}

async function loadNativeAnnouncementFollows(){
 const host=$('#csm-native-follows'),guildId=id();
 if(!host||!isNative())return;
 if(!ctx?.admin){host.textContent='Administrateur du serveur requis pour les abonnements.';return}
 const message=value=>{const p=document.createElement('p');p.setAttribute('role','status');p.textContent=value;return p};
 host.replaceChildren(message('Chargement…'));
 try{
  const [followsInfo,allGuilds]=await Promise.all([
   request('/api/native/announcement-follows?guildId='+safe(guildId)),
   request('/api/native/guilds')
  ]);
  if(!host.isConnected||currentTab!=='announcements'||id()!==guildId)return;
  host.replaceChildren();
  const listTitle=document.createElement('h3');listTitle.textContent='Abonnements existants';host.append(listTitle);
  const rows=Array.isArray(followsInfo.follows)?followsInfo.follows:[];
  if(!rows.length)host.append(message('Aucun abonnement entre ces serveurs.'));
  for(const follow of rows){
   const row=document.createElement('div');row.className='csm-info';
   const label=document.createElement('p');
   label.textContent='Source : '+String(follow.sourceGuildId||'')+' · Destination : '+String(follow.destinationGuildId||'');
   const button=document.createElement('button');button.type='button';button.className='csm-btn';
   button.textContent='Arrêter le relais';
   button.addEventListener('click',async()=>{
    if(!confirm('Arrêter ce relais d’annonces entre les deux serveurs ?'))return;
    button.disabled=true;
    try{await request('/api/native/announcement-follows',{
     sourceGuildId:follow.sourceGuildId,sourceChannelId:follow.sourceChannelId,
     destinationGuildId:follow.destinationGuildId,destinationChannelId:follow.destinationChannelId
    },'DELETE');void loadNativeAnnouncementFollows()}
    catch(error){notify('Relais non supprimé : '+error.message,false);button.disabled=false}
   });
   row.append(label,button);host.append(row);
  }
  if(ctx?.data?.guild?.is_public!==true){
   host.append(message('Pour publier des annonces depuis ce serveur, active d’abord sa visibilité publique. Les sources privées ne sont jamais relayées.'));
   return;
  }
  const sourceRooms=(ctx.data.channels||[]).filter(ch=>
   ch.type==='announcement'&&!ch.source_parent_id&&
   (!ch.permission_overwrites||(Array.isArray(ch.permission_overwrites)&&ch.permission_overwrites.length===0)));
  if(!sourceRooms.length){
   host.append(message('Crée un salon Annonces hors catégorie et sans permission privée pour autoriser sa diffusion.'));
   return;
  }
  const candidateGuilds=(Array.isArray(allGuilds.guilds)?allGuilds.guilds:[])
   .filter(g=>String(g.id)!==guildId&&['owner','admin'].includes(String(g.membership_role)));
  if(!candidateGuilds.length){
   host.append(message('Tu dois être administrateur d’un deuxième serveur CMD Sphere pour créer un relais.'));
   return;
  }
  const form=document.createElement('form');form.className='csm-form';
  const title=document.createElement('h3');title.textContent='Suivre mes annonces depuis un autre serveur';form.append(title);
  const note=document.createElement('p');note.textContent='Le relais partage uniquement le texte des nouvelles annonces du serveur public. Les photos, identités des auteurs, messages privés et pièces jointes ne sont pas transférés.';form.append(note);
  const addSelect=(label,options)=>{
   const wrapper=document.createElement('label');wrapper.className='csm-field';wrapper.textContent=label;
   const select=document.createElement('select');select.required=true;select.style.cssText='width:100%;min-height:42px';
   for(const opt of options){const item=document.createElement('option');item.value=String(opt.id);item.textContent=String(opt.name||opt.id);select.append(item)}
   wrapper.append(select);form.append(wrapper);return select;
  };
  const sourceSelect=addSelect('Salon d’annonces source',sourceRooms);
  const guildSelect=addSelect('Serveur destinataire',candidateGuilds);
  const targetLabel=document.createElement('label');targetLabel.className='csm-field';targetLabel.textContent='Salon d’annonces destinataire';
  const targetSelect=document.createElement('select');targetSelect.required=true;targetSelect.style.cssText='width:100%;min-height:42px';targetLabel.append(targetSelect);form.append(targetLabel);
  const save=document.createElement('button');save.className='csm-btn primary';save.type='submit';save.textContent='Activer le relais';form.append(save);
  const status=message('');form.append(status);
  const updateTargets=async()=>{
   const destGuildId=guildSelect.value;
   targetSelect.replaceChildren();save.disabled=true;
   try{
    const info=await request('/api/native/guild/'+safe(destGuildId));
    if(!form.isConnected||guildSelect.value!==destGuildId)return;
    if(!['owner','admin'].includes(String(info.member?.membership_role)))throw Error('Administration requise.');
    const channels=(info.channels||[]).filter(x=>x.type==='announcement');
    for(const channel of channels){
     const opt=document.createElement('option');opt.value=String(channel.id);opt.textContent=String(channel.name||channel.id);targetSelect.append(opt);
    }
    status.textContent=channels.length?'':'Crée un salon Annonces sur le serveur destinataire.';
    save.disabled=channels.length===0;
   }catch(error){status.textContent='Destination indisponible : '+error.message;save.disabled=true}
  };
  guildSelect.addEventListener('change',()=>{void updateTargets()});
  form.addEventListener('submit',async event=>{
   event.preventDefault();save.disabled=true;
   try{
    await request('/api/native/announcement-follows',{
     sourceGuildId:guildId,sourceChannelId:sourceSelect.value,
     destinationGuildId:guildSelect.value,destinationChannelId:targetSelect.value
    });
    notify('Relais d’annonces créé.');void loadNativeAnnouncementFollows();
   }catch(error){status.textContent='Abonnement refusé : '+error.message;save.disabled=false}
  });
  host.append(form);void updateTargets();
 }catch(error){
  if(host.isConnected&&currentTab==='announcements'&&id()===guildId)
   host.textContent='Relais d’annonces indisponibles : '+(error?.message||'Erreur inconnue');
 }
}

async function loadNativeRaid(){
 const host=$('#csm-native-raid'),guildId=id();
 if(!host||!isNative())return;
 if(!ctx?.owner){host.textContent='La protection anti-raid est réservée au propriétaire du serveur.';return}
 const status=document.createElement('p');status.setAttribute('role','status');status.textContent='Chargement…';
 host.replaceChildren(status);
 try{
  const saved=await request('/api/native/security/raid?guildId='+safe(guildId));
  if(!host.isConnected||currentTab!=='security'||id()!==guildId)return;
  const form=document.createElement('form');form.className='csm-form';
  const title=document.createElement('h3');title.textContent='Protection contre les arrivées massives';
  const description=document.createElement('p');description.textContent=
   'Désactivée par défaut. Limite temporairement les nouvelles adhésions par invitation. Aucun bannissement, aucune suppression des membres existants.';
  form.append(title,description);
  const enabledLabel=document.createElement('label');enabledLabel.className='csm-discord-toggle';
  const enabledText=document.createElement('strong');enabledText.textContent='Activer le contrôle anti-raid';
  const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=!!saved.enabled;
  enabledLabel.append(enabledText,enabled);form.append(enabledLabel);
  const numberField=(label,value,min,max)=>{
   const wrapper=document.createElement('label');wrapper.className='csm-field';wrapper.textContent=label;
   const control=document.createElement('input');control.type='number';control.min=String(min);control.max=String(max);
   control.step='1';control.required=true;control.value=String(value);wrapper.append(control);form.append(wrapper);
   return control;
  };
  const joins=numberField('Nouvelles arrivées maximum (3 à 100)',saved.maxJoins,3,100);
  const windowMinutes=numberField('Période en minutes (1 à 60)',saved.windowMinutes,1,60);
  const saveButton=document.createElement('button');saveButton.type='submit';saveButton.className='csm-btn primary';saveButton.textContent='Enregistrer la protection';form.append(saveButton);
  const notice=document.createElement('p');notice.setAttribute('role','status');form.append(notice);
  host.replaceChildren(form);
  form.addEventListener('submit',async event=>{
   event.preventDefault();
   const maxJoins=Number(joins.value),minutes=Number(windowMinutes.value);
   if(!Number.isInteger(maxJoins)||maxJoins<3||maxJoins>100||
      !Number.isInteger(minutes)||minutes<1||minutes>60){notice.textContent='Saisis des limites valides.';return}
   saveButton.disabled=true;
   try{
    const data=await request('/api/native/security/raid',{guildId,
     enabled:enabled.checked,maxJoins,windowMinutes:minutes});
    notice.textContent=data.enabled?
     'Protection anti-raid active : '+data.maxJoins+' arrivées sur '+data.windowMinutes+' minute(s).':
     'Protection désactivée. Les invitations existantes restent inchangées.';
   }catch(error){notice.textContent='Enregistrement impossible : '+error.message}
   finally{saveButton.disabled=false}
  });
 }catch(error){
  if(host.isConnected&&currentTab==='security'&&id()===guildId)
   host.textContent='Protection anti-raid indisponible : '+(error?.message||'Erreur inconnue');
 }
}

async function loadNativeRules(){
 const host=$('#csm-native-rules'),guildId=id();
 if(!host||!isNative())return;
 const statusLine=value=>{const p=document.createElement('p');p.setAttribute('role','status');p.textContent=value;return p};
 host.replaceChildren(statusLine('Chargement…'));
 try{
  const rule=await request('/api/native/rules?guildId='+safe(guildId));
  if(!host.isConnected||currentTab!=='rules'||id()!==guildId)return;
  host.replaceChildren();
  if(ctx?.owner){
   const form=document.createElement('form');form.className='csm-form';
   const label=document.createElement('label');label.className='csm-field';label.textContent='Texte du règlement';
   const editor=document.createElement('textarea');editor.name='rulesText';editor.rows=8;editor.maxLength=5000;
   editor.style.cssText='width:100%;min-height:180px;resize:vertical';editor.value=rule.rulesText||'';
   label.append(editor);form.append(label);
   const row=document.createElement('label');row.className='csm-discord-toggle';
   const name=document.createElement('strong');name.textContent='Demander l’acceptation avant de publier';
   const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=!!rule.enabled;
   row.append(name,enabled);form.append(row);
   const save=document.createElement('button');save.type='submit';save.className='csm-btn primary';
   save.textContent='Enregistrer le règlement';form.append(save);
   const notice=statusLine('Une modification du règlement oblige les membres à l’accepter à nouveau.');
   form.append(notice);host.append(form);
   form.addEventListener('submit',async event=>{
    event.preventDefault();save.disabled=true;
    try{
     const result=await request('/api/native/rules/config',{guildId,enabled:enabled.checked,rulesText:editor.value});
     notice.textContent='Règlement enregistré — version '+result.version+'.';
     void loadNativeRules();
    }catch(error){notice.textContent='Enregistrement refusé : '+error.message}
    finally{save.disabled=false}
   });
  }
  const title=document.createElement('h3');title.textContent='Règlement actuel · version '+rule.version;
  host.append(title);
  const text=document.createElement('p');text.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';
  text.textContent=rule.rulesText||'Le propriétaire n’a pas encore rédigé de règlement.';
  host.append(text);
  if(!rule.enabled){host.append(statusLine('Acceptation facultative : le propriétaire n’a pas activé le contrôle.'));return}
  if(rule.accepted){host.append(statusLine('Règlement accepté pour ton compte.'));return}
  const button=document.createElement('button');button.type='button';button.className='csm-btn primary';
  button.textContent='J’ai lu et j’accepte le règlement';host.append(button);
  const notice=statusLine('Tu dois accepter ce texte avant de publier des messages.');host.append(notice);
  button.addEventListener('click',async()=>{
   button.disabled=true;
   try{
    await request('/api/native/rules/accept',{guildId,version:rule.version});
    notice.textContent='Règlement accepté. Tu peux maintenant publier.';
    button.remove();
   }catch(error){notice.textContent='Acceptation impossible : '+error.message;button.disabled=false}
  });
 }catch(error){
  if(host.isConnected&&currentTab==='rules'&&id()===guildId)
   host.replaceChildren(statusLine('Règlement indisponible : '+(error?.message||'erreur')));
 }
}

async function loadNativeOnboarding(){
 const host=$('#csm-native-onboarding'),guildId=id();
 if(!host||!isNative())return;
 const errorText=message=>{const p=document.createElement('p');p.setAttribute('role','status');p.textContent=message;return p};
 host.replaceChildren(errorText('Chargement…'));
 try{
  const saved=await request('/api/native/onboarding?guildId='+safe(guildId));
  if(!host.isConnected||currentTab!=='onboarding'||id()!==guildId)return;
  host.replaceChildren();
  const introText=document.createElement('p');introText.textContent=saved.welcomeText||'Bienvenue sur ce serveur !';
  host.append(introText);
  if(ctx?.owner){
   const form=document.createElement('form');form.className='csm-form';
   const welcome=document.createElement('label');welcome.className='csm-field';welcome.textContent='Message de bienvenue';
   const field=document.createElement('textarea');field.name='welcomeText';field.maxLength=500;
   field.value=saved.welcomeText||'';field.rows=3;field.style.width='100%';welcome.append(field);form.append(welcome);
   const rolesTitle=document.createElement('h3');rolesTitle.textContent='Rôles proposés (10 maximum)';form.append(rolesTitle);
   const choices=Array.isArray(saved.choices)?saved.choices:[];
   const options=Array.isArray(saved.roles)?saved.roles:[];
   const selected=new Set(choices);
   for(const role of options){
    const row=document.createElement('label');row.className='csm-discord-toggle';
    const name=document.createElement('strong');name.textContent=role.name;
    const checkbox=document.createElement('input');checkbox.type='checkbox';
    checkbox.value=role.id;checkbox.checked=selected.has(role.id);checkbox.name='onboardingRole';
    row.append(name,checkbox);form.append(row);
   }
   if(!options.length)form.append(errorText('Crée d’abord un rôle sans droits de modération dans le menu Rôles.'));
   const enable=document.createElement('label');enable.className='csm-discord-toggle';
   const text=document.createElement('strong');text.textContent='Autoriser le choix de rôle à l’arrivée';
   const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=Boolean(saved.enabled);
   enable.append(text,enabled);form.append(enable);
   const button=document.createElement('button');button.type='submit';button.className='csm-btn primary';
   button.textContent='Enregistrer les choix';form.append(button);
   const status=errorText('');form.append(status);host.append(form);
   form.addEventListener('submit',async event=>{
    event.preventDefault();
    const list=[...form.querySelectorAll('input[name="onboardingRole"]:checked')].map(x=>x.value);
    button.disabled=true;
    try{
     if(list.length>10)throw Error('Dix rôles maximum.');
     await request('/api/native/onboarding/config',{guildId,enabled:enabled.checked,
       welcomeText:field.value,choices:list});
     status.textContent='Accueil enregistré sur ce serveur CMD Sphere.';
    }catch(error){status.textContent='Configuration refusée : '+error.message}
    finally{button.disabled=false}
   });
  }
  if(saved.enabled){
   const title=document.createElement('h3');title.textContent='Choisir mon rôle';host.append(title);
   if(saved.selectedRoleId){
    const chosen=(saved.roles||[]).find(x=>x.id===saved.selectedRoleId);
    host.append(errorText('Ton rôle d’accueil a déjà été choisi : '+(chosen?.name||'rôle conservé')+'.'));
   }else{
    const options=(saved.roles||[]).filter(x=>(saved.choices||[]).includes(x.id));
    const buttons=document.createElement('div');buttons.className='csm-actions';host.append(buttons);
    for(const role of options){
     const button=document.createElement('button');button.type='button';button.className='csm-btn';button.textContent=role.name;
     button.addEventListener('click',async()=>{
      if(!confirm('Choisir définitivement le rôle « '+role.name+' » ?'))return;
      button.disabled=true;
      try{
       await request('/api/native/onboarding/choose',{guildId,roleId:role.id});
       notify('Rôle du serveur attribué.');void loadNativeOnboarding();
      }catch(error){notify(error.message,false);button.disabled=false}
     });
     buttons.append(button);
    }
    if(!options.length)host.append(errorText('Les rôles proposés ont changé. Contacte le propriétaire.'));
   }
  }else host.append(errorText('Le choix des rôles à l’accueil est actuellement désactivé.'));
 }catch(error){
  if(host.isConnected&&currentTab==='onboarding'&&id()===guildId)
   host.replaceChildren(errorText('Accueil indisponible : '+(error?.message||'erreur')));
 }
}

async function loadNativeDiscovery(){
 const host=$('#csm-native-discovery'),guildId=id();
 if(!host||!isNative())return;
 host.replaceChildren();
 const status=document.createElement('p');status.setAttribute('role','status');
 status.textContent='L’annuaire affiche uniquement les serveurs publics qui acceptent volontairement la publication.';
 host.append(status);
 if(ctx?.owner){
  try{
   const settings=await request('/api/native/community-discovery?mode=mine&guildId='+safe(guildId));
   if(!host.isConnected||id()!==guildId||currentTab!=='community')return;
   const label=document.createElement('label');label.className='csm-discord-toggle';
   const title=document.createElement('strong');title.textContent='Afficher mon serveur dans l’annuaire';
   const toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=!!settings.listed;
   toggle.disabled=!settings.isPublic;
   label.append(title,toggle);host.append(label);
   if(!settings.isPublic){const hint=document.createElement('p');hint.textContent='Active d’abord Serveur public dans Vue d’ensemble pour autoriser sa publication.';host.append(hint)}
   toggle.addEventListener('change',async()=>{
    toggle.disabled=true;
    try{
     const updated=await request('/api/native/community-discovery',{guildId,listed:toggle.checked});
     status.textContent=updated.listed?'Serveur inscrit volontairement dans l’annuaire.':'Serveur retiré de l’annuaire.';
    }catch(error){toggle.checked=!toggle.checked;status.textContent='Publication refusée : '+error.message}
    finally{toggle.disabled=!settings.isPublic}
   });
  }catch(error){status.textContent='Paramètres de l’annuaire indisponibles : '+error.message}
 }
 const header=document.createElement('h3');header.textContent='Découvrir les serveurs publics';
 const input=document.createElement('input');input.type='search';input.placeholder='Rechercher un serveur';input.maxLength=64;
 input.setAttribute('aria-label','Rechercher un serveur public');
 input.style.cssText='width:100%;min-height:42px;margin-bottom:12px';
 const search=document.createElement('button');search.type='button';search.textContent='Rechercher';search.className='csm-btn';
 const list=document.createElement('ul');list.style.cssText='list-style:none;padding:0;display:grid;gap:10px';
 host.append(header,input,search,list);
 const lookup=async()=>{
  search.disabled=true;list.replaceChildren();
  try{
   const response=await request('/api/native/community-discovery?q='+safe(input.value.trim()));
   if(!host.isConnected||id()!==guildId||currentTab!=='community')return;
   const entries=Array.isArray(response.guilds)?response.guilds:[];
   for(const item of entries){
    const row=document.createElement('li');row.className='csm-info';
    const name=document.createElement('strong');name.textContent=String(item.name||'Serveur');
    const description=document.createElement('p');description.textContent=String(item.description||'Aucune description.');
    row.append(name,description);list.append(row);
   }
   if(!entries.length){const empty=document.createElement('li');empty.textContent='Aucun serveur publié ne correspond à cette recherche.';list.append(empty)}
  }catch(error){const msg=document.createElement('li');msg.textContent='Annuaire indisponible : '+error.message;list.append(msg)}
  finally{search.disabled=false}
 };
 search.addEventListener('click',()=>{void lookup()});
 input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();void lookup()}});
 void lookup();
}

const CMD_AUDIT_ACTION_LABELS={
 create_category:'Catégorie créée',create_channel:'Salon créé',update_channel:'Salon modifié',
 reorder_channels:'Salons réorganisés',delete_channel:'Salon supprimé',
 create_role:'Rôle créé',update_role:'Rôle modifié',delete_role:'Rôle supprimé',
 set_channel_permissions:'Permissions du salon modifiées'
};
async function loadNativeAfk(){
 const host=$('#csm-native-afk'),guildId=id();
 if(!host||!isNative())return;
 if(!ctx?.owner){host.textContent='Paramètres AFK réservés au propriétaire du serveur.';return}
 const channels=(ctx.data.channels||[]).filter(ch=>String(ch.type||'')==='voice');
 try{
  const data=await request('/api/native/voice-afk?guildId='+safe(guildId));
  if(!host.isConnected||currentTab!=='voicecfg'||id()!==guildId)return;
  const title=document.createElement('h3');title.textContent='Salon AFK (configuration)';
  const info=document.createElement('p');info.textContent='Le déplacement automatique après inactivité n’est pas encore actif. Aucun micro ne sera déplacé ou activé.';
  const form=document.createElement('form');form.className='csm-form';
  const room=document.createElement('select');room.setAttribute('aria-label','Salon AFK');
  const none=document.createElement('option');none.value='';none.textContent='Aucun salon AFK';room.append(none);
  for(const ch of channels){const opt=document.createElement('option');opt.value=String(ch.id);opt.textContent=String(ch.name||'Vocal');room.append(opt)}
  room.value=String(data.channelId||'');
  const timeout=document.createElement('select');timeout.setAttribute('aria-label','Délai AFK');
  for(const value of [60,300,600,900,1800,3600]){const opt=document.createElement('option');opt.value=String(value);opt.textContent=String(value/60)+' minute(s)';timeout.append(opt)}
  timeout.value=String(data.timeoutSeconds);
  const save=document.createElement('button');save.type='submit';save.className='csm-btn primary';save.textContent='Enregistrer AFK';
  const status=document.createElement('p');status.setAttribute('role','status');
  form.append(room,timeout,save,status);host.replaceChildren(title,info,form);
  form.addEventListener('submit',async event=>{
   event.preventDefault();save.disabled=true;
   try{
    await request('/api/native/voice-afk',{guildId,channelId:room.value||null,timeoutSeconds:Number(timeout.value)},'PATCH');
    status.textContent='Préférence AFK enregistrée (déplacement automatique à finaliser).';
   }catch(error){status.textContent='Enregistrement refusé : '+error.message}
   finally{save.disabled=false}
  });
 }catch(error){if(host.isConnected&&currentTab==='voicecfg')host.textContent='AFK indisponible : '+error.message}
}
async function loadNativeVoiceConfig(){
 const host=$('#csm-native-voicecfg'),guildId=id();
 if(!host||!isNative())return;
 if(!canEditChannels()){host.textContent='Accès réservé aux membres disposant de Gérer les salons.';return}
 const channels=(ctx.data.channels||[]).filter(ch=>String(ch.type||'')==='voice');
 if(!channels.length){host.textContent='Crée d’abord un salon vocal dans Salons et catégories.';return}
 const form=document.createElement('form');form.className='csm-form';
 const field=(title)=>{const label=document.createElement('label');label.className='csm-field';label.textContent=title;
 const select=document.createElement('select');select.style.cssText='width:100%;min-height:43px;background:#291b3b;color:#fff;border:1px solid #9b78ce;border-radius:10px;padding:8px';
 label.append(select);form.append(label);return select};
 const room=field('Salon vocal');
 for(const ch of channels){const option=document.createElement('option');option.value=String(ch.id);option.textContent=String(ch.name||'Vocal');room.append(option)}
 const bitrate=field('Débit demandé (kbit/s)');
 for(const value of [32,48,64,96,128]){const option=document.createElement('option');option.value=String(value);option.textContent=String(value)+' kbit/s';bitrate.append(option)}
 const capacity=field('Limite prévue de participants');
 for(let count=0;count<=99;count++){const option=document.createElement('option');option.value=String(count);option.textContent=count===0?'Sans limite définie':String(count);capacity.append(option)}
 const info=document.createElement('p');info.className='cmd-small';info.textContent='Réglages enregistrés. La limitation effective des appels et du débit WebRTC reste à raccorder et tester.';
 const status=document.createElement('p');status.setAttribute('role','status');
 const save=document.createElement('button');save.type='submit';save.className='csm-btn primary';save.textContent='Enregistrer les paramètres vocaux';
 form.append(info,save,status);host.replaceChildren(form);
 let generation=0;
 async function load(){
  const next=++generation,channelId=room.value;
  try{const data=await request('/api/native/voice-config?guildId='+safe(guildId)+'&channelId='+safe(channelId));
   if(next!==generation||!host.isConnected||currentTab!=='voicecfg'||id()!==guildId)return;
   bitrate.value=String(data.bitrateKbps);capacity.value=String(data.userLimit);
   status.textContent='Configuration chargée pour ce salon.';
  }catch(error){status.textContent='Lecture impossible : '+error.message}
 }
 room.addEventListener('change',()=>{void load()});
 form.addEventListener('submit',async event=>{
  event.preventDefault();save.disabled=true;
  try{
   await request('/api/native/voice-config',{guildId,channelId:room.value,bitrateKbps:Number(bitrate.value),userLimit:Number(capacity.value)},'PATCH');
   status.textContent='Configuration enregistrée pour le salon vocal (application WebRTC à finaliser).';
  }catch(error){status.textContent='Enregistrement impossible : '+error.message}
  finally{save.disabled=false}
 });
 void load();
}
async function loadNativeAutoMod(){
 const host=$('#csm-native-automod'),guildId=id();
 if(!host||!isNative())return;
 if(!ctx?.owner){host.textContent='Seul le propriétaire peut gérer les règles AutoMod.';return}
 try{
  const settings=await request('/api/native/automod?guildId='+safe(guildId));
  if(!host.isConnected||currentTab!=='automod'||id()!==guildId)return;
  const form=document.createElement('form');form.className='csm-form';
  const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=!!settings.enabled;
  const label=document.createElement('label');label.className='csm-discord-toggle';
  label.append(document.createTextNode('Activer le blocage des expressions'),enabled);
  const field=document.createElement('label');field.className='csm-field';
  field.textContent='Expressions interdites (une par ligne, maximum 40)';
  const terms=document.createElement('textarea');terms.rows=7;terms.maxLength=2000;
  terms.value=Array.isArray(settings.blockedTerms)?settings.blockedTerms.join('\n'):'';
  terms.style.cssText='display:block;width:100%;min-height:140px;padding:10px;border-radius:12px;color:inherit;background:#251735;border:1px solid #8d6bba;resize:vertical';
  field.append(terms);
  const save=document.createElement('button');save.type='submit';save.className='csm-btn primary';save.textContent='Enregistrer AutoMod';
  const status=document.createElement('p');status.setAttribute('role','status');
  status.textContent='Désactivé tant que tu ne coches pas la case. Ne filtre pas encore les fichiers, anciens messages et autres services.';
  form.append(label,field,save,status);host.replaceChildren(form);
  form.addEventListener('submit',async event=>{
   event.preventDefault();
   const blockedTerms=terms.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
   save.disabled=true;
   try{
    const result=await request('/api/native/automod',{guildId,enabled:enabled.checked,blockedTerms},'PATCH');
    status.textContent=result.enabled?'Filtrage activé sur les nouveaux messages CMD Sphere.':'AutoMod désactivé.';
   }catch(error){status.textContent='Enregistrement refusé : '+error.message}
   finally{save.disabled=false}
  });
 }catch(error){if(host.isConnected&&currentTab==='automod')host.textContent='AutoMod indisponible : '+error.message}
}
async function loadNativeAudit(before=null,append=false){
 const host=$('#csm-native-audit'),guildId=id();
 if(!host||!isNative())return;
 if(!ctx?.admin){host.textContent='Journal réservé aux administrateurs du serveur.';return}
 if(!append)host.replaceChildren();
 const status=document.createElement('p');status.setAttribute('role','status');
 status.textContent='Chargement des événements…';host.append(status);
 const params=new URLSearchParams({guildId,limit:'30'});
 if(before)params.set('before',before);
 try{
  const result=await request('/api/native/audit-log?'+params.toString());
  if(!host.isConnected||currentTab!=='audit'||id()!==guildId)return;
  host.querySelector('[data-cmd-audit-more]')?.remove();
  let list=host.querySelector('[data-cmd-audit-items]');
  if(!list){list=document.createElement('ol');list.dataset.cmdAuditItems='true';
   list.style.cssText='list-style:none;padding:0;display:grid;gap:10px';host.prepend(list)}
  const entries=Array.isArray(result.entries)?result.entries:[];
  for(const entry of entries){
   const row=document.createElement('li');row.className='csm-info';
   const heading=document.createElement('strong');
   heading.textContent=CMD_AUDIT_ACTION_LABELS[entry.action]||'Action administrative';
   const summary=document.createElement('p');
   summary.textContent='Auteur : '+String(entry.actorId||'—')+
     (entry.targetId?' · Cible : '+String(entry.targetId):'');
   const time=document.createElement('small');
   const date=new Date(entry.occurredAt);
   time.textContent=Number.isFinite(date.getTime())?date.toLocaleString('fr-FR'):'Date indisponible';
   row.append(heading,summary,time);list.append(row);
  }
  status.textContent=entries.length?'Événements enregistrés sur CMD Sphere.':'Aucune nouvelle action enregistrée.';
  if(result.morePossible&&result.nextCursor){
   const more=document.createElement('button');more.type='button';more.className='csm-btn';
   more.dataset.cmdAuditMore='true';more.textContent='Afficher les événements précédents';
   more.addEventListener('click',()=>{more.disabled=true;void loadNativeAudit(String(result.nextCursor),true)});
   host.append(more);
  }
 }catch(error){
  if(host.isConnected&&currentTab==='audit'&&id()===guildId)
   status.textContent='Journal indisponible : '+(error?.message||'erreur inconnue');
 }
}
async function loadNativeInsights(period='7d'){
 const host=$('#csm-native-insights'),guildId=id();
 if(!host||!isNative()||!ctx?.admin)return void(host&&(host.textContent='Accès réservé aux administrateurs du serveur.'));
 const controls=document.createElement('div');controls.className='csm-actions';
 const details=document.createElement('div');details.className='csm-insights-grid';
 const status=document.createElement('p');status.setAttribute('role','status');status.textContent='Chargement…';
 for(const [value,label] of [['7d','7 jours'],['30d','30 jours']]){
  const button=document.createElement('button');button.type='button';button.className='csm-btn'+(value===period?' primary':'');
  button.textContent=label;button.setAttribute('aria-pressed',String(value===period));
  button.addEventListener('click',()=>{void loadNativeInsights(value)});
  controls.append(button);
 }
 host.replaceChildren(controls,status,details);
 try{
  const stats=await request('/api/native/community-insights?guildId='+safe(guildId)+'&period='+safe(period));
  if(!host.isConnected||currentTab!=='analytics'||id()!==guildId)return;
  details.replaceChildren();
  for(const [title,value] of [
   ['Membres',stats.members],['Salons',stats.channels],
   ['Messages sur '+(period==='7d'?'7':'30')+' jours',stats.messages],
   ['Nouvelles inscriptions',stats.newMembers],
   ['Membres actifs',stats.activeMembers===null?'Masqué (petit groupe)':stats.activeMembers]
  ]){
   const item=document.createElement('div');item.className='csm-info';
   const heading=document.createElement('strong');heading.textContent=title;
   const number=document.createElement('div');number.textContent=String(value??'—');
   number.style.cssText='font-size:clamp(18px,3vw,26px);font-weight:800;margin-top:6px';
   item.append(heading,number);details.append(item);
  }
  details.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:12px;margin-top:14px';
  status.textContent='Données globales du serveur, sans identité ni analyse de messages privés.';
 }catch(error){
  if(host.isConnected&&currentTab==='analytics'&&id()===guildId)status.textContent='Statistiques indisponibles : '+(error?.message||'erreur');
 }
}

function render(){
 if(!ctx)return;
 const modal=$('#serverSettingsModal'),box=$('#serverSettingsBody');if(!modal||!box)return;
 const guild=ctx.data.guild;
 box.innerHTML='<div class="csm-root '+(currentTab==='home'?'csm-mobile-index':'csm-mobile-detail')+'"><header class="csm-header"><button type="button" id="csm-back" aria-label="Retour aux paramètres">‹</button><div class="csm-header-icon">'+gicon()+'</div><div class="csm-header-label"><strong class="csm-guild-title">'+escapeHtml(guild.name||'Serveur')+'</strong><strong class="csm-mobile-title">'+(currentTab==='home'?'Paramètres du serveur':escapeHtml(settingTitle(currentTab)))+'</strong><small>Gestion du serveur · CMD Sphere</small></div><button type="button" id="csm-close" title="Fermer">×</button></header><div class="csm-columns">'+nav()+'<main class="csm-main">'+(currentTab==='home'||currentTab==='overview'?overview():currentTab==='channels'?channels():currentTab==='roles'?roles():other())+'</main></div></div>';
 modal.classList.add('on','csm-open');
 if(currentTab==='analytics')void loadNativeInsights();
 if(currentTab==='community')void loadNativeDiscovery();
 if(currentTab==='onboarding')void loadNativeOnboarding();
 if(currentTab==='rules')void loadNativeRules();
 if(currentTab==='security')void loadNativeRaid();
 if(currentTab==='announcements')void loadNativeAnnouncementFollows();
 if(currentTab==='audit')void loadNativeAudit();
 if(currentTab==='automod')void loadNativeAutoMod();
 if(currentTab==='voicecfg')void loadNativeVoiceConfig();
 if(currentTab==='voicecfg')void loadNativeAfk();
 box.querySelector('#csm-close')?.addEventListener('click',close);
 box.querySelector('#csm-back')?.addEventListener('click',()=>{currentTab='home';editing=null;render()});
 box.querySelectorAll('[data-csm-tab]').forEach(e=>e.addEventListener('click',()=>{currentTab=e.dataset.csmTab;editing=null;render()}));
 box.querySelectorAll('[data-csm-action]').forEach(e=>e.addEventListener('click',()=>action(e.dataset.csmAction)));
 box.querySelector('#csm-identity')?.addEventListener('submit',saveIdentity);
 if(currentTab==='channels'){
  box.querySelector('#csm-open-create')?.addEventListener('click',()=>revealChannelCreate('text'));
  const reorderButton=box.querySelector('#csm-reorder-open');
  if(reorderButton){
   reorderButton.setAttribute('aria-haspopup','dialog');
   reorderButton.addEventListener('click',e=>{
    e.preventDefault();e.stopPropagation();
    try{openChannelReorderChooser()}
    catch(error){console.error('[CMD Sphere] Réorganiser :',error);notify('Impossible d’ouvrir Réorganiser : '+(error?.message||'erreur inconnue'),false)}
   });
  }
 }
 const createForm=box.querySelector('#csm-create-channel');
 if(createForm){
  createForm.addEventListener('submit',createChannel);
  const kind=createForm.querySelector('[name="type"]'),parent=createForm.querySelector('[name="parentId"]');
  if(kind&&parent){
   const group=parent.closest('label');
   const sync=()=>{const category=kind.value==='category';if(group)group.hidden=category;parent.disabled=category;if(category)parent.value=''};
   kind.addEventListener('change',sync);sync();
  }
 }
 box.querySelector('#csm-icon-input')?.addEventListener('change',readIcon);
 box.querySelectorAll('[data-csm-edit-channel]').forEach(e=>e.addEventListener('click',()=>editChannel(e.dataset.csmEditChannel)));
 box.querySelectorAll('[data-csm-edit-role]').forEach(e=>e.addEventListener('click',()=>editRole(e.dataset.csmEditRole)));
 if(currentTab==='integrations'){loadInstalledCMDApps();loadNativeWebhooks();loadWebhooks()}
 if(currentTab==='roles'&&isNative()&&ctx.owner)loadHostingRoles();
  if(currentTab==='members'&&isNative())void renderNativeMembersTab();
 const active=box.querySelector('.csm-nav button.chosen');if(active&&window.matchMedia?.('(max-width:760px)').matches)active.scrollIntoView({block:'nearest',inline:'center'});
}
async function loadInstalledCMDApps(){
 const container=$('#csm-installed-cmd-apps'),context=ctx;
 if(!container||!isNative())return;
 try{
  const data=await request('/api/cmd-apps/installed?guildId='+safe(id()));
  if(ctx!==context||!container.isConnected)return;
  const apps=Array.isArray(data.apps)?data.apps:[];
  const labels={view_channels:'Voir les salons',read_messages:'Lire les messages',send_messages:'Envoyer des messages'};
  container.innerHTML='<h3>Bots et applications CMD Sphere</h3>'+
   '<p class="csm-lead">Ces bots sont autorisés sur CMD Sphere sans modifier la plateforme liée. Un bot doit utiliser l’API CMD Sphere pour répondre.</p>'+
   (apps.length?'<div class="csm-lines">'+apps.map(app=>{
    const scopes=Array.isArray(app.permissions)?app.permissions:[];
    return '<div class="csm-line"><span>🤖</span><div><strong>'+escapeHtml(app.name||'Application CMD')+'</strong>'+
      '<small>'+escapeHtml(scopes.length?scopes.map(p=>labels[p]||p).join(' · '):'Aucune permission accordée')+'</small></div>'+
      (canEdit()?'<button class="csm-btn danger" type="button" data-csm-uninstall-app="'+escapeHtml(app.id)+'">Retirer</button>':'')+'</div>';
   }).join('')+'</div>':info('Aucun bot CMD Sphere installé sur ce serveur.'))+
   '<div class="csm-actions"><a class="csm-btn primary" href="/apps/directory">Installer un bot CMD Sphere</a>'+
    (canEdit()?'<a class="csm-btn" href="/developers">Créer mon propre bot</a>':'')+'</div>';
  container.querySelectorAll('[data-csm-uninstall-app]').forEach(button=>button.addEventListener('click',async()=>{
    const appId=button.dataset.csmUninstallApp,app=apps.find(x=>String(x.id)===String(appId));
    if(!canEdit()||!app)return;
    if(!confirm('Retirer « '+app.name+' » de ce serveur CMD Sphere ? Les permissions de cette application seront révoquées immédiatement, sans modifier la plateforme liée.'))return;
    button.disabled=true;
    try{
      await request('/api/cmd-apps/remove',{guildId:id(),clientId:appId});
      notify('Bot CMD Sphere retiré. Ses permissions sont révoquées.');
      await loadInstalledCMDApps();
    }catch(error){notify('Impossible de retirer le bot : '+error.message,false);button.disabled=false}
  }));
 }catch(error){
   if(ctx===context&&container.isConnected)container.innerHTML='<h3>Applications CMD Sphere</h3>'+info('Lecture indisponible : '+error.message);
 }
}
async function loadNativeWebhooks(){
 const box=$('#csm-native-webhooks'),context=ctx;if(!box||!isNative())return;
 try{
  const data=await request('/api/native/webhooks?guildId='+safe(id()));if(ctx!==context||!box.isConnected)return;
  const rooms=(context.data.channels||[]).filter(c=>['text','announcement','forum'].includes(String(c.type)));
  box.innerHTML='<h3>Webhooks CMD Sphere indépendants</h3>'+info('Envoie des messages directement ici, sans compte la plateforme liée. Format JSON : content et embeds. Les outils externes doivent accepter une URL de webhook personnalisée.')+'<div class="csm-lines">'+(data.webhooks||[]).map(w=>'<div class="csm-line"><span>🪝</span><div><strong>'+escapeHtml(w.name)+'</strong><small># '+escapeHtml(w.channelName)+'</small></div><button type="button" class="csm-btn danger" data-delete-native-webhook="'+escapeHtml(w.id)+'">Supprimer</button></div>').join('')+'</div>'+(canEdit()&&rooms.length?'<form id="csm-native-webhook-form" class="csm-form csm-sub"><h3>Créer ici</h3>'+field('Nom','name','CMD Webhook','required maxlength="80"')+'<label class="csm-field">Salon CMD Sphere<select name="channelId">'+rooms.map(c=>'<option value="'+escapeHtml(c.id)+'"># '+escapeHtml(c.name)+'</option>').join('')+'</select></label><button class="csm-btn primary">Créer le webhook CMD Sphere</button></form><div id="csm-native-webhook-result"></div>':info('Il faut un salon texte et les droits de gestion pour créer un webhook.'));
  box.querySelectorAll('[data-delete-native-webhook]').forEach(button=>button.onclick=async()=>{if(!confirm('Supprimer ce webhook CMD Sphere et désactiver son URL ?'))return;button.disabled=true;try{await request('/api/native/webhooks/delete',{guildId:String(context.data.guild.id),id:button.dataset.deleteNativeWebhook});if(ctx===context)await loadNativeWebhooks()}catch(err){notify(err.message,false);button.disabled=false}});
  box.querySelector('form')?.addEventListener('submit',async e=>{
   e.preventDefault();const f=e.currentTarget,values=new FormData(f),button=f.querySelector('button');button.disabled=true;
   try{
    const r=await request('/api/native/webhooks',{guildId:String(context.data.guild.id),name:values.get('name'),channelId:values.get('channelId')});
    if(ctx!==context||!box.isConnected)return;
    const result=box.querySelector('#csm-native-webhook-result');result.innerHTML=info('Webhook créé. Copie cette URL maintenant : elle autorise l’envoi dans ce salon et ne sera plus affichée après fermeture.')+'<label class="csm-field">URL du webhook<input readonly value="'+escapeHtml(r.webhook.url)+'"></label><button class="csm-btn" type="button">Copier l’URL</button>';
    result.querySelector('button').onclick=async()=>{try{await navigator.clipboard.writeText(r.webhook.url);notify('URL copiée.')}catch{result.querySelector('input').select()}};
    notify('Webhook CMD Sphere créé.');
   }catch(err){notify('Webhook CMD Sphere : '+err.message,false)}finally{button.disabled=false}
  });
 }catch(err){if(ctx===context&&box.isConnected)box.innerHTML=info('Webhooks CMD Sphere : '+err.message)}
}

async function loadWebhooks(){
 const box=$('#csm-webhooks'),context=ctx;
 if(!box)return;
 if(!ctx.source){box.innerHTML=info('Ce serveur CMD Sphere n’est pas lié à la plateforme liée. Les webhooks importés apparaissent dans leur serveur importé.');return}
 try{
  const [webhookResult,botResult]=await Promise.allSettled([request('/api/dashboard/webhooks?guildId='+safe(context.source)),request('/api/dashboard/bots?guildId='+safe(context.source))]);
  const saved=isNative()?await request('/api/native/integrations?guildId='+safe(id())).catch(()=>({snapshot:{}})):{snapshot:{}};
  const data=webhookResult.status==='fulfilled'?webhookResult.value:{webhooks:saved.snapshot?.webhooks||[],errors:[{botName:'Webhooks',error:webhookResult.reason.message}]};
  const detected=botResult.status==='fulfilled'?(botResult.value.guilds||[]).flatMap(g=>g.bots||[]):saved.snapshot?.bots||saved.snapshot?.extras?.bots||[];
  if(ctx!==context||!box.isConnected)return;
  const rooms=(context.data.channels||[]).filter(c=>['text','announcement','0','5'].includes(String(c.type))&&/^\d{15,22}$/.test(String(c.source_channel_id||c.id)));
  const bots=data.botsUsed||[],bot=bots.includes('extinction')?'extinction':data.bot;
  const rows=(data.webhooks||[]).map(w=>{
   const local=(context.data.channels||[]).find(c=>String(c.source_channel_id||c.id)===String(w.channelId));
   const channel=local?.name||w.channelName||w.channelId||'Salon non fourni';
   return '<div class="csm-line"><span>🪝</span><div><strong>'+escapeHtml(w.name)+'</strong><small># '+escapeHtml(channel)+(local?' · salon associé dans CMD Sphere':' · salon externe à synchroniser')+'</small><small>'+escapeHtml(w.creator?.username?'Créé par '+w.creator.username:'Créateur non fourni')+(w.mine?' · ton webhook':'')+'</small></div><a class="csm-btn" target="_blank" rel="noopener noreferrer" href="https://discord.com/channels/'+safe(context.source)+'/'+safe(w.channelId||'')+'">Voir le salon ↗</a></div>';
  }).join('');
  const botHtml=detected.map(b=>'<div class="csm-line">'+(/^https:\/\//.test(String(b.avatar||''))?'<img class="csm-bot-icon" src="'+escapeHtml(b.avatar)+'" alt="">':'<span>🤖</span>')+'<div><strong>'+escapeHtml(b.username||b.name||b.id)+'</strong><small>Détecté sur la plateforme liée · connexion CMD Sphere non vérifiée</small><small>ID '+escapeHtml(b.id)+'</small></div></div>').join('');
  box.innerHTML='<h3>Bots du serveur externe</h3><div class="csm-lines">'+(botHtml||info(botResult.status==='rejected'?'Bots inaccessibles : '+botResult.reason.message:'Aucun bot accessible.'))+'</div>'+info('Les réglages existants restent sur la plateforme liée ou chez le fournisseur du bot. Un bot tiers doit proposer une API compatible pour fonctionner dans CMD Sphere.')+'<h3>Webhooks externes existants</h3>'+info('Les webhooks restent associés à leur serveur et à leur salon externes d’origine. Ils sont affichés ici sans les recréer ni les déplacer.')+'<div class="csm-lines">'+(rows||info('Aucun webhook accessible sur ce serveur.'))+'</div>'+(data.errors?.length?info('Certaines sources sont inaccessibles : '+data.errors.map(e=>e.botName+': '+e.error).join(' · ')):'')+
   (canEdit()&&rooms.length&&bot?'<form id="csm-create-webhook" class="csm-form csm-sub"><h3>Créer un webhook sur la plateforme liée</h3>'+field('Nom','name','CMD Webhook','required maxlength="80"')+'<label class="csm-field">Salon<select name="channelId" required>'+rooms.map(c=>'<option value="'+escapeHtml(c.source_channel_id||c.id)+'"># '+escapeHtml(c.name)+'</option>').join('')+'</select></label><button class="csm-btn primary" type="submit">Créer le webhook</button></form>':info('La création nécessite des droits de gestion, un salon synchronisé et un bot disposant de la permission Gérer les webhooks.'));
  box.querySelector('#csm-create-webhook')?.addEventListener('submit',async e=>{
   e.preventDefault();const form=e.currentTarget,values=new FormData(form),button=form.querySelector('button');
   if(!confirm('Créer le webhook « '+values.get('name')+' » sur le serveur externe « '+context.data.guild.name+' » dans le salon choisi ?'))return;
   button.disabled=true;
   try{await request('/api/dashboard/action',{guildId:context.source,bot,action:'create_webhook',name:values.get('name'),channelId:values.get('channelId')});notify('Webhook créé sur la plateforme liée.');if(ctx===context)await loadWebhooks()}
   catch(err){notify('Création du webhook : '+err.message,false)}finally{button.disabled=false}
  });
 }catch(err){if(box.isConnected&&ctx===context)box.innerHTML=info('Webhooks inaccessibles : '+err.message)}
}

async function open(tab='home'){
 if(opening)return;
 opening=true;currentTab=tab;editing=null;newIcon=null;nativeMemberCache=null;
 try{
  $('#serverSettingsModal')?.classList.add('on');
  $('#serverSettingsBody').innerHTML='<p class="csm-loading">Chargement des paramètres…</p>';
  await getContext();render();
 }catch(e){notify('Paramètres du serveur : '+e.message,false);close()}finally{opening=false}
}
function close(){$('#serverSettingsModal')?.classList.remove('on','csm-open')}
async function openChannelContext(target){
 const channelRow=target.closest('[data-native-channel]');
 const group=target.closest('.cmd-server-section');
 const categoryId=group?.dataset.categoryId;
 const channelId=String(channelRow?.dataset.nativeChannel||categoryId||'');
 if(!channelId)return;
 try{await getContext()}catch(e){notify('Menu du salon : '+e.message,false);return}
 const ch=(ctx.data.channels||[]).find(x=>String(x.id)===channelId);
 if(!ch)return;
 document.getElementById('csm-channel-context')?.remove();
 const category=ch.type==='category',native=isNative(),editable=canEditChannels();
 const sheet=document.createElement('div');sheet.id='csm-channel-context';
 const title=escapeHtml((category?'Catégorie : ':'# ')+String(ch.name||'Salon'));
 const button=(action,icon,label)=>'<button type="button" data-csm-channel-action="'+action+'"><span class="csm-channel-context-icon">'+icon+'</span><span>'+label+'</span><span class="csm-channel-context-arrow">›</span></button>';
 sheet.innerHTML='<div class="csm-channel-context-shade"></div><section class="csm-channel-context-sheet" role="dialog" aria-modal="true" aria-label="Options de salon et catégorie">'+
   '<div class="csm-channel-context-handle"></div><h3>'+title+'</h3><div class="csm-channel-context-group">'+
   button('copy-link','🔗','Copier le lien')+button('copy-id','▣',category?'Copier l’identifiant de catégorie':'Copier l’identifiant du salon')+'</div>'+
   (editable?'<div class="csm-channel-context-group">'+button('edit','⚙',category?'Modifier la catégorie':'Modifier le salon')+
    button('duplicate','▤',category?'Dupliquer la catégorie':'Dupliquer le salon')+
    (category?button('create-in','＋','Créer un salon dans la catégorie'):'')+'</div>':'')+
   '<button class="csm-channel-context-dismiss" type="button" data-csm-channel-action="close">Fermer</button>'+
   '<p class="csm-channel-context-status" role="status" aria-live="polite"></p></section>';
 document.body.append(sheet);document.body.classList.add('csm-channel-context-open');
 const quit=()=>{sheet.remove();document.body.classList.remove('csm-channel-context-open')};
 sheet.querySelector('.csm-channel-context-shade').onclick=quit;
 sheet.querySelectorAll('[data-csm-channel-action]').forEach(el=>el.onclick=async()=>{
  const action=el.dataset.csmChannelAction,status=sheet.querySelector('.csm-channel-context-status');
  if(action==='close'){quit();return}
  if(action==='copy-link'||action==='copy-id'){
   const link=category?new URL('/native/'+encodeURIComponent(id()),location.origin).href:
      new URL('/native/'+encodeURIComponent(id())+'?channel='+encodeURIComponent(channelId),location.origin).href;
   const value=action==='copy-id'?channelId:link;
   try{await navigator.clipboard.writeText(value);status.textContent='Copié.'}catch{prompt('Copier',value)}return;
  }
  if(!editable)return;
  if(action==='edit'||action==='create-in'){
   const selectedId=channelId;quit();await open('channels');
   if(action==='edit'){editChannel(selectedId)}
   else{const form=$('#csm-create-channel');const select=form?.querySelector('[name="parentId"]');if(select){select.value=String(ch.source_channel_id||ch.id);form.querySelector('[name="name"]')?.focus();form.scrollIntoView({block:'nearest'})}}
   return;
  }
  if(action==='duplicate'){
   if(!confirm('Dupliquer '+(category?'cette catégorie':'ce salon')+' dans CMD Sphere ?'))return;
   el.disabled=true;
   try{await mutate(category?'create_category':'create_channel',{name:String(ch.name||'Salon')+' copie',type:category?'category':ch.type,
      parentId:category?'':String(ch.source_parent_id||ch.parentId||''),topic:category?'':String(ch.topic||'')});quit()}
   catch(e){status.textContent=e.message;el.disabled=false}
  }
 });
}
let csmLongPress=null,csmLongPressFiredUntil=0;
document.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'||!e.target.closest('.cmd-channel-row[data-native-channel],.cmd-category-toggle'))return;
 const target=e.target.closest('.cmd-channel-row[data-native-channel],.cmd-category-toggle');
 csmLongPress={target,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
  csmLongPress=null;csmLongPressFiredUntil=Date.now()+1200;void openChannelContext(target)
 },550)};
},{passive:true});
document.addEventListener('pointermove',e=>{if(csmLongPress&&(Math.abs(e.clientX-csmLongPress.x)>12||Math.abs(e.clientY-csmLongPress.y)>12)){clearTimeout(csmLongPress.timer);csmLongPress=null}},{passive:true});
for(const event of ['pointerup','pointercancel','scroll'])document.addEventListener(event,()=>{if(csmLongPress){clearTimeout(csmLongPress.timer);csmLongPress=null}},{passive:true,capture:true});
document.addEventListener('click',e=>{if(Date.now()<csmLongPressFiredUntil&&e.target.closest('.cmd-channel-row[data-native-channel],.cmd-category-toggle')){e.preventDefault();e.stopImmediatePropagation()}},true);

async function update(){
 nativeMemberCache=null;await getContext();render();
 try{const st=state();if(st?.nativeGuild&&typeof selectNative==='function')await selectNative(st.nativeGuild,document.querySelector('.rail-server.active'))}catch{}
}
function requireConfirmation(message){
 if(ctx?.source&&isNative())return confirm('Serveur externe importé : '+message+'\n\nCette action peut aussi modifier le serveur externe si un bot autorisé est connecté. Continuer ?');
 if(ctx?.source&&!isNative())return confirm('Modifier le serveur externe via le bot autorisé ?\n\n'+message);
 return true;
}
async function mutate(action,payload){
 const isChannelAction=['create_category','create_channel','update_channel','delete_channel','set_channel_permissions'].includes(action);
 if(!(isChannelAction?canEditChannels():action.includes('role')?canEditRoles():canEdit()))throw Error('Permissions de gestion manquantes.');
 if(!requireConfirmation('Confirmer : '+action.replaceAll('_',' ')))return null;
 const r=await request(isNative()?'/api/native/action':'/api/dashboard/action',
  {...(isNative()?{nativeGuildId:id()}:{guildId:id(),bot:ctx.bot}),action,...payload});
 notify(r.warning||'Modification enregistrée.',!r.warning);
 await update();return r;
}
async function prepareServerIcon(file){
 if(!file)throw Error('Choisis une photo.');
 const filename=String(file.name||'');
 const header=new Uint8Array(await file.slice(0,6).arrayBuffer());
 const gif=String.fromCharCode(...header);
 if(gif==='GIF87a'||gif==='GIF89a'){
  if(file.size>2099000)throw Error('GIF trop volumineux : 2 Mo maximum.');
  return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve('data:image/gif;base64,'+String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('GIF illisible'));reader.readAsDataURL(file)});
 }
 if(!(/^image\//i.test(file.type)||/\.(heic|heif|jpg|jpeg|png|webp)$/i.test(filename)))throw Error('Choisis une image JPEG, PNG, WebP ou HEIC compatible.');
 if(file.size>30*1024*1024)throw Error('Photo trop volumineuse (30 Mo maximum).');
 const blobUrl=URL.createObjectURL(file);
 try{
  const photo=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Image incompatible. Sur iPhone, exporte-la en JPEG.'));img.src=blobUrl});
  const iw=photo.naturalWidth,ih=photo.naturalHeight;
  if(!iw||!ih)throw Error('Image illisible.');
  return await new Promise((resolve,reject)=>{
   const screen=document.createElement('div');screen.className='csm-crop-screen';screen.setAttribute('role','dialog');screen.setAttribute('aria-modal','true');screen.setAttribute('aria-label',"Zoomer et recadrer la photo");
   screen.innerHTML='<section class="csm-crop-card"><header><button type="button" data-crop-cancel aria-label="Annuler">✕</button><strong>Modifier la photo</strong><button type="button" data-crop-accept>Appliquer</button></header><p>Déplace l’image avec ton doigt et ajuste le zoom.</p><canvas class="csm-crop-preview" width="300" height="300" aria-label="Aperçu du recadrage rond"></canvas><label for="csmCropZoom">Zoom</label><input id="csmCropZoom" type="range" min="1" max="4" value="1" step="0.01"><button type="button" data-crop-reset>Recentrer l’image</button></section>';
   document.body.append(screen);document.body.classList.add('csm-crop-open');
      const preview=screen.querySelector('canvas'),context=preview.getContext('2d'),zoomInput=screen.querySelector('input'),base=Math.max(300/iw,300/ih);
   if(!context){screen.remove();document.body.classList.remove('csm-crop-open');reject(Error('Éditeur indisponible'));return}
   let zoom=1,dx=0,dy=0;
   const touches=new Map();let gesture=null;
   const draw=(c,size)=>{const z=size/300,sw=iw*base*zoom*z,sh=ih*base*zoom*z;c.fillStyle='#24202d';c.fillRect(0,0,size,size);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(photo,(size-sw)/2+dx*z,(size-sh)/2+dy*z,sw,sh)};
   const clamp=()=>{const w=iw*base*zoom,h=ih*base*zoom;const mx=Math.max(0,(w-300)/2),my=Math.max(0,(h-300)/2);dx=Math.max(-mx,Math.min(mx,dx));dy=Math.max(-my,Math.min(my,dy))};
   const redraw=()=>{clamp();draw(context,300)};
   const cleanup=()=>{screen.remove();document.body.classList.remove('csm-crop-open');document.removeEventListener('keydown',escapeHandler)};
   const cancel=()=>{cleanup();reject(Error('Recadrage annulé'))};
   const escapeHandler=e=>{if(e.key==='Escape')cancel()};
   document.addEventListener('keydown',escapeHandler);
   const point=e=>{const b=preview.getBoundingClientRect();const scale=300/b.width;return{x:(e.clientX-b.left)*scale,y:(e.clientY-b.top)*scale}};
   const pinch=()=>{const a=[...touches.values()];if(a.length<2)return null;return {x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.max(2,Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y))}};
   const resetGesture=()=>{const p=pinch();gesture=p?{...p,zoom,dx,dy}:null};
   screen.querySelector('[data-crop-cancel]').onclick=cancel;
   screen.querySelector('[data-crop-reset]').onclick=()=>{dx=0;dy=0;zoom=1;zoomInput.value='1';resetGesture();redraw()};
   zoomInput.oninput=()=>{zoom=Number(zoomInput.value);redraw();resetGesture()};
   preview.addEventListener('pointerdown',e=>{e.preventDefault();touches.set(e.pointerId,point(e));try{preview.setPointerCapture(e.pointerId)}catch{}resetGesture()});
   preview.addEventListener('pointermove',e=>{
    if(!touches.has(e.pointerId))return;e.preventDefault();
    const old=touches.get(e.pointerId),now=point(e);touches.set(e.pointerId,now);
    if(touches.size===1){dx+=now.x-old.x;dy+=now.y-old.y}
    else{
     if(!gesture)resetGesture();
     const current=pinch();
     if(current&&gesture){const ratio=current.d/gesture.d;zoom=Math.max(1,Math.min(4,gesture.zoom*ratio));
       const factor=zoom/gesture.zoom;
       dx=current.x-150-(gesture.x-150-gesture.dx)*factor;
       dy=current.y-150-(gesture.y-150-gesture.dy)*factor;
       zoomInput.value=String(zoom);
     }
    }
    redraw();
   },{passive:false});
   const release=e=>{touches.delete(e.pointerId);resetGesture()};
   preview.addEventListener('pointerup',release);preview.addEventListener('pointercancel',release);
   preview.addEventListener('lostpointercapture',release);
   screen.querySelector('[data-crop-accept]').onclick=()=>{
    try{const out=document.createElement('canvas');out.width=512;out.height=512;const cc=out.getContext('2d');if(!cc)throw Error('Conversion impossible');clamp();draw(cc,512);
     let result=out.toDataURL('image/jpeg',0.89);if(result.length>2400000)result=out.toDataURL('image/jpeg',0.72);
     if(!/^data:image\/jpeg;base64,/.test(result)||result.length>2700000)throw Error('Photo trop volumineuse après recadrage');
     cleanup();resolve(result);
    }catch(err){const p=screen.querySelector('p');if(p)p.textContent=err.message||'Erreur de recadrage'}
   };
   redraw();
  });
 }finally{URL.revokeObjectURL(blobUrl)}
}
window.cmdPrepareServerIcon=prepareServerIcon;
async function readIcon(e){
 const file=e.target.files?.[0];if(!file)return;
 const input=e.target;input.disabled=true;
 try{
  const icon=await prepareServerIcon(file);newIcon=icon;
  const preview=$('.csm-icon-preview');if(preview)preview.innerHTML=gicon();
  notify('Photo prête. Appuie sur « Enregistrer les modifications » pour l’appliquer.');
 }catch(error){notify(error.message,false)}
 finally{input.disabled=false;input.value=''}
}
async function saveIdentity(e){
 e.preventDefault();if(!isNative()||!ctx.owner)return;
 const f=e.currentTarget,fd=new FormData(f);
 try{
  const bannerFile=fd.get('serverBanner');let bannerDataUrl;
  if(bannerFile?.size){if(bannerFile.size>2099000)throw Error('Bannière : 2 Mo maximum');bannerDataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Bannière illisible'));reader.readAsDataURL(bannerFile)})}
  const result=await request('/api/native/server-identity',{bannerDataUrl,guildId:id(),name:String(fd.get('name')||'').trim(),description:String(fd.get('description')||''),iconDataUrl:newIcon||undefined,isPublic:fd.has('isPublic'),welcomeMessage:fd.has('welcomeMessage'),defaultNotifications:fd.get('defaultNotifications'),showBoostBar:fd.has('showBoostBar')});
  const verification=String(fd.get('verificationLevel')||'none');
  await request('/api/native/verification',{guildId:id(),level:verification},'PATCH');
  notify('Identité et vérification du serveur CMD Sphere enregistrées.');newIcon=null;await update();
 }catch(e){notify(e.message,false)}
}
function revealChannelCreate(kind='text'){
 const form=document.getElementById('csm-create-channel');if(!form){notify('Permission Gérer les salons nécessaire.',false);return}
 form.hidden=false;const select=form.querySelector('[name="type"]');
 if(select){select.value=kind;select.dispatchEvent(new Event('change',{bubbles:true}))}
 form.scrollIntoView({block:'center',behavior:'smooth'});form.querySelector('[name="name"]')?.focus({preventScroll:true});
}

// Réorganiser is bound directly to its current button on every modal render.
// Local CMD Sphere drag-and-drop. Native channel/category ordering is never sent to Discord.
function openChannelReorderChooser(){
 if(!isNative()||!canEditChannels()){notify('Réorganiser nécessite la permission Gérer les salons sur CMD Sphere.',false);return}
 document.querySelector('#csm-reorder-chooser')?.remove();
 const sheet=document.createElement('div');sheet.id='csm-reorder-chooser';
 sheet.innerHTML='<div class="csm-reorder-dim"></div><section role="dialog" aria-modal="true" aria-label="Réorganiser les salons" class="csm-reorder-choices"><span class="csm-reorder-handle"></span><h2>Réorganiser</h2><div class="csm-reorder-types">'+
 '<button data-reorder-type="category"><span>▦</span>Catégories <b>›</b></button>'+
 '<button data-reorder-type="text"><span>#</span>Salons textuels <b>›</b></button>'+
 '<button data-reorder-type="voice"><span>◖))</span>Salons vocaux <b>›</b></button></div></section>';
 document.body.append(sheet);
 sheet.querySelector('.csm-reorder-dim').onclick=()=>sheet.remove();
 sheet.querySelectorAll('[data-reorder-type]').forEach(button=>button.onclick=()=>{const mode=button.dataset.reorderType;sheet.remove();openChannelReorderMode(mode)});
}
function openChannelReorderMode(mode){
 if(!isNative()||!canEditChannels()||!['category','text','voice'].includes(mode))return;
 const src=ctx.data.channels||[],allowed=mode==='category'?['category']:mode==='voice'?['voice']:['text','announcement','forum','media'];
 const sort=(a,b)=>Number(a.position||0)-Number(b.position||0)||String(a.name||'').localeCompare(String(b.name||''),'fr');
 const items=src.filter(c=>allowed.includes(String(c.type))).slice().sort(sort);
 const cats=src.filter(c=>c.type==='category').slice().sort(sort);
 const catById=categoryIndex(cats);
 const groupOf=c=>categoryOf(c,catById);
 const linkedRooms=src.filter(c=>c.type!=='category');
 const linkedCount=new Map();
 for(const room of linkedRooms){const key=groupOf(room);linkedCount.set(key,(linkedCount.get(key)||0)+1)}
 // The server only updates category positions; never detach or reorder their children.
 const initialParents=new Map(linkedRooms.map(room=>[String(room.id),groupOf(room)]));
 const label=mode==='category'?'Catégories':mode==='text'?'Salons textuels':'Salons vocaux';
 document.querySelector('#csm-reorder-screen')?.remove();
 const page=document.createElement('div');page.id='csm-reorder-screen';
 const rowHtml=c=>'<div class="csm-sort-row" role="listitem" data-sort-id="'+escapeHtml(String(c.id))+'" data-sort-kind="'+escapeHtml(String(c.type))+'"><span class="csm-sort-symbol">'+(mode==='category'?'▦':mode==='voice'?'🔊':'#')+'</span><div class="csm-sort-title"><strong>'+escapeHtml(c.name)+'</strong>'+(mode==='category'?'<small class="csm-sort-child-count">'+(linkedCount.get(String(c.source_channel_id||c.id))||0)+' salon(s) lié(s)</small>':'')+'</div><button type="button" class="csm-sort-grip" title="Maintenir et déplacer avec le doigt" aria-label="Déplacer '+escapeHtml(c.name)+'" aria-describedby="csm-sort-help">⠿</button></div>';
 const groups=[{id:'',name:'Sans catégorie'},...cats.map(c=>({id:String(c.source_channel_id||c.id),name:String(c.name) }))];
 const content=mode==='category'?items.map(rowHtml).join(''):groups.map(g=>{
   const children=items.filter(c=>groupOf(c)===g.id);
   return '<section class="csm-sort-bucket" data-sort-parent="'+escapeHtml(g.id)+'"><h3 class="csm-sort-bucket-title">'+escapeHtml(g.name)+'</h3>'+
    '<div class="csm-sort-rows" role="group" aria-label="'+escapeHtml(g.name)+'">'+children.map(rowHtml).join('')+'</div></section>';
 }).join('');
 page.innerHTML='<header><button type="button" data-sort-close aria-label="Retour">‹</button><strong>Salons</strong><button type="button" data-sort-done>Terminé</button></header>'+
 '<p id="csm-sort-help" class="csm-reorder-instructions">'+(mode==='category'?'Glisse la catégorie avec les six points. Tous ses salons liés suivent automatiquement.':'Maintiens les six points et dépose le salon dans une autre catégorie, même vide. Approche ton doigt du bord de l’écran pour faire défiler.')+'</p>'+
 '<div class="csm-reorder-scroll"><div class="csm-reorder-list '+(mode==='category'?'csm-sort-categories':'csm-sort-with-categories')+'" role="list">'+content+'</div></div>'+
 '<p class="csm-reorder-status" role="status" aria-live="polite">'+(items.length?'Déplace un élément avec son icône ⠿.':'Aucun élément de ce type à réorganiser.')+'</p>';
 document.body.append(page);document.body.classList.add('csm-reordering');
 const list=page.querySelector('.csm-reorder-list'),scroller=page.querySelector('.csm-reorder-scroll'),status=page.querySelector('.csm-reorder-status');
 const controller=new AbortController();
 const rows=()=>[...list.querySelectorAll('.csm-sort-row[data-sort-id]')];
 const buckets=()=>[...list.querySelectorAll('.csm-sort-bucket')];
 const snapshot=()=>rows().map(row=>({id:row.dataset.sortId,parentId:mode==='category'?null:(row.closest('.csm-sort-bucket')?.dataset.sortParent||null)}));
 const place=(row,at)=>{if(!row)return;const target=mode==='category'?list:(buckets().find(b=>b.dataset.sortParent===(at.parentId||''))?.querySelector('.csm-sort-rows'));if(target)target.append(row)};
 const restore=before=>{const table=new Map(rows().map(row=>[row.dataset.sortId,row]));for(const p of before)place(table.get(p.id),p)};
 const categoryNames=new Map(groups.map(g=>[g.id,g.name]));
 const updateLabels=()=>{if(mode==='category')return;for(const row of rows()){const parent=row.closest('.csm-sort-bucket')?.dataset.sortParent||'';row.title='Catégorie : '+(categoryNames.get(parent)||'Sans catégorie')}};
 let drag=null,saving=false,raf=0;
 const stop=()=>{if(!drag)return;clearTimeout(drag.timer);if(raf)cancelAnimationFrame(raf);raf=0;drag.row.classList.remove('csm-sort-dragging');drag.ghost?.remove();drag=null;};
 // Category identity is chosen from fixed heading boundaries instead of row
 // hit testing. Rows move during a drag, and hit testing those rows can make
 // the selected category jump between siblings (especially during auto-scroll).
 const nearestBucket=y=>{
  const all=buckets();if(!all.length)return null;
  const view=scroller.getBoundingClientRect();
  const cy=Math.max(view.top+2,Math.min(view.bottom-2,y));
  let chosen=all[0];
  for(const bucket of all){
   const heading=bucket.querySelector('.csm-sort-bucket-title');
   const r=(heading||bucket).getBoundingClientRect();
   if(cy>=r.top+r.height*.42)chosen=bucket;
   else break;
  }
  return chosen;
 };
 let highlightedBucket=null;
 const preview=()=>{
  if(!drag?.started)return;
  drag.ghost.style.top=(drag.y-drag.offset)+'px';
  const destination=mode==='category'?null:nearestBucket(drag.y);
  const target=mode==='category'?list:destination?.querySelector('.csm-sort-rows');
  if(highlightedBucket!==destination){
   if(highlightedBucket){highlightedBucket.style.borderColor='';highlightedBucket.style.background='';highlightedBucket.classList.remove('csm-sort-target')}
   highlightedBucket=destination;
   if(destination){destination.style.borderColor='#9784ef';destination.style.background='#42334e66';destination.classList.add('csm-sort-target')}
  }
  if(!target)return;
  const others=[...target.children].filter(row=>row!==drag.row);
  let next=null;
  for(const row of others){const r=row.getBoundingClientRect();if(drag.y<r.top+r.height/2){next=row;break}}
  if(drag.row.parentElement!==target||drag.row.nextElementSibling!==next)target.insertBefore(drag.row,next);
  updateLabels();
  if(destination&&mode!=='category'){
   const destName=categoryNames.get(destination.dataset.sortParent||'')||'Sans catégorie';
   status.textContent='Déplacer dans « '+destName+' » : relâche pour enregistrer.';
  }
 };
 const autoscroll=()=>{
  raf=0;if(!drag?.started)return;
  const rect=scroller.getBoundingClientRect(),edge=Math.min(125,rect.height*.26);let amount=0;
  if(drag.y<rect.top+edge)amount=-Math.min(32,Math.max(4,(rect.top+edge-drag.y)*.40));
  else if(drag.y>rect.bottom-edge)amount=Math.min(32,Math.max(4,(drag.y-(rect.bottom-edge))*.40));
  if(amount){const oldTop=scroller.scrollTop;scroller.scrollTop=Math.max(0,Math.min(scroller.scrollHeight-scroller.clientHeight,oldTop+amount));}
  preview();raf=requestAnimationFrame(autoscroll);
 };
 const start=()=>{
  if(!drag||drag.started||saving)return;
  drag.started=true;const r=drag.row.getBoundingClientRect();drag.offset=r.height/2;
  if(navigator.vibrate)try{navigator.vibrate(12)}catch{}
  drag.ghost=drag.row.cloneNode(true);drag.ghost.classList.add('csm-sort-ghost');
  drag.ghost.style.width=r.width+'px';drag.ghost.style.left=r.left+'px';document.body.append(drag.ghost);
  drag.row.classList.add('csm-sort-dragging');
  status.textContent=mode==='category'?'Glisse vers le haut ou le bas pour réorganiser les catégories.':'Glisse le salon dans la catégorie souhaitée, puis relâche pour enregistrer.';
  preview();raf=requestAnimationFrame(autoscroll);
 };
 const onMove=e=>{
  if(!drag||drag.pointer!==e.pointerId)return;
  drag.y=e.clientY;drag.clientX=e.clientX;
  // Dedicated grip uses touch-action:none; immediate movement must begin the drag,
  // not cancel it. This is how Discord's reorder handle behaves on iPhone.
  if(!drag.started&&Math.hypot(e.clientX-drag.x,e.clientY-drag.startY)>8){
   clearTimeout(drag.timer);start();
  }
  if(drag.started){e.preventDefault();preview()}
 };
 const onCancel=e=>{if(drag&&drag.pointer===e.pointerId){const before=drag.before;stop();
  if(highlightedBucket){highlightedBucket.style.borderColor='';highlightedBucket.style.background='';highlightedBucket.classList.remove('csm-sort-target');highlightedBucket=null}
  restore(before);updateLabels()}};
 const onUp=async e=>{
  if(!drag||e.pointerId!==drag.pointer)return;
  const before=drag.before,started=drag.started;stop();
  if(highlightedBucket){highlightedBucket.style.borderColor='';highlightedBucket.style.background='';highlightedBucket.classList.remove('csm-sort-target');highlightedBucket=null}
  if(!started)return;
  const after=snapshot();
  if(JSON.stringify(after)===JSON.stringify(before)){status.textContent='Aucun changement.';return}
  saving=true;status.textContent='Enregistrement de la nouvelle position et catégorie…';
  try{
   await request('/api/native/action',{nativeGuildId:id(),action:'reorder_channels',mode,channelIds:after.map(x=>x.id),placements:after});
  }catch(err){
   restore(before);updateLabels();saving=false;
   status.textContent='Modification non enregistrée : '+err.message;return;
  }
  try{
   await getContext();
   const saved=ctx.data.channels||[];
   const actual=saved.filter(c=>allowed.includes(String(c.type))).slice().sort(sort).map(c=>String(c.id));
   const expected=after.map(x=>String(x.id));
   if(actual.length!==expected.length||actual.some((v,i)=>v!==expected[i]))throw Error('Le serveur ne confirme pas encore le nouvel ordre.');
   if(mode==='category'){
    const aliases=categoryIndex(saved.filter(c=>c.type==='category'));
    for(const room of saved.filter(c=>c.type!=='category')){
     if(initialParents.has(String(room.id))&&initialParents.get(String(room.id))!==categoryOf(room,aliases))throw Error('La catégorie d’un salon a changé pendant la réorganisation.');
    }
   }else{
    const aliases=new Map();
    for(const c of (ctx.data.channels||[]).filter(c=>c.type==='category')){
     const canonical=String(c.source_channel_id||c.id);
     aliases.set(String(c.id),canonical);aliases.set(canonical,canonical);
    }
    const byId=new Map(saved.map(c=>[String(c.id),c]));
    for(const entry of after){
     const ch=byId.get(String(entry.id));
     const parent=aliases.get(String(ch?.source_parent_id||ch?.parentId||''))||'';
     const expectedParent=aliases.get(String(entry.parentId||''))||'';
     if(!ch||parent!==expectedParent)throw Error('Le serveur ne confirme pas le changement de catégorie.');
    }
   }
   status.textContent=mode==='category'?'✓ Catégories réorganisées, salons liés conservés.':'✓ Ordre et catégorie confirmés après lecture du serveur.';
  }catch(err){
   status.textContent='Commande acceptée, mais vérification incomplète : '+err.message+' Ouvre à nouveau Réorganiser pour contrôler.';
  }finally{saving=false}
 };
 const close=()=>{if(saving)return;stop();
  if(highlightedBucket){highlightedBucket.style.borderColor='';highlightedBucket.style.background='';highlightedBucket.classList.remove('csm-sort-target');highlightedBucket=null}
  controller.abort();page.remove();document.body.classList.remove('csm-reordering');void update().catch(e=>notify(e.message,false))};
 page.querySelector('[data-sort-close]').onclick=close;page.querySelector('[data-sort-done]').onclick=close;
 page.addEventListener('pointerdown',e=>{
  const grip=e.target.closest('.csm-sort-grip');if(!grip||saving||!items.length)return;
  if(drag)stop();
  const row=grip.closest('.csm-sort-row');if(!row)return;
  drag={row,pointer:e.pointerId,x:e.clientX,clientX:e.clientX,startY:e.clientY,y:e.clientY,started:false,before:snapshot(),timer:setTimeout(start,e.pointerType==='mouse'?0:240)};
  // Capture on the stationary overlay: the row and grip can change DOM parents
  // while dragging between categories, which otherwise drops pointer capture on iOS.
  try{page.setPointerCapture(e.pointerId)}catch{}
 },{signal:controller.signal});
 document.addEventListener('pointermove',onMove,{passive:false,signal:controller.signal});
 document.addEventListener('pointerup',onUp,{signal:controller.signal});
 document.addEventListener('pointercancel',onCancel,{signal:controller.signal});
 updateLabels();
}

async function createChannel(e){
 e.preventDefault();const fd=new FormData(e.currentTarget),type=String(fd.get('type')||'text');
 const name=String(fd.get('name')||'').trim(),parentId=type==='category'?'':String(fd.get('parentId')||'');
 if(!name){notify('Indique le nom du salon ou de la catégorie.',false);return}
 try{await mutate(type==='category'?'create_category':'create_channel',{name,type,parentId,topic:''})}catch(e){notify(e.message,false)}
}
function editChannel(chId){
 const ch=(ctx.data.channels||[]).find(x=>String(x.id)===String(chId));if(!ch)return;
 currentTab='channels';editing={type:'channel',id:ch.id};
 const cats=(ctx.data.channels||[]).filter(x=>x.type==='category'&&String(x.id)!==String(ch.id));
 const parent=ch.source_parent_id||ch.parentId||'';
 const panel=$('#csm-channel-editor');
 panel.innerHTML='<form id="csm-channel-form" class="csm-form csm-sub"><h3>'+(ch.type==='category'?'Modifier la catégorie : ':'Modifier le salon : ')+escapeHtml(ch.name)+'</h3><p class="csm-lead">Vue d’ensemble · Renommer, organiser et enregistrer</p>'+field('Nom','name',ch.name,'required maxlength="100"')+
 '<label class="csm-field">Type<select name="type" '+(ch.type==='category'?'disabled':'')+'>'+options(ch.type,types)+'</select></label>'+
 (ch.type==='category'?'':'<label class="csm-field">Catégorie<select name="parentId">'+options(parent,[['','Aucune'],...cats.map(x=>[x.source_channel_id||x.id,x.name])])+'</select></label>')+
 (ch.type==='category'?'':'<label class="csm-field">Sujet<textarea name="topic" maxlength="1024">'+escapeHtml(ch.topic||'')+'</textarea></label>')+
 (isNative()&&['text','announcement','forum','media'].includes(ch.type)?'<label class="csm-field">Mode lent · délai entre messages<select name="slowmodeSeconds">'+options(String(ch.slowmode_seconds||0),[['0','Désactivé'],['5','5 secondes'],['10','10 secondes'],['15','15 secondes'],['30','30 secondes'],['60','1 minute'],['120','2 minutes'],['300','5 minutes'],['600','10 minutes'],['900','15 minutes'],['1800','30 minutes'],['3600','1 heure'],['7200','2 heures'],['21600','6 heures']])+'</select></label><p class="csm-lead">Délai appliqué sur le serveur pour chaque membre. Les administrateurs et rôles de gestion sont exemptés.</p>':'')+
 '<div class="csm-actions"><button type="submit" class="csm-btn primary">Enregistrer</button>'+btn('Supprimer','delete-channel','danger')+btn('Annuler','cancel-channel')+'</div></form>'+
 (isNative()&&ch.type==='forum'?'<section id="csm-forum-tags-editor" class="csm-form csm-sub" aria-label="Tags du forum"><h3>Tags et galerie du forum</h3><label class="csm-field">Tags (un nom par ligne, 20 maximum)<textarea id="csm-forum-tags-list" maxlength="1200" rows="5" placeholder="Questions&#10;Annonces&#10;Tutoriels"></textarea></label><label class="csm-field"><input type="checkbox" id="csm-forum-gallery"> Affichage en galerie</label><div class="csm-actions"><button id="csm-forum-tags-save" type="button" class="csm-btn primary">Enregistrer les tags</button></div><p id="csm-forum-tags-status" role="status" aria-live="polite"></p></section>':'');
 panel.querySelector('form').addEventListener('submit',async e=>{
  e.preventDefault();const d=new FormData(e.currentTarget);
  try{await mutate('update_channel',{channelId:ch.id,name:String(d.get('name')||'').trim(),type:ch.type==='category'?'category':String(d.get('type')||'text'),parentId:ch.type==='category'?'':String(d.get('parentId')||''),topic:ch.type==='category'?'':String(d.get('topic')||''),...(isNative()&&d.has('slowmodeSeconds')?{slowmodeSeconds:Number(d.get('slowmodeSeconds'))}:{})})}catch(e){notify(e.message,false)}
 });
 panel.querySelectorAll('[data-csm-action]').forEach(e=>e.addEventListener('click',()=>action(e.dataset.csmAction)));
 const forumBox=panel.querySelector('#csm-forum-tags-editor');
 if(forumBox){
  const output=forumBox.querySelector('#csm-forum-tags-status'),list=forumBox.querySelector('#csm-forum-tags-list'),gallery=forumBox.querySelector('#csm-forum-gallery'),save=forumBox.querySelector('#csm-forum-tags-save');
  const endpoint='/api/forums/tags',guildId=id(),channelId=String(ch.id);
  const report=(message)=>{output.textContent=message};
  fetch(endpoint+'?guildId='+safe(guildId)+'&channelId='+safe(channelId),{credentials:'same-origin',cache:'no-store'}).then(async response=>{
   const data=await response.json();if(!response.ok)throw Error(data.error||'Chargement impossible.');
   if(!forumBox.isConnected)return;
   list.value=(Array.isArray(data.tags)?data.tags:[]).map(t=>t.name+(t.color&&t.color!=='#9863d5'?' | '+t.color:'')).join('\n');
   gallery.checked=data.gallery===true;
  }).catch(e=>report(e.message));
  save.addEventListener('click',async()=>{
   const tags=list.value.split(/\r?\n/).map(t=>t.trim()).filter(Boolean).map(line=>{
    const split=line.lastIndexOf('|');
    return {name:(split<0?line:line.slice(0,split)).trim(),color:(split<0?'#9863d5':line.slice(split+1)).trim()};
   });
   save.disabled=true;report('Enregistrement…');
   try{
    const response=await fetch(endpoint,{method:'PATCH',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({guildId,channelId,tags,gallery:gallery.checked})});
    const data=await response.json();if(!response.ok)throw Error(data.error||'Échec de la sauvegarde.');
    report('Tags et galerie enregistrés pour ce forum CMD Sphere.');
   }catch(e){report(e.message);notify(e.message,false)}finally{save.disabled=false}
  });
 }
 panel.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function editRole(roleId){
 const role=(ctx.data.roles||[]).find(x=>String(x.id)===String(roleId));if(!role)return;
 editing={type:'role',id:role.id};showRole(role);
}
function showRole(role){
 const box=$('#csm-role-editor');box.innerHTML=roleEditor(role);
 if(role&&isNative()&&ctx.owner){const section=document.createElement('section');section.id='csm-role-member-assignments';section.className='csm-role-member-assignments';box.append(section);void renderRoleAssignments(role)}
 if(role&&ctx.owner&&isNative()){
  const hosting=box.querySelector('[data-csm-hosting-permission]');
  if(hosting){hosting.onchange=async()=>{const enabled=hosting.checked;hosting.disabled=true;
   try{await request('/api/cmd-hosting/roles?guildId='+safe(id()),{kind:'permission',roleId:role.id,enabled});
    const record=hostingRoleData?.roles?.find(r=>String(r.id)===String(role.id));if(record)record.enabled=enabled;
    notify('Permission Gérer CMD Hosting '+(enabled?'activée':'désactivée'));
   }catch(e){hosting.checked=!enabled;notify(e.message,false)}finally{hosting.disabled=false}
  }}
  if(hostingRoleData)renderHostingRoleMembers(role);
 }

 box.querySelector('form').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.currentTarget,d=new FormData(f),permissions={};
  f.querySelectorAll('[data-csm-permission]').forEach(v=>{permissions[v.dataset.csmPermission]=v.checked});
  try{await mutate(role?'update_role':'create_role',{...Object.fromEntries(d.entries()),...(role?{roleId:role.id}:{}),permissions,hoist:d.has('hoist'),mentionable:d.has('mentionable')})}catch(e){notify(e.message,false)}
 });
 box.querySelectorAll('[data-csm-action]').forEach(e=>e.addEventListener('click',()=>action(e.dataset.csmAction)));
 box.scrollIntoView({behavior:'smooth',block:'nearest'});
}
async function submitGuildLifecycle(kind,targetUserId=''){
 if(!isNative()||!ctx?.data?.guild?.id)return notify('Choisis un serveur CMD Sphere.',false);
 const gid=id(),name=String(ctx.data.guild.name||''),owner=!!ctx.owner;
 if(kind==='delete'&&!owner)return notify('Seul le propriétaire peut supprimer le serveur.',false);
 if(kind==='transfer'&&!owner)return notify('Seul le propriétaire peut transférer le serveur.',false);
 if(kind==='leave'&&owner)return notify('Transfère la propriété avant de quitter ton serveur.',false);
 let confirmName='';
 if(kind==='delete'||kind==='transfer'){
  const explanation=kind==='delete'?
    'SUPPRESSION DÉFINITIVE de ce serveur CMD Sphere, ses salons, rôles et messages locaux. Aucun serveur Discord externe ne sera supprimé.':
    'Tu céderas tous les droits de propriétaire au membre choisi. Cette action ne peut pas être annulée par ton compte.';
  const typed=window.prompt(explanation+'\n\nSaisis exactement le nom du serveur pour confirmer :\n'+name);
  if(typed===null)return;
  confirmName=typed;
  if(confirmName!==name)return notify('Le nom de confirmation ne correspond pas.',false);
 }else if(!window.confirm('Quitter « '+name+' » ? Tu perdras l’accès à ce serveur tant que tu n’auras pas reçu une nouvelle invitation.'))return;
 try{
  const result=await request('/api/native/guild-lifecycle',{kind,guildId:gid,confirmName,targetUserId});
  if(!result.ok)throw Error("Action non confirmée");
  close();
  try{sessionStorage.removeItem('cmd-native-last-guild')}catch{}
  location.assign('/dashboard');
 }catch(error){notify('Action impossible : '+error.message,false)}
}
async function openTransferGuild(){
 const box=$('#csm-transfer-ui');if(!box)return;
 box.textContent='Chargement des membres pouvant recevoir la propriété…';
 try{
  const data=await fetchNativeMemberCache(true);
  if(!box.isConnected)return;
  const members=(data.members||[]).filter(m=>m.membership_role!=='owner');
  box.replaceChildren();
  if(!members.length){const p=document.createElement('p');p.className='csm-info';p.textContent='Il faut au moins un autre membre pour transférer la propriété. Invite une personne d’abord.';box.append(p);box.append(newInviteButton());return}
  const label=document.createElement('label');label.className='csm-field';label.textContent='Nouveau propriétaire';
  const select=document.createElement('select');select.setAttribute('aria-label','Sélectionner le nouveau propriétaire');
  for(const member of members){const option=document.createElement('option');option.value=String(member.user_id);option.textContent=member.display_name||'Membre';select.append(option)}
  label.append(select);box.append(label);
  const button=document.createElement('button');button.type='button';button.className='csm-btn danger';button.textContent='Confirmer le transfert';
  button.onclick=async()=>{button.disabled=true;try{await submitGuildLifecycle('transfer',select.value)}finally{button.disabled=false}};
  box.append(button);
 }catch(error){box.textContent='Impossible de charger les membres : '+error.message}
}

async function action(which){
 if(which==='delete-guild'){await submitGuildLifecycle('delete');return}
 if(which==='leave-guild'){await submitGuildLifecycle('leave');return}
 if(which==='transfer-guild'){await openTransferGuild();return}
 if(which==='overview'||which==='channels'||which==='roles'){currentTab=which;editing=null;render();return}
 if(which==='new-role'){if(!canEditRoles())return;if(isNative()){try{await window.cmdOpenRoleWizard({guildId:id(),onDone:async()=>{notify('Rôle créé et enregistré dans CMD Sphere.');await update()}})}catch(e){notify(e.message,false)}return}editing={type:'role',id:null};showRole(null);return}
 if(which==='cancel-channel'){$('#csm-channel-editor').innerHTML='';editing=null;return}
 if(which==='cancel-role'){$('#csm-role-editor').innerHTML='';editing=null;return}
 if(which==='delete-channel'){
  if(!editing||editing.type!=='channel')return;
  if(!confirm('Supprimer ce salon et ses éventuels messages locaux ? Cette action est irréversible.'))return;
  try{await mutate('delete_channel',{channelId:editing.id})}catch(e){notify(e.message,false)}return;
 }
 if(which==='delete-role'){
  if(!editing||editing.type!=='role')return;
  if(!confirm('Supprimer ce rôle ? Cette action est irréversible.'))return;
  try{await mutate('delete_role',{roleId:editing.id})}catch(e){notify(e.message,false)}return;
 }
 if(which==='sync-native'){
  if(!isNative()||!ctx.source)return;
  try{const res=await request('/api/native/sync',{nativeGuildId:id()});notify(res.warning||(res.botless?'Nom et icône actualisés. Catégories et salons non accessibles au bot.':'Catégories, salons et rôles accessibles synchronisés.'),!res.botless&&!res.warning);await update()}
  catch(err){notify('Synchronisation impossible : '+err.message,false)}return;
 }
 if(which==='mirror-history'){close();if(typeof openMirrorManager==='function')openMirrorManager();return}
 if(which==='copy-invite'){
  const invite=String(ctx.data.inviteUrl||'');
  try{await navigator.clipboard.writeText(invite);notify('Invitation copiée.')}catch{prompt('Copier le lien d’invitation',invite)}return;
 }
 if(which==='import-integrations'){try{const r=await request('/api/native/integrations/import',{nativeGuildId:id()});notify(r.bots+' bot(s) et '+r.webhooks+' webhook(s) sauvegardés dans CMD Sphere.'+(r.unmapped?' '+r.unmapped+' salon(s) à synchroniser.':'')+(r.errors?.length?' Certaines sources restent inaccessibles.':''),!r.unmapped&&!r.errors?.length)}catch(err){notify('Récupération : '+err.message,false)}return}
 if(which==='all-webhooks'){close();if(typeof openWebhookManager==='function')openWebhookManager();return}
 if(which==='bots'){close();if(typeof openBotsManager==='function')openBotsManager();return}
}
async function menu(){
 document.querySelector("#csm-server-menu")?.remove();
 const selected=state(),native=!!selected?.nativeGuild;
 const guild=selected?.nativeGuild||selected?.guild||ctx?.data?.guild||{};
 const gid=String(guild.id||ctx?.data?.guild?.id||"");
 let verifiedMemberRole="";
 let verifiedGuild=null;
 // Always re-check native membership on the server. Do not trust a cached owner flag
 // to show destructive / owner-only actions in the mobile menu.
 if(native&&gid){
  try{
   const detail=await request('/api/native/guild/'+safe(gid));
   if(String(state()?.nativeGuild?.id||"")!==gid)return;
   verifiedMemberRole=String(detail?.member?.membership_role||"");
   verifiedGuild=detail?.guild||null;
  }catch(error){
   console.warn('[CMD Sphere] Menu : droits non vérifiés :',error?.message||error);
  }
 }
 const displayGuild=verifiedGuild||guild;
 const code=encodeURIComponent(gid),name=String(displayGuild.name||"Serveur CMD Sphere");
 const icon=String(displayGuild.icon||""),banner=String(displayGuild.server_banner||"");
 const count=Math.max(0,Number(displayGuild.member_count??displayGuild.memberCount??ctx?.data?.guild?.member_count??0)||0);
 const role=native?verifiedMemberRole:String(guild.membership_role||((ctx?.data?.guild?.id===gid)?ctx?.data?.member?.membership_role:"")||"");
 const admin=native?["owner","admin"].includes(role):["owner","admin"].includes(role)||((ctx?.data?.guild?.id===gid)&&!!ctx?.admin);
 const root=document.createElement("div");root.id="csm-server-menu";
 const img=/^(https?:\/\/|data:image\/)/i.test(icon)?'<img class="csm-server-menu-icon" src="'+escapeHtml(icon)+'" alt="">':'<span class="csm-server-menu-icon" aria-hidden="true">🏠</span>';
 const photo=/^(https?:\/\/|data:image\/)/i.test(banner)?'<div class="csm-server-cover" style="background-image:linear-gradient(#1e1d25a0,#1e1d25ee),url('+escapeHtml(banner)+')"></div>':'';
 const shortcutIcons={
  boost:'<svg aria-hidden="true" viewBox="0 0 40 40" fill="none"><path d="M20 3 32 15v14L20 37 8 29V15L20 3Z" stroke="currentColor" stroke-width="4"/><path d="m20 11 6 6v10l-6 4-6-4V17l6-6Z" stroke="currentColor" stroke-width="2.7"/></svg>',
  invite:'<svg aria-hidden="true" viewBox="0 0 40 40" fill="none"><circle cx="16" cy="12" r="6" fill="currentColor"/><path d="M4 30c0-8 4-12 12-12s11 3 11 11" fill="currentColor"/><circle cx="29" cy="15" r="5" fill="currentColor"/><path d="M31 24v13M24.5 30.5h13" stroke="currentColor" stroke-width="3.7" stroke-linecap="round"/></svg>',
  notifications:'<svg aria-hidden="true" viewBox="0 0 40 40" fill="currentColor"><path d="M20 5c-7 0-11 5-11 12v7l-4 6h30l-4-6v-7c0-7-4-12-11-12Z"/><path d="M15 33c.4 3 2 4.5 5 4.5s4.6-1.5 5-4.5Z"/></svg>',
  settings:'<svg aria-hidden="true" viewBox="0 0 40 40" fill="currentColor"><path d="m16 2 8 0 1.3 5.4 4.1 2.4 5.3-1.4 4 7-4.1 4 0 4.7 4.1 4-4 7-5.3-1.4-4.1 2.4L24 41h-8l-1.3-5.4-4.1-2.4-5.3 1.4-4-7 4.1-4v-4.7l-4.1-4 4-7 5.3 1.4 4.1-2.4L16 2Z" transform="translate(1 0) scale(.95)"/><circle cx="20" cy="20" r="7" fill="#3b3942"/></svg>'
 };
 const shortcut=[["boost","Boost"],["invite","Inviter"],["notifications","Notifications"],["settings","Paramètres"]]
 .map(([key,label])=>'<button type="button" data-csm-quick="'+key+'" aria-label="'+label+'"><b>'+shortcutIcons[key]+'</b><small>'+label+'</small></button>').join("");
 const row=(key,ico,label,extra="")=>'<button type="button" data-csm-quick="'+key+'"><span class="csm-server-row-ico">'+ico+'</span><span class="csm-server-row-name">'+label+'</span>'+extra+'<span class="csm-server-chevron">›</span></button>';
 root.innerHTML='<div class="csm-server-menu-shade"></div><section class="csm-server-menu-body" role="dialog" aria-modal="true" aria-label="Menu du serveur">'+
  '<div class="csm-server-menu-handle"></div>'+photo+
  '<div class="csm-server-menu-server">'+img+'<h3>'+escapeHtml(name)+'</h3>'+
  '<p><span class="csm-server-kind">'+(displayGuild.is_public?'✦ Serveur de communauté':'🔒 Serveur privé')+'</span> · '+count+' membres</p></div>'+
  '<div class="csm-server-menu-quick">'+shortcut+'</div>'+
  '<div class="csm-server-menu-list">'+row("markread","✓","Marquer comme lu")+row("search","⌕","Chercher des salons")+row("events","◷","Événements du serveur")+'</div>'+
  (admin?'<div class="csm-server-menu-list">'+row("create-channel","＋","Créer un salon")+row("create-category","▤","Créer une catégorie")+row("create-event","▢","Créer un événement")+'</div>':'')+
  (gid?'<div class="csm-server-menu-list"><a href="/profile?server='+code+'"><span class="csm-server-row-ico">♙</span><span class="csm-server-row-name">Modifier le profil par serveur</span><span class="csm-server-chevron">›</span></a>'+row("hosting","🎮","État du serveur CMD Hosting")+row("showchannels","☷","Montrer tous les salons")+'</div>':'')+
  (gid&&native?'<div class="csm-server-menu-list">'+(role==='owner'?row('ownership','👑','Gérer la propriété')+row('delete-guild','🗑️','Supprimer mon serveur'):role?row('leave-guild','↪','Quitter ce serveur'):'<p class="csm-server-menu-permission-note" role="status">Droits du serveur indisponibles. Actualise et réessaie.</p>')+'</div>':'')+
  '<button type="button" class="csm-server-menu-cancel" data-csm-quick="close">Fermer</button>'+
  '<p id="csmMenuStatus" role="status" aria-live="polite"></p></section>';
 document.body.append(root);document.body.classList.add("csm-server-menu-open");
 const shut=()=>{root.remove();document.body.classList.remove("csm-server-menu-open")};
 root.querySelector(".csm-server-menu-shade").onclick=shut;
 const hostingBtn=root.querySelector('[data-csm-quick="hosting"]');
 if(hostingBtn){hostingBtn.hidden=true;
  fetch('/api/cmd-hosting/association?guildId='+code,{credentials:'same-origin',cache:'no-store'}).then(async resp=>{if(resp.ok){const data=await resp.json();if(data.canManage!==false&&hostingBtn.isConnected)hostingBtn.hidden=false}}).catch(()=>{});
 }
 const status=root.querySelector("#csmMenuStatus");
 root.querySelectorAll("[data-csm-quick]").forEach(button=>button.onclick=async()=>{
  const key=button.dataset.csmQuick;
  if(key==="close"){shut();return}
  if(key==="ownership"){shut();await open("overview");return}
  if(key==="settings"){shut();await open("home");return}
  if(key==="delete-guild"){shut();try{await getContext();await submitGuildLifecycle("delete")}catch(e){notify(e.message,false)}return}
  if(key==="leave-guild"){shut();try{await getContext();await submitGuildLifecycle("leave")}catch(e){notify(e.message,false)}return}
  if(key==="hosting"){shut();if(typeof window.cmdOpenHostingPanel==="function")window.cmdOpenHostingPanel(gid);else notify("Gestion CMD Hosting indisponible, actualise la page",false);return;}
  if(key==="boost"){shut();location.assign(gid?"/server-boosts/"+code:"/stars");return}
  if(key==="invite"){
   shut();if(gid&&typeof window.cmdOpenServerInvites==="function")await window.cmdOpenServerInvites(gid);
   else await open("invites");return;
  }
  if(key==="notifications"){
   if(!gid){status.textContent="Choisis un serveur CMD Sphere.";return}
   root.querySelector(".csm-server-menu-body").scrollTop=0;
   const pane=document.createElement("div");pane.className="csm-server-menu-action-pane";
   pane.innerHTML='<h3>Notifications du serveur</h3><p>Personnalise les notifications de ce serveur uniquement.</p>'+
    '<label><input type="radio" name="csmNotifyMode" value="all"> Tous les messages</label>'+
    '<label><input type="radio" name="csmNotifyMode" value="mentions"> Mentions uniquement</label>'+
    '<label><input type="radio" name="csmNotifyMode" value="none"> Aucune notification</label>'+
    '<button type="button" class="csm-server-pane-save">Enregistrer</button><button type="button" class="csm-server-pane-back">Retour</button>';
   root.querySelector(".csm-server-menu-body").append(pane);
   pane.querySelector(".csm-server-pane-back").onclick=()=>pane.remove();
   try{
    const r=await fetch("/api/native/notifications?guildId="+code,{credentials:"same-origin"});
    const d=await r.json();if(!r.ok)throw Error(d.error||"Notification indisponible");
    const value=d.mode||"mentions",radio=pane.querySelector('input[value="'+value+'"]');if(radio)radio.checked=true;
   }catch(e){status.textContent=e.message}
   pane.querySelector(".csm-server-pane-save").onclick=async()=>{
    const mode=pane.querySelector('input[name="csmNotifyMode"]:checked')?.value||"mentions";
    try{
     const r=await fetch("/api/native/notifications",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({guildId:gid,mode})});
     const d=await r.json();if(!r.ok)throw Error(d.error||"Enregistrement impossible");
     status.textContent="Préférences du serveur enregistrées.";pane.remove();
     if(mode!=="none"&&"Notification" in window&&Notification.permission==="default")await Notification.requestPermission();
    }catch(e){status.textContent=e.message}
   };
   return;
  }
  if(key==="search"){shut();let input=document.querySelector("#cmdChannelSearch");if(input){input.focus();input.scrollIntoView({block:"nearest"})}else await open("channels");return}
  if(key==="showchannels"){shut();const panel=document.querySelector("#cmdServerChannels");if(panel){panel.querySelectorAll(".cmd-server-section.collapsed").forEach(s=>s.classList.remove("collapsed"));panel.querySelectorAll('[aria-expanded="false"]').forEach(b=>b.setAttribute("aria-expanded","true"));panel.scrollIntoView({block:"start",behavior:"smooth"})}else await open("channels");return}
  if(key==="markread"){
   if(!gid){status.textContent="Ouvre d'abord un serveur CMD Sphere.";return}
   button.disabled=true;
   try{
    const resp=await fetch("/api/native/mark-all-read",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({guildId:gid})});
    const data=await resp.json();if(!resp.ok)throw Error(data.error||"Impossible de marquer les salons comme lus");
    document.querySelectorAll(".cmd-channel-unread,.cmd-native-unread").forEach(x=>x.remove());
    status.textContent="Tous les salons du serveur sont marqués comme lus.";
   }catch(e){status.textContent=e.message}finally{button.disabled=false}
   return;
  }
  if(key==="events"||key==="create-event"){
   if(!gid){status.textContent="Choisis un serveur CMD Sphere.";return}
   const pane=document.createElement("div");pane.className="csm-server-menu-action-pane";
   pane.innerHTML='<h3>'+(key==="create-event"?"Créer un événement":"Événements du serveur")+'</h3>'+
    '<form id="csmEventForm"'+(key==="create-event"?"":' hidden')+'>'+
    '<label>Titre<input name="title" maxlength="100" required placeholder="Nom de l’événement"></label>'+
    '<label>Date et heure<input name="startsAt" type="datetime-local" required></label>'+
    '<label>Description<input name="description" maxlength="800" placeholder="Informations complémentaires"></label>'+
    '<button type="submit">Créer l’événement</button></form><div class="csm-server-event-list">Chargement…</div>'+
    '<button type="button" class="csm-server-pane-back">Retour</button>';
   root.querySelector(".csm-server-menu-body").append(pane);
   pane.querySelector(".csm-server-pane-back").onclick=()=>pane.remove();
   const refresh=async()=>{
    const r=await fetch("/api/native/events?guildId="+code,{credentials:"same-origin"});
    const d=await r.json();if(!r.ok)throw Error(d.error||"Événements indisponibles");
    const holder=pane.querySelector(".csm-server-event-list");holder.replaceChildren();
    if(!(d.events||[]).length){holder.textContent="Aucun événement programmé.";return}
    for(const event of d.events){
     const row=document.createElement("p");const date=new Date(event.starts_at);
     row.textContent=(event.title||"Événement")+" · "+(Number.isNaN(date.getTime())?"Date inconnue":date.toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"}));
     holder.append(row);
    }
   };
   try{await refresh()}catch(e){status.textContent=e.message}
   pane.querySelector("#csmEventForm").onsubmit=async(e)=>{
    e.preventDefault();
    const data=new FormData(e.currentTarget),date=new Date(String(data.get("startsAt")||""));
    if(!Number.isFinite(date.getTime())){status.textContent="Choisis une date correcte.";return}
    const b=e.currentTarget.querySelector('[type="submit"]');b.disabled=true;
    try{
     const resp=await fetch("/api/native/events",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({guildId:gid,title:String(data.get("title")||""),description:String(data.get("description")||""),startsAt:date.toISOString()})});
     const out=await resp.json();if(!resp.ok)throw Error(out.error||"Création impossible");
     status.textContent="Événement enregistré pour ce serveur.";e.currentTarget.reset();await refresh();
    }catch(error){status.textContent=error.message}finally{b.disabled=false}
   };
   return;
  }
  if(key==="create-channel"||key==="create-category"){
   shut();await open("channels");
   const form=document.querySelector("#csm-create-channel");
   if(!form){notify('Création indisponible : vérifie tes permissions pour gérer les salons.',false);return}
   revealChannelCreate(key==="create-category"?"category":"text");
   return;
  }
  shut();await open(key);
 });
 root.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();shut()}};
 root.querySelector('[data-csm-quick="invite"]')?.focus({preventScroll:true});
}


/* Mobile server onboarding, using existing CMD Sphere APIs. Does not create Discord servers. */
let createTemplate='custom',createAudience='friends',createName='',createImage='';
const onboardingTemplates=[
 ['✨','Créer le mien','custom'],['🎮','Gaming','gaming'],['📖','Club scolaire','school'],
 ['📝',"Groupe d’étude",'study'],['💗','Amis','friends'],['🎨','Artistes et créateurs','art'],['🌍','Communauté locale','community']
];
const onboardingStyle=[
 '#addModal.cmd-onboarding{z-index:100050!important;inset:0!important;padding:0!important;background:#17171b!important;align-items:stretch!important;justify-content:center!important}',
 '#addModal.cmd-onboarding>.add-card{box-sizing:border-box;width:min(720px,100%)!important;height:100dvh!important;max-height:100dvh!important;border:0!important;border-radius:0!important;background:#17171b!important;padding:calc(12px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom))!important;overflow-y:auto!important}',
 '#addModal.cmd-onboarding>.add-card>div:first-child{display:none!important}',
 '#addModal.cmd-onboarding #addBody{min-height:calc(100dvh - 120px);display:flex;flex-direction:column;align-items:stretch}',
 '#addModal.cmd-onboarding .cmd-onboard-nav{display:flex;justify-content:space-between;align-items:center;padding:8px 0 25px}',
 '#addModal.cmd-onboarding .cmd-onboard-back{font-size:27px;min-width:44px;min-height:44px;background:transparent;border:0;color:white}',
 '#addModal.cmd-onboarding .cmd-onboard-title{text-align:center;font-size:clamp(25px,6vw,35px);line-height:1.22;margin:12px 0 16px;color:white;overflow-wrap:anywhere}',
 '#addModal.cmd-onboarding .cmd-onboard-desc{text-align:center;font-size:16px;line-height:1.5;color:#d0ced6;margin:0 0 26px}',
 '#addModal.cmd-onboarding .cmd-onboard-list{background:#26262b;border-radius:17px;overflow:hidden;margin:12px 0 25px}',
 '#addModal.cmd-onboarding .cmd-onboard-option{display:flex;gap:15px;align-items:center;text-align:left;width:100%;min-height:70px;padding:15px 18px;background:transparent;border:0;border-bottom:1px solid #ffffff16;color:white;font:600 17px/1.35 system-ui}',
 '#addModal.cmd-onboarding .cmd-onboard-option:last-child{border:0}',
 '#addModal.cmd-onboarding .cmd-onboard-option:active{background:#44404e}',
 '#addModal.cmd-onboarding .cmd-onboard-icon{font-size:26px;width:32px;flex:none;text-align:center}',
 '#addModal.cmd-onboarding .cmd-onboard-foot{margin-top:auto;padding-top:18px}',
 '#addModal.cmd-onboarding .cmd-onboard-primary{min-height:55px;width:100%;border-radius:12px;border:0;background:#5865f2;color:white;font:800 17px system-ui}',
 '#addModal.cmd-onboarding .cmd-onboard-field{display:grid;gap:8px;margin:24px 0;font:750 15px system-ui;color:#b7b5c1}',
 '#addModal.cmd-onboarding .cmd-onboard-field input{box-sizing:border-box;width:100%;font:500 17px system-ui;min-height:58px;background:#202026;border:2px solid #6973ff;border-radius:12px;color:white;padding:12px 15px}',
 '#addModal.cmd-onboarding .cmd-onboard-avatar{display:grid;place-items:center;align-content:center;gap:3px;width:124px;height:124px;margin:28px auto 24px;border:3px dashed #9996ab;border-radius:50%;overflow:hidden;background:#292933;cursor:pointer;font:750 12px system-ui;color:white}',
 '#addModal.cmd-onboarding .cmd-onboard-avatar img{width:100%;height:100%;object-fit:cover}',
 '#addModal.cmd-onboarding .cmd-onboard-public{display:flex;align-items:center;gap:12px;font:500 13px system-ui;color:#d6d3df}',
 '#addModal.cmd-onboarding .cmd-onboard-public input{width:20px;height:20px}',
 '#addModal.cmd-onboarding .cmd-onboard-primary:disabled{opacity:.55}',
 '@media(max-width:430px){#addModal.cmd-onboarding>.add-card{padding-left:15px!important;padding-right:15px!important}#addModal.cmd-onboarding .cmd-onboard-option{font-size:16px}}'
].join('\n');
function renderOnboarding(view){
 const modal=$('#addModal'),host=$('#addBody');if(!modal||!host)return;
 modal.classList.add('cmd-onboarding');
 if(!$('#cmd-onboarding-style')){const style=document.createElement('style');style.id='cmd-onboarding-style';style.textContent=onboardingStyle;document.head.append(style)}
 const heading=(back,step)=>'<div class="cmd-onboard-nav"><button type="button" id="cmdOnboardBack" class="cmd-onboard-back" aria-label="'+(back?'Retour':'Fermer')+'">'+(back?'←':'✕')+'</button><span>'+step+'</span></div>';
 if(view==='menu'||view==='create'){
  host.innerHTML=heading(false,'CMD SPHERE')+'<h2 class="cmd-onboard-title">Crée ton serveur</h2><p class="cmd-onboard-desc">Un espace indépendant pour retrouver tes amis et discuter.</p>'+
   '<div class="cmd-onboard-list">'+onboardingTemplates.map(item=>'<button type="button" class="cmd-onboard-option" data-onboard-template="'+item[2]+'"><span class="cmd-onboard-icon">'+item[0]+'</span>'+escapeHtml(item[1])+'<span style="margin-left:auto">›</span></button>').join('')+'</div>'+
   '<div class="cmd-onboard-foot"><p class="cmd-onboard-desc">Tu as déjà un lien d’invitation ?</p><button id="cmdOnboardJoin" type="button" class="cmd-onboard-primary">Rejoindre un serveur</button></div>';
  host.querySelectorAll('[data-onboard-template]').forEach(btn=>btn.onclick=()=>{createTemplate=btn.dataset.onboardTemplate;renderOnboarding('purpose')});
  host.querySelector('#cmdOnboardJoin').onclick=()=>{modal.classList.remove('cmd-onboarding');window.__cmdPreviousRenderAdd?.('join')};
  host.querySelector('#cmdOnboardBack').onclick=()=>window.closeAdd?.();
  return;
 }
 if(view==='purpose'){
  host.innerHTML=heading(true,'ÉTAPE 2 SUR 3')+'<h2 class="cmd-onboard-title">Dis-nous en plus sur ton serveur</h2><p class="cmd-onboard-desc">Cette information sert uniquement à personnaliser la création.</p>'+
   '<div class="cmd-onboard-list"><button type="button" class="cmd-onboard-option" data-onboard-audience="community"><span class="cmd-onboard-icon">🌍</span>Pour un club ou une communauté</button>'+
   '<button type="button" class="cmd-onboard-option" data-onboard-audience="friends"><span class="cmd-onboard-icon">💗</span>Pour mes amis et moi</button></div>'+
   '<div class="cmd-onboard-foot"><button type="button" id="cmdOnboardSkip" class="cmd-onboard-primary">Ignorer cette question</button></div>';
  host.querySelectorAll('[data-onboard-audience]').forEach(btn=>btn.onclick=()=>{createAudience=btn.dataset.onboardAudience;renderOnboarding('details')});
  host.querySelector('#cmdOnboardSkip').onclick=()=>renderOnboarding('details');
  host.querySelector('#cmdOnboardBack').onclick=()=>renderOnboarding('menu');
  return;
 }
 host.innerHTML=heading(true,'ÉTAPE 3 SUR 3')+'<h2 class="cmd-onboard-title">Crée ton serveur</h2><p class="cmd-onboard-desc">Choisis son nom et son image. Tu pourras les modifier après.</p>'+
  '<form id="cmdOnboardForm"><label for="cmdOnboardIcon" class="cmd-onboard-avatar" id="cmdOnboardAvatar">📷<small>AJOUTER UNE IMAGE</small></label>'+
  '<input type="file" accept="image/png,image/jpeg,image/webp" id="cmdOnboardIcon" hidden>'+
  '<label class="cmd-onboard-field">Nom du serveur<input name="name" id="cmdOnboardName" required maxlength="100" autocomplete="off" value="'+escapeHtml(createName||'Mon serveur CMD Sphere')+'"></label>'+
  '<label class="cmd-onboard-public"><input type="checkbox" name="isPublic" '+(createAudience==='community'?'checked':'')+'>Visible dans Découvrir (modifiable)</label>'+
  '<div class="cmd-onboard-foot"><p class="cmd-onboard-desc" style="font-size:13px">Chaque serveur aura ses propres invitations et salons.</p>'+
  '<button type="submit" id="cmdOnboardSubmit" class="cmd-onboard-primary">Créer mon serveur</button><p id="cmdOnboardStatus" role="status"></p></div></form>';
 if(createImage)host.querySelector('#cmdOnboardAvatar').innerHTML='<img src="'+createImage+'" alt="Icône du serveur">';
 host.querySelector('#cmdOnboardName').oninput=e=>{createName=e.target.value};
 host.querySelector('#cmdOnboardBack').onclick=()=>renderOnboarding('purpose');
 host.querySelector('#cmdOnboardIcon').onchange=e=>{
  const file=e.target.files?.[0],status=host.querySelector('#cmdOnboardStatus');if(!file)return;
  if(!/^image\/(?:png|jpeg|webp)$/.test(file.type)||file.size>1600000){status.textContent='Image PNG/JPEG/WebP de 1,6 Mo maximum.';return}
  const reader=new FileReader();
  reader.onload=()=>{createImage=String(reader.result||'');host.querySelector('#cmdOnboardAvatar').innerHTML='<img src="'+createImage+'" alt="Icône du serveur">';status.textContent=''};
  reader.onerror=()=>{status.textContent="Impossible de charger cette image"};reader.readAsDataURL(file);
 };
 host.querySelector('#cmdOnboardForm').onsubmit=async e=>{
  e.preventDefault();const form=e.currentTarget,values=new FormData(form),name=String(values.get('name')||'').trim(),publicFlag=values.get('isPublic')==='on';
  if(!name)return;
  const button=form.querySelector('#cmdOnboardSubmit'),status=form.querySelector('#cmdOnboardStatus');
  button.disabled=true;status.textContent='Création du serveur…';
  try{
   const created=await request('/api/native/guilds',{name,isPublic:publicFlag,template:createTemplate,purpose:createAudience});
   const guildId=String(created.guild?.id||'');if(!guildId)throw Error('Identifiant du serveur manquant');
   if(createImage){try{
    await request('/api/native/server-identity',{guildId,name,description:'',iconDataUrl:createImage,isPublic:publicFlag,defaultNotifications:'mentions',welcomeMessage:false})
   }catch(error){status.textContent='Serveur créé, mais image non enregistrée : '+error.message}}
   window.closeAdd?.();location.assign('/dashboard?openNative='+encodeURIComponent(guildId));
  }catch(error){status.textContent='Création impossible : '+error.message;button.disabled=false}
 };
}
function installOnboardingWizard(){
 if(typeof window.renderAdd!=='function'||window.renderAdd.__cmdOnboarding)return;
 const previous=window.renderAdd;window.__cmdPreviousRenderAdd=previous;
 const enhanced=function(view){if(['menu','create','purpose','details'].includes(view))return renderOnboarding(view);
  $('#addModal')?.classList.remove('cmd-onboarding');return previous(view)};
 enhanced.__cmdOnboarding=true;window.renderAdd=enhanced;
}

function install(){
  installOnboardingWizard();
 const button=$('#serverSettingsBtn');if(button)button.onclick=()=>open();
 const title=$('#gtitle');if(title&&!title.dataset.csmBound){title.dataset.csmBound='1';title.style.cursor='pointer';title.setAttribute('title','Ouvrir le menu du serveur');title.setAttribute('role','button');title.setAttribute('tabindex','0');title.addEventListener('click',menu);title.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();menu()}})}
 const closeButton=$('#serverSettingsClose');if(closeButton)closeButton.onclick=close;
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-csm-open-settings]')){e.preventDefault();open();return}
 if(e.target.closest('.cmd-server-heading')&&!e.target.closest('a,button,input'))menu();
 if(e.target.closest('#serverSettingsModal .csm-open-outside'))close();
});
document.addEventListener('contextmenu',e=>{
 const target=e.target.closest('.cmd-channel-row[data-native-channel],.cmd-category-toggle');
 if(!target)return;
 e.preventDefault();
 e.stopImmediatePropagation();
 void openChannelContext(target);
},true);
const observer=new MutationObserver(()=>install());
function boot(){install();observer.observe(document.body,{childList:true,subtree:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.cmdSphereServerSettings={open,close};
})();