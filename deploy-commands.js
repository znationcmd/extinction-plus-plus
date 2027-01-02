const config = require('./config');
const { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

const games = [
  { name: 'DayZ PC', value: 'dayz_pc' },
  { name: 'DayZ PlayStation', value: 'dayz_ps' },
  { name: 'DayZ Xbox', value: 'dayz_xbox' },
  { name: 'ARK Crossplay', value: 'ark' },
  { name: 'Palworld', value: 'palworld' },
  { name: 'Arma Reforger Crossplay', value: 'arma' },
  { name: 'Conan Exiles', value: 'conan' },
  { name: '7 Days to Die', value: '7dtd' },
  { name: 'Aniimo (communauté / carte)', value: 'aniimo' },
  { name: 'Rust', value: 'rust' }
];

const commands = [
  require('./shared/rp-multigame-discord.cjs').command(),
  ...require('./shared/radio').commands(),
  ...require('./shared/nasdara').commands(),
  ...require('./shared/community-commands').commands(),
  ...require('./shared/extra-tools').commands(),
  new SlashCommandBuilder().setName('shoplink').setDescription('Ouvrir le Shop public Extinction++ RSS'),
  new SlashCommandBuilder().setName('dashboard').setDescription('Obtenir le lien du Dashboard Extinction++ RSS'),
  new SlashCommandBuilder().setName('quetes').setDescription('Ouvrir les quêtes Extinction++ RSS'),
  new SlashCommandBuilder().setName('rp').setDescription('Ouvrir le système RP Extinction++ RSS'),
  new SlashCommandBuilder().setName('portefeuille').setDescription('Afficher tes documents fictifs validés DAYZ RP').setDMPermission(false)
    .addStringOption(o=>o.setName('document').setDescription('Filtrer les documents RP').addChoices(
      {name:'Tous les documents',value:'all'},{name:'Carte d’identité RP',value:'identity'},{name:'Permis de conduire RP',value:'drive'},
      {name:'Permis de port d’armes RP',value:'weapon'},{name:'Carte grise RP',value:'vehicle'}))
    .addIntegerOption(o=>o.setName('page').setDescription('Page du portefeuille').setMinValue(1)),
  new SlashCommandBuilder().setName('stats').setDescription('Ouvrir les statistiques Extinction++ RSS'),
  new SlashCommandBuilder().setName('economy').setDescription('Ouvrir économie et banque Extinction++ RSS'),
  new SlashCommandBuilder().setName('tickets').setDescription('Ouvrir les tickets Extinction++ RSS'),
  new SlashCommandBuilder().setName('leaderboard').setDescription('Ouvrir les classements Extinction++ RSS'),
  new SlashCommandBuilder()
    .setName('nitrado')
    .setDescription('Connexion réelle à Nitrado')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(sc => sc.setName('connect').setDescription('Connecter le compte Nitrado de ce Discord')
      .addStringOption(o => o.setName('token').setDescription('Token API Nitrado du propriétaire').setRequired(true)))
    .addSubcommand(sc => sc.setName('disconnect').setDescription('Supprimer le token Nitrado de ce Discord'))
    .addSubcommand(sc => sc.setName('status').setDescription('Voir si Nitrado est connecté pour ce Discord'))
    .addSubcommand(sc => sc.setName('test').setDescription('Tester le token Nitrado du Discord'))
    .addSubcommand(sc => sc.setName('services').setDescription('Lister les services Nitrado du Discord'))
    .addSubcommand(sc => sc.setName('link-server').setDescription('Lier un serveur Nitrado au Discord')
      .addStringOption(o => o.setName('service_id').setDescription('ID service Nitrado').setRequired(true))
      .addStringOption(o => o.setName('nom').setDescription('Nom visible du serveur').setRequired(true))
      .addStringOption(o => o.setName('jeu').setDescription('Jeu').setRequired(true).addChoices(...games))
      .addStringOption(o => o.setName('map').setDescription('Map').setRequired(false))
      .addStringOption(o => o.setName('whitelist_path').setDescription('Chemin whitelist.txt DayZ PC si utilisé').setRequired(false)))
    .addSubcommand(sc => sc.setName('info').setDescription('Infos gameserver')
      .addStringOption(o => o.setName('service_id').setDescription('ID service Nitrado').setRequired(true)))
    .addSubcommand(sc => sc.setName('fileserver').setDescription('Infos file server')
      .addStringOption(o => o.setName('service_id').setDescription('ID service Nitrado').setRequired(true)))
    .addSubcommand(sc => sc.setName('restart').setDescription('Redémarrer le service')
      .addStringOption(o => o.setName('service_id').setDescription('ID service Nitrado').setRequired(true)))
    .addSubcommand(sc => sc.setName('raw').setDescription('Appel brut API Nitrado')
      .addStringOption(o => o.setName('endpoint').setDescription('Ex: /services').setRequired(true))),
  new SlashCommandBuilder().setName('ownerconfig').setDescription('Configurer Nitrado et les serveurs propriétaire'),

  new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Configure automatiquement le Discord pour Extinction++ RSS')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Afficher le panneau principal'),

  new SlashCommandBuilder()
    .setName('serveur')
    .setDescription('Gestion des serveurs / maps')
    .addSubcommand(s => s.setName('ajouter').setDescription('Ajouter un serveur')
      .addStringOption(o => o.setName('jeu').setDescription('Jeu').setRequired(true).addChoices(...games))
      .addStringOption(o => o.setName('nom').setDescription('Nom du serveur').setRequired(true))
      .addStringOption(o => o.setName('map').setDescription('Map').setRequired(true))
      .addStringOption(o => o.setName('plateforme').setDescription('PC/Xbox/PlayStation').setRequired(false))
      .addStringOption(o => o.setName('nitrado_id').setDescription('ID Nitrado').setRequired(false))
      .addStringOption(o => o.setName('ip').setDescription('IP').setRequired(false))
      .addStringOption(o => o.setName('port').setDescription('Port jeu/web').setRequired(false))
      .addStringOption(o => o.setName('provider').setDescription('Hébergeur').setRequired(false)
        .addChoices({ name:'Nitrado', value:'nitrado' }, { name:'GPortal', value:'gportal' }, { name:'Autre', value:'other' }))
      .addStringOption(o => o.setName('rcon_host').setDescription('IP/host RCON').setRequired(false))
      .addIntegerOption(o => o.setName('rcon_port').setDescription('Port RCON').setMinValue(1).setMaxValue(65535).setRequired(false))
      .addStringOption(o => o.setName('rcon_protocol').setDescription('Protocole du port RCON').addChoices({name:'Source',value:'source'},{name:'BattlEye',value:'battleye'}).setRequired(false))
      .addStringOption(o => o.setName('rcon_password').setDescription('Mot de passe RCON').setRequired(false))
      .addStringOption(o => o.setName('image').setDescription('URL image').setRequired(false)))
    .addSubcommand(s => s.setName('liste').setDescription('Liste des serveurs')),

  new SlashCommandBuilder()
    .setName('rcon')
    .setDescription('Commandes RCON réelles Nitrado/GPortal')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(sc => sc.setName('test').setDescription('Tester RCON')
      .addStringOption(o => o.setName('serveur').setDescription('Nom ou ID serveur').setRequired(true)))
    .addSubcommand(sc => sc.setName('cmd').setDescription('Envoyer une commande RCON')
      .addStringOption(o => o.setName('serveur').setDescription('Nom ou ID serveur').setRequired(true))
      .addStringOption(o => o.setName('commande').setDescription('Commande RCON').setRequired(true))),

  new SlashCommandBuilder()
    .setName('whitelist-panel')
    .setDescription('Créer un bouton whitelist dans un salon')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(o => o.setName('serveur').setDescription('Nom serveur').setRequired(true))
    .addStringOption(o => o.setName('map').setDescription('Map').setRequired(true))
    .addChannelOption(o => o.setName('salon').setDescription('Salon où envoyer le panneau').setRequired(true))
    .addStringOption(o => o.setName('label').setDescription('Texte du bouton').setRequired(false)),

  new SlashCommandBuilder()
    .setName('shop')
    .setDescription('Shop type DayZ++ RSS')
    .addSubcommand(s => s.setName('create').setDescription('Créer un item shop')
      .addStringOption(o => o.setName('jeu').setDescription('Jeu').setRequired(true).addChoices(...games))
      .addStringOption(o => o.setName('serveur').setDescription('Nom du serveur').setRequired(true))
      .addStringOption(o => o.setName('map').setDescription('Map').setRequired(true))
      .addStringOption(o => o.setName('name').setDescription('Nom item').setRequired(true))
      .addStringOption(o => o.setName('category').setDescription('Catégorie').setRequired(true))
      .addIntegerOption(o => o.setName('price').setDescription('Prix').setMinValue(0).setRequired(true))
      .addStringOption(o => o.setName('type').setDescription('Type').setRequired(false)
        .addChoices(
          { name: 'Item', value: 'item' },
          { name: 'Argent', value: 'money' },
          { name: 'Véhicule', value: 'vehicle' },
          { name: 'Kit', value: 'kit' },
          { name: 'VIP', value: 'vip' },
          { name: 'Dino ARK', value: 'ark_dino' }
        ))
      .addStringOption(o => o.setName('blueprint').setDescription('Blueprint ARK ou classname DayZ').setRequired(false)))
    .addSubcommand(s => s.setName('list').setDescription('Voir le shop')
      .addStringOption(o => o.setName('jeu').setDescription('Jeu').setRequired(false).addChoices(...games))
      .addStringOption(o => o.setName('serveur').setDescription('Serveur').setRequired(false)))
    .addSubcommand(s => s.setName('test-sol').setDescription('Staff : test gratuit au sol, deux redémarrages sur serveur vide')
      .addStringOption(o=>o.setName('serveur').setDescription('Carte PlayStation').setRequired(true).addChoices({name:'Sakhal',value:'sakhal'},{name:'Nasdara',value:'nasdara'}))
      .addIntegerOption(o=>o.setName('x').setDescription('X du point de test sur terrain sec').setMinValue(1).setRequired(true))
      .addIntegerOption(o=>o.setName('z').setDescription('Z du point de test sur terrain sec').setMinValue(1).setRequired(true))
      .addBooleanOption(o=>o.setName('redemarrages').setDescription('Confirmer les deux redémarrages du serveur vide').setRequired(true)))
    .addSubcommand(s => s.setName('valider-sol').setDescription('Staff : confirmer le bandage réellement retrouvé en jeu')
      .addStringOption(o=>o.setName('serveur').setDescription('Carte PlayStation').setRequired(true).addChoices({name:'Sakhal',value:'sakhal'},{name:'Nasdara',value:'nasdara'}))
      .addStringOption(o=>o.setName('reference').setDescription('Référence du lot de test').setRequired(true))
      .addBooleanOption(o=>o.setName('bandage-retrouve').setDescription('Le bandage a été retrouvé en jeu après le test').setRequired(true)))
    .addSubcommand(s=>s.setName('test-pass').setDescription('Staff : tester tous les objets des pass en un seul lot sur serveur vide')
      .addStringOption(o=>o.setName('serveur').setDescription('Carte PlayStation').setRequired(true).addChoices({name:'Sakhal',value:'sakhal'},{name:'Nasdara',value:'nasdara'}))
      .addBooleanOption(o=>o.setName('redemarrages').setDescription('Confirmer les deux redémarrages sur serveur vide').setRequired(true))
      .addIntegerOption(o=>o.setName('x').setDescription('X du terrain sec (facultatif si position ADM vérifiée)').setMinValue(1))
      .addIntegerOption(o=>o.setName('z').setDescription('Z du terrain sec (facultatif si position ADM vérifiée)').setMinValue(1)))
    .addSubcommand(s=>s.setName('valider-pass').setDescription('Staff : confirmer TOUS les objets du lot retrouvés physiquement en jeu')
      .addStringOption(o=>o.setName('serveur').setDescription('Carte PlayStation').setRequired(true).addChoices({name:'Sakhal',value:'sakhal'},{name:'Nasdara',value:'nasdara'}))
      .addStringOption(o=>o.setName('reference').setDescription('Référence du lot de test').setRequired(true))
      .addBooleanOption(o=>o.setName('objets-retrouves').setDescription('Tous les objets du lot ont réellement été retrouvés').setRequired(true)))
    .addSubcommand(s=>s.setName('test-cadenas').setDescription('Staff : livrer 10 cadenas digitaux à sa dernière position vérifiée')
      .addStringOption(o=>o.setName('serveur').setDescription('Carte PlayStation').setRequired(true).addChoices({name:'Sakhal',value:'sakhal'},{name:'Nasdara',value:'nasdara'}))
      .addBooleanOption(o=>o.setName('redemarrages').setDescription('Confirmer les deux redémarrages sur serveur vide').setRequired(true)))
    .addSubcommand(s=>s.setName('valider-cadenas').setDescription('Staff : confirmer les 10 cadenas retrouvés physiquement en jeu')
      .addStringOption(o=>o.setName('serveur').setDescription('Carte PlayStation').setRequired(true).addChoices({name:'Sakhal',value:'sakhal'},{name:'Nasdara',value:'nasdara'}))
      .addStringOption(o=>o.setName('reference').setDescription('Référence du lot de test').setRequired(true))
      .addBooleanOption(o=>o.setName('cadenas-retrouves').setDescription('Les 10 cadenas ont réellement été retrouvés').setRequired(true)))
    .addSubcommand(s=>s.setName('test-vehicule').setDescription('Admin : préparer un essai véhicule gratuit au prochain redémarrage du bot')
      .addStringOption(o=>o.setName('id').setDescription('ID de la fiche du véhicule sur ce serveur').setRequired(true))
      .addIntegerOption(o=>o.setName('x').setDescription('Point X de test').setRequired(true).setMinValue(0))
      .addIntegerOption(o=>o.setName('z').setDescription('Point Z de test').setRequired(true).setMinValue(0)))
    .addSubcommand(s=>s.setName('valider-vehicule').setDescription('Admin : confirmer le test de persistance et de réapparition')
      .addStringOption(o=>o.setName('reference').setDescription('Référence du véhicule de test').setRequired(true))
      .addBooleanOption(o=>o.setName('persistance').setDescription('Véhicule déplacé, redémarré et retrouvé sans doublon').setRequired(true))
      .addBooleanOption(o=>o.setName('respawn').setDescription('Véhicule détruit puis réapparu au point initial').setRequired(true)))
    .addSubcommand(s => s.setName('recompense').setDescription('Associer un article DayZ à un cadeau ou un palier')
      .addStringOption(o => o.setName('id').setDescription('ID de l’article du shop').setRequired(true))
      .addStringOption(o => o.setName('source').setDescription('Origine').setRequired(true).addChoices({name:'Avent',value:'avent'},{name:'Pass de combat',value:'pass'}))
      .addIntegerOption(o => o.setName('palier').setDescription('Jour de décembre ou numéro du palier').setMinValue(1).setRequired(true)))
    .addSubcommand(s => s.setName('retirer').setDescription('Retirer une récompense DayZ à son point de dépôt')
      .addStringOption(o => o.setName('id').setDescription('ID de l’article associé à la récompense').setRequired(true))
      .addIntegerOption(o => o.setName('x').setDescription('Coordonnée X (facultative : dernière position)').setRequired(false))
      .addIntegerOption(o => o.setName('z').setDescription('Coordonnée Z (facultative)').setRequired(false))
      .addNumberOption(o => o.setName('y').setDescription('Altitude Y exacte (facultative)').setRequired(false)))
    .addSubcommand(s => s.setName('buy').setDescription('Acheter un item')
      .addStringOption(o => o.setName('id').setDescription('ID item').setRequired(true))
      .addIntegerOption(o => o.setName('quantite').setDescription('Nombre de lots DayZ (1 à 100)').setMinValue(1).setMaxValue(100).setRequired(false))
      .addStringOption(o => o.setName('playerid').setDescription('SteamID/EOS ID ARK ou pseudo').setRequired(false))
      .addIntegerOption(o => o.setName('x').setDescription('Coordonnée X livraison').setRequired(false))
      .addIntegerOption(o => o.setName('z').setDescription('Coordonnée Z livraison').setRequired(false))
      .addNumberOption(o => o.setName('y').setDescription('Altitude Y exacte pour DayZ au redémarrage').setRequired(false))),

  new SlashCommandBuilder().setName('shop-admin').setDescription('Shop staff DayZ à 0 € — rôles autorisés par Discord')
    .addSubcommand(s=>s.setName('catalogue').setDescription('Ouvrir le catalogue staff privé'))
    .addSubcommand(s=>s.setName('autoriser-equipe').setDescription('Autoriser ensemble Fondateur, Admin et Superviseur'))
    .addSubcommand(s=>s.setName('autoriser').setDescription('Propriétaire / admin Discord : autoriser un rôle du staff')
      .addRoleOption(o=>o.setName('role').setDescription('Rôle autorisé à commander gratuitement').setRequired(true)))
    .addSubcommand(s=>s.setName('retirer-role').setDescription('Propriétaire / admin Discord : retirer l’accès à un rôle')
      .addRoleOption(o=>o.setName('role').setDescription('Rôle à retirer').setRequired(true)))
    .addSubcommand(s=>s.setName('roles').setDescription('Propriétaire / admin Discord : voir les rôles autorisés'))
    .addSubcommand(s=>s.setName('acheter').setDescription('Commander un article staff à 0 €')
      .addStringOption(o=>o.setName('id').setDescription('ID de l’article du catalogue').setRequired(true))
      .addIntegerOption(o=>o.setName('quantite').setDescription('Nombre de lots').setMinValue(1).setMaxValue(100))
      .addIntegerOption(o=>o.setName('x').setDescription('Coordonnée X livraison'))
      .addIntegerOption(o=>o.setName('z').setDescription('Coordonnée Z livraison'))
      .addNumberOption(o=>o.setName('y').setDescription('Altitude Y si requise par la carte'))),

  new SlashCommandBuilder().setName('vehicule').setDescription('Suivre les commandes de véhicules DayZ')
    .addSubcommand(s=>s.setName('commandes').setDescription('Mes commandes (admin : sélectionner un joueur)')
      .addUserOption(o=>o.setName('joueur').setDescription('Joueur à consulter (admin uniquement)'))
      .addBooleanOption(o=>o.setName('toutes').setDescription('Toutes les commandes du Discord (admin uniquement)'))
      .addIntegerOption(o=>o.setName('page').setDescription('Page').setMinValue(1))),
  new SlashCommandBuilder().setName('annuler').setDescription('Annuler une commande')
    .addSubcommand(s=>s.setName('commande-vehicule').setDescription('Annuler un véhicule permanent et son respawn')
      .addStringOption(o=>o.setName('reference').setDescription('Référence trouvée dans /vehicule commandes').setRequired(true).setAutocomplete(true))),
  new SlashCommandBuilder()
    .setName('event')
    .setDescription('Connexion, déconnexion et killfeed')
    .addSubcommand(s => s.setName('kill').setDescription('Ajouter kill')
      .addStringOption(o => o.setName('jeu').setDescription('Jeu').setRequired(true).addChoices(...games))
      .addStringOption(o => o.setName('serveur').setDescription('Serveur').setRequired(true))
      .addStringOption(o => o.setName('killer').setDescription('Tueur').setRequired(true))
      .addStringOption(o => o.setName('victim').setDescription('Victime').setRequired(true))
      .addStringOption(o => o.setName('weapon').setDescription('Arme').setRequired(false))
      .addIntegerOption(o => o.setName('distance').setDescription('Distance').setRequired(false)))
    .addSubcommand(s => s.setName('login').setDescription('Ajouter connexion')
      .addStringOption(o => o.setName('jeu').setDescription('Jeu').setRequired(true).addChoices(...games))
      .addStringOption(o => o.setName('serveur').setDescription('Serveur').setRequired(true))
      .addStringOption(o => o.setName('player').setDescription('Joueur').setRequired(true)))
    .addSubcommand(s => s.setName('logout').setDescription('Ajouter déconnexion')
      .addStringOption(o => o.setName('jeu').setDescription('Jeu').setRequired(true).addChoices(...games))
      .addStringOption(o => o.setName('serveur').setDescription('Serveur').setRequired(true))
      .addStringOption(o => o.setName('player').setDescription('Joueur').setRequired(true))),

  new SlashCommandBuilder()
    .setName('alarme')
    .setDefaultMemberPermissions(8)
    .setDescription('Alarmes de base')
    .addSubcommand(s => s.setName('creer').setDescription('Créer une alarme')
      .addStringOption(o => o.setName('serveur').setDescription('Serveur').setRequired(true))
      .addStringOption(o => o.setName('nom').setDescription('Nom base').setRequired(true))
      .addNumberOption(o => o.setName('x').setDescription('X').setRequired(true))
      .addNumberOption(o => o.setName('z').setDescription('Z').setRequired(true))
      .addIntegerOption(o => o.setName('rayon').setDescription('Rayon en mètres').setMinValue(10).setMaxValue(1000).setRequired(true))
      .addUserOption(o=>o.setName('membre').setDescription('Destinataire des alertes privées').setRequired(true))
      .addStringOption(o=>o.setName('autorises').setDescription('Pseudos autorisés séparés par des virgules'))),

  new SlashCommandBuilder()
    .setName('bank')
    .setDescription('Banque RSS : solde, paiement, ajout admin')
    .addSubcommand(s => s.setName('solde').setDescription('Voir ton solde banque'))
    .addSubcommand(s => s.setName('pay').setDescription('Payer un joueur')
      .addUserOption(o => o.setName('joueur').setDescription('Joueur à payer').setRequired(true))
      .addIntegerOption(o => o.setName('montant').setDescription('Montant').setMinValue(1).setRequired(true))
      .addStringOption(o => o.setName('raison').setDescription('Raison').setRequired(false)))
    .addSubcommand(s => s.setName('add').setDescription('Ajouter argent banque admin')
      .addUserOption(o => o.setName('joueur').setDescription('Joueur').setRequired(true))
      .addIntegerOption(o => o.setName('montant').setDescription('Montant').setMinValue(1).setRequired(true))
      .addStringOption(o => o.setName('raison').setDescription('Raison').setRequired(false))),

  new SlashCommandBuilder()
    .setName('ia')
    .setDescription('Assistant IA Extinction++ RSS')
    .addSubcommand(s => s.setName('question').setDescription('Poser une question à l’assistant')
      .addStringOption(o => o.setName('message').setDescription('Question').setRequired(true)))
    .addSubcommand(s => s.setName('aide').setDescription('Voir l’aide de l’assistant')),


  new SlashCommandBuilder()
    .setName('interpol')
    .setDescription('Interpol communautaire')
    .addSubcommand(s => s.setName('signaler').setDescription('Signaler un joueur')
      .addStringOption(o => o.setName('joueur').setDescription('Pseudo/ID').setRequired(true))
      .addStringOption(o => o.setName('raison').setDescription('Raison').setRequired(true)))
];

commands.push(...require('./shared/arcade-commands').commands());
module.exports={commands};
if(require.main===module){
const rest = new REST({ version: '10' }).setToken(config.DISCORD_TOKEN);

(async () => {
  try {
    console.log('Déploiement des commandes Extinction++ RSS...');
    await rest.put(Routes.applicationCommands(config.CLIENT_ID), { body: commands.map(c => c.toJSON()) });
    console.log('✅ Commandes globales enregistrées.');
  } catch (error) {
    console.error('❌ Déploiement des commandes refusé. Vérifie les identifiants et les permissions Discord.');
    process.exitCode=1;
  }
})();

}
