const scope=require('./dayz-scope.cjs');
const builtins = require('./builtin-maps.json');
// Only explicitly published terrain and optionally published pins leave the tenant boundary.
function publicMaps(db,guildId=null) {
  const selection=guildId?scope.configured(db,guildId):null;
  const servers=guildId?scope.servers(db,guildId).filter(s=>scope.allowed(selection,s)):[];
  const selected = (db.maps || []).filter(m => m.public === true&&(!guildId||m.guildId===guildId)&&(!selection||!scope.isDayz(m)||servers.some(s=>s.id===m.serverId)) );
  const pick = (value, keys) => Object.fromEntries(keys.map(key => [key, value[key]]));
  return {
    maps: scope.terrainRows(selection,builtins).concat(selected.map(m => pick(m, ['id','name','game','imageUrl','tileTemplate','tileMinZoom','tileMaxZoom','tileBaseGrid','tileBottomOrigin','tileReverseZoom','sourceUrl','attribution','xMin','xMax','yMin','yMax','flipY']))),
    pins: (db.mapPins || []).filter(p => selected.some(m => m.id === p.mapId && m.guildId === p.guildId && m.publicPins === true))
      .map(p => pick(p, ['id','mapId','name','category','description','x','y'])),
    servers: []
  };
}
module.exports = {publicMaps};
