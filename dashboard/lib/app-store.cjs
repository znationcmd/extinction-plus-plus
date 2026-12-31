const fs = require('node:fs');
const factionFlags=require('./faction-flags.cjs');
const path = require('node:path');
const pgModule = require('pg');
const Pool = [pgModule.Pool, pgModule.Pool?.default, pgModule.default?.Pool, pgModule.default].find(v => typeof v === 'function');
if (!Pool) throw new Error('Pilote PostgreSQL incompatible : Pool indisponible.');
const snapshots = new WeakMap();
let pool, initialized;
let writeTail=Promise.resolve();
function serialized(fn){const job=writeTail.then(fn,fn);writeTail=job.catch(()=>{});return job;}
async function retryLock(fn){for(let attempt=0;;attempt++){try{return await fn();}catch(e){if(!['55P03','40P01','40001'].includes(e.code)||attempt>=3)throw e;console.warn('APP STORE SQL RETRY code='+e.code+' attempt='+(attempt+1));await new Promise(resolve=>setTimeout(resolve,150*(attempt+1)+Math.floor(Math.random()*150)));}}}

const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const object = v => v && typeof v === 'object' && !Array.isArray(v);
const identity = v => v?.id ? String(v.id) : v?.guildId && v?.userId ? `${v.guildId}:${v.userId}` : null;
function merge(base, changed, live) {
  if(equal(base,changed)) return live;
  if(object(base) && object(changed) && object(live)) {
    const result={...live};
    for(const key of new Set([...Object.keys(base),...Object.keys(changed)])) {
      if(['__proto__','constructor','prototype'].includes(key)) throw new Error('Clé interdite.');
      if(!(key in changed)) { if(equal(base[key],live[key])) delete result[key]; else throw new Error('Données modifiées simultanément. Recharge puis recommence.'); }
      else result[key]=merge(base[key],changed[key],live[key]);
    }
    return result;
  }
  if(Array.isArray(base) && Array.isArray(changed) && Array.isArray(live) && [...base,...changed,...live].every(identity)) {
    const toMap=a=>Object.fromEntries(a.map(v=>[identity(v),v]));
    return Object.values(merge(toMap(base),toMap(changed),toMap(live)));
  }
  if(!equal(base,live)) throw Object.assign(new Error('Données modifiées simultanément. Recharge puis recommence.'),{status:409});
  return changed;
}
async function ready() {
  if(!pool) { pool=new Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:15000,query_timeout:25000,statement_timeout:20000,lock_timeout:5000,idle_in_transaction_session_timeout:20000,application_name:process.env.APP_STORE_SEED==='bot'?'extinction-bot':'extinction-dashboard'}); pool.on('error',()=>console.error('Stockage PostgreSQL indisponible.')); }
  if(!initialized) initialized=(async()=>{const c=await pool.connect();try{await c.query('BEGIN');await c.query('SELECT pg_advisory_xact_lock(221100,1703)');await c.query("CREATE TABLE IF NOT EXISTS extinction_app_state (id TEXT PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");await c.query('COMMIT');}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}})().catch(e=>{initialized=null;throw e;});
  await initialized; return pool;
}
async function read(file, defaults={}) {
  if(process.env.NODE_ENV==='production'&&!process.env.DATABASE_URL)throw Object.assign(new Error('DATABASE_URL requis en production pour préserver les données partagées.'),{status:503});
  let data;
  if(process.env.DATABASE_URL) {
    const p=await ready();
    const rows=(await p.query("SELECT data FROM extinction_app_state WHERE id='main'")).rows;
    if(!rows.length) {
      // Only the bot's live file may seed production, never the Dashboard's bundled sample.
      if(process.env.APP_STORE_SEED === 'bot') {
        const seed=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):defaults;
        await p.query("INSERT INTO extinction_app_state(id,data) VALUES('main',$1) ON CONFLICT DO NOTHING",[JSON.stringify(seed)]);
        data=(await p.query("SELECT data FROM extinction_app_state WHERE id='main'")).rows[0].data;
      } else throw Object.assign(new Error('Le bot doit initialiser le stockage partagé.'),{status:503});
    } else data=rows[0].data;
  } else data=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):defaults;
  const value={...defaults,...data};snapshots.set(value,structuredClone(value));return value;
}
async function writeOnce(file,value) {
  const base=snapshots.get(value);
  if(!base) throw new Error('Lecture du stockage requise avant écriture.');
  if(equal(base,value))return;
  if(process.env.DATABASE_URL) {
    const c=await (await ready()).connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL lock_timeout = '5s'");
      await c.query("SET LOCAL statement_timeout = '15s'");
      const live=(await c.query("SELECT data FROM extinction_app_state WHERE id='main' FOR UPDATE")).rows[0]?.data;
      if(!live) throw new Error('Stockage non initialisé.');
      const next=merge(base,value,{...base,...live});
      factionFlags.assertUnique(next.factions);
      if(!equal(live,next))await c.query("UPDATE extinction_app_state SET data=$1, updated_at=NOW() WHERE id='main'",[JSON.stringify(next)]);
      await c.query('COMMIT'); snapshots.set(value,structuredClone(value));
    } catch(e) {await c.query('ROLLBACK').catch(()=>{});throw e;} finally {c.release();}
  } else {
    const live=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):base;
    const next=merge(base,value,{...base,...live});
      factionFlags.assertUnique(next.factions);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    const temp=`${file}.${process.pid}.tmp`;fs.writeFileSync(temp,JSON.stringify(next,null,2));fs.renameSync(temp,file);
    snapshots.set(value,structuredClone(value));
  }
}
// Atomic checkout: evaluate against the latest state under the same row lock as write().
async function transactOnce(file,mutate){
  if(process.env.NODE_ENV==='production'&&!process.env.DATABASE_URL)throw Object.assign(new Error('Stockage partagé indisponible.'),{status:503});
  if(!process.env.DATABASE_URL){const state=await read(file);const result=mutate(state);if(result&&typeof result.then==='function')throw Error('Transaction synchrone requise.');await writeOnce(file,state);return result;}
  const c=await (await ready()).connect();
  try{
    await c.query('BEGIN');
    await c.query("SET LOCAL lock_timeout = '5s'");
    await c.query("SET LOCAL statement_timeout = '15s'");
    console.info('SHOP CHECKOUT database lock requested');
    const state=(await c.query("SELECT data FROM extinction_app_state WHERE id='main' FOR UPDATE")).rows[0]?.data;
    if(!state)throw Object.assign(new Error('Stockage non initialisé.'),{status:503});
    console.info('SHOP CHECKOUT database lock acquired');
    const result=mutate(state);
    if(result&&typeof result.then==='function')throw Error('Transaction synchrone requise.');
    factionFlags.assertUnique(state.factions);
    await c.query("UPDATE extinction_app_state SET data=$1, updated_at=NOW() WHERE id='main'",[JSON.stringify(state)]);
    await c.query('COMMIT');console.info('SHOP CHECKOUT database committed');return result;
  }catch(e){await c.query('ROLLBACK').catch(()=>{});if(['55P03','57014'].includes(e.code))throw Object.assign(Error('Stockage temporairement occupé. Réessaie avec le même panier.'),{status:503,code:e.code});throw e;}finally{c.release();}
}
function write(file,value){return serialized(()=>retryLock(()=>writeOnce(file,value)));}
function transact(file,mutate){return serialized(()=>retryLock(()=>transactOnce(file,mutate)));}
module.exports={read,write,merge,identity,ready,transact};
