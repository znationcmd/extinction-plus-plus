const { createHash } = require('node:crypto');
const battlepass = require('./battlepass.cjs');
const restart = require('./restart-shop.cjs');

const paris = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris', year: 'numeric', month: 'numeric', day: 'numeric'
});

function verifiedLink(db, guildId, serverId, userId) {
  const identity = (db.playerLinks || []).find(link =>
    link.guildId === guildId && link.serverId === serverId && link.userId === userId && link.verified && link.uid
  );
  if (!identity) throw new Error('Lie et fais vérifier ton compte PSN sur ce serveur avant de commander.');
  return identity;
}

function assign(config, itemId, source, tier) {
  if (!['avent', 'pass'].includes(source) || !Number.isInteger(tier)
      || tier < 1 || tier > (source === 'avent' ? 24 : 1000)) {
    throw new Error('Jour ou numéro de palier invalide.');
  }
  (config.dayzRewardItems ||= {})[itemId] = { source, tier };
}

function claim(db, { guildId, userId, cfg, item, server, position, now = new Date() }) {
  const identity = verifiedLink(db, guildId, server.id, userId);
  const reward = cfg.dayzRewardItems?.[item.id];
  if (!reward) throw new Error('Cet article ne correspond à aucune récompense.');
  let key;
  if (reward.source === 'avent') {
    const { year, month, day } = Object.fromEntries(paris.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
    if (month !== 12 || day < reward.tier) throw new Error('Cette case du calendrier est fermée.');
    key = ['advent', year, reward.tier];
  } else {
    const config = battlepass.config(db, guildId);
    const season = battlepass.active(config, now.getTime());
    if (!season && config.seasons?.length) throw new Error('Aucune saison active.');
    const { claimed } = battlepass.progress(db, guildId, userId, season);
    const level = (season?.levels || config.levels).find(row =>
      row.level === reward.tier && (!row.serverId || row.serverId === server.id)
        && (!row.game || row.game === server.game) && claimed?.includes(row.id)
    );
    if (!level) throw new Error('Débloque ce palier du pass avant de retirer la récompense.');
    key = ['pass', season?.id || 'legacy', level.id];
  }
  const id = 'reward-' + createHash('sha256').update(JSON.stringify([guildId, userId, ...key])).digest('hex').slice(0, 32);
  if ((db.deliveries || []).some(row => row.id === id)) throw new Error('Cette récompense a déjà été réservée.');
  const order = {
    id, guildId, userId, playerUid: identity.uid, itemId: item.id, itemName: item.name, game: server.game, price: 0,
    ...restart.prepare(db, { ...server, guildId }, item, position), ...(position.positionMode==='last_adm'?{positionMode:position.positionMode,positionAt:position.positionAt}:{}), createdAt: now.toISOString()
  };
  (db.deliveries ||= []).push(order);
  return order;
}

module.exports = { assign, claim, verifiedLink };
