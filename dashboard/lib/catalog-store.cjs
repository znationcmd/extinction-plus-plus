const validate=require('./catalog-import.cjs');
const appStore=require('./app-store.cjs');
let readyPromise;
async function ready(){
 if(!readyPromise)readyPromise=(async()=>{
  const pool=await appStore.ready();await pool.query("CREATE TABLE IF NOT EXISTS extinction_catalog_library_v1 (guild_id TEXT NOT NULL, game TEXT NOT NULL, data JSONB NOT NULL, published BOOLEAN NOT NULL DEFAULT FALSE, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY(guild_id,game))");return pool;
 })().catch(e=>{readyPromise=null;throw e;});
 return readyPromise;
}
async function published(guildId,game){
 const p=await ready();const {rows}=await p.query('SELECT data FROM extinction_catalog_library_v1 WHERE guild_id=$1 AND game=$2 AND published=TRUE',[guildId,game]);return rows[0]?.data||null;
}
async function list(guildId){
 const p=await ready();const {rows}=await p.query("SELECT game,data->>'version' AS version,jsonb_array_length(data->'items') AS items,jsonb_array_length(data->'recipes') AS recipes,published,updated_at FROM extinction_catalog_library_v1 WHERE guild_id=$1 ORDER BY game",[guildId]);return rows;
}
async function save(guildId,game,input,published){
 const data=validate.validate(input,game),pool=await ready();
 // One record per Discord and per game; re-import atomically replaces only that catalogue.
 await pool.query("INSERT INTO extinction_catalog_library_v1(guild_id,game,data,published) VALUES($1,$2,$3::jsonb,$4) ON CONFLICT(guild_id,game) DO UPDATE SET data=EXCLUDED.data,published=EXCLUDED.published,updated_at=NOW()",[guildId,game,JSON.stringify(data),published===true]);
 return {items:data.items.length,recipes:data.recipes.length};
}
async function publication(guildId,game,published){
 if(!validate.games.includes(game))throw Object.assign(Error('Jeu inconnu.'),{status:400});
 const p=await ready();const result=await p.query('UPDATE extinction_catalog_library_v1 SET published=$3,updated_at=NOW() WHERE guild_id=$1 AND game=$2',[guildId,game,published===true]);
 if(!result.rowCount)throw Object.assign(Error('Catalogue absent.'),{status:404});
}
module.exports={published,list,save,publication};
