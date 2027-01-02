const config = require('../config');

function getToken(options = {}) {
  const token = options.token || process.env.NITRADO_TOKEN || config.NITRADO_TOKEN;
  if (!token) throw new Error('Token Nitrado manquant. Utilise /nitrado connect token:<ton_token> ou ajoute NITRADO_TOKEN dans Railway pour test global.');
  return token;
}

const {createHash}=require('node:crypto');
const cooldowns=new Map(), pending=new Map(), metadataCache=new Map(), queue=[];
let globalCooldown=0, running=false, nextRequestAt=0;
// One paced stream per process; interactive whitelist actions take priority over background reads.
const spacing=Math.max(1000,Math.min(5000,Number(process.env.NITRADO_MIN_INTERVAL_MS)||1500));
const cooldownUntil=()=>globalCooldown;
function limited(until){return Object.assign(new Error('Nitrado API 429: pause temporaire après limitation'),{status:429,retryAt:until});}
function available(key){const until=Math.max(globalCooldown,cooldowns.get(key)||0);if(Date.now()<until)throw limited(until);}
async function drain(){
 if(running)return;running=true;
 try{while(queue.length){
   const wait=nextRequestAt-Date.now();if(wait>0)await new Promise(r=>setTimeout(r,wait));
   const priority=queue.findIndex(j=>j.options.priority===true);
   const item=queue.splice(priority<0?0:priority,1)[0];
   try{available(item.key);item.options.signal?.throwIfAborted();nextRequestAt=Date.now()+spacing;
    item.resolve(await performRequest(item.endpoint,item.options,item.key));
   }catch(e){item.reject(e);}
 }}finally{running=false;if(queue.length)void drain();}
}
function enqueue(endpoint,options,key){return new Promise((resolve,reject)=>{
 if(queue.length>=64){reject(Object.assign(new Error('File Nitrado occupée, réessayer ultérieurement'),{status:503,retryAt:Date.now()+30000}));return;}
 queue.push({endpoint,options,key,resolve,reject});void drain();
});}
async function request(endpoint, options = {}) {
 const token=getToken(options), key=createHash('sha256').update(token).digest('hex');
 const method=(options.method||'GET').toUpperCase();
 const cacheKey=JSON.stringify([key,endpoint]),cacheMs=method==='GET'&&!options.priority&&/^\/services\/\d+\/gameservers$/.test(endpoint)?Math.max(0,Math.min(60000,Number(options.cacheMs)||0)):0;
 if(cacheMs){const c=metadataCache.get(cacheKey);if(c&&Date.now()-c.at<cacheMs)return c.value;}
 available(key);
 const id=JSON.stringify([key,endpoint,options.priority===true]);
 const share=method==='GET'&&!options.signal&&!options.headers&&!options.body;
 if(share&&pending.has(id))return pending.get(id);
 if(method!=='GET'){const m=endpoint.match(/^\/services\/(\d+)\/gameservers/);if(m)metadataCache.delete(JSON.stringify([key,'/services/'+m[1]+'/gameservers']));}
 const task=enqueue(endpoint,{...options,token},key);
 if(share)pending.set(id,task);
 try{const value=await task;if(cacheMs){if(metadataCache.size>=128){for(const [k,v] of metadataCache)if(Date.now()-v.at>=60000)metadataCache.delete(k);if(metadataCache.size>=128)metadataCache.delete(metadataCache.keys().next().value);}metadataCache.set(cacheKey,{value,at:Date.now()});}return value;}
 finally{if(share&&pending.get(id)===task)pending.delete(id);}
}
async function performRequest(endpoint, options, key) {
  const res = await fetch(`https://api.nitrado.net${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${getToken(options)}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: options.signal || AbortSignal.timeout(30000)
  });
  if(res.status===429){
    const header=res.headers.get('retry-after');
    const seconds=header&&/^\d+$/.test(header)?Number(header)*1000:Date.parse(header||'')-Date.now();
    const until=Date.now()+Math.max(60000,Number.isFinite(seconds)?seconds:300000);
    cooldowns.set(key,until);globalCooldown=Math.max(globalCooldown,until);
    await res.body?.cancel().catch(()=>{});
    throw Object.assign(new Error('Nitrado API 429: limitation distante, pause temporaire'),{status:429,retryAt:until});
  }
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  if (!res.ok) throw Object.assign(new Error(`Nitrado API ${res.status}: ${text.slice(0, 700)}`),{status:res.status});
  return data;
}

function withToken(token) {
  return {
    request: (endpoint, options = {}) => request(endpoint, { ...options, token }),
    listServices: () => request('/services', { token }),
    getGameServer: (serviceId, options={}) => request(`/services/${serviceId}/gameservers`, { ...options, token }),
    getFileServer: (serviceId) => request(`/services/${serviceId}/gameservers/file_server`, { token }),
    restart: (serviceId) => request(`/services/${serviceId}/gameservers/restart`, { method: 'POST', token }),
    start: (serviceId) => request(`/services/${serviceId}/gameservers/start`, { method: 'POST', token }),
    stop: (serviceId) => request(`/services/${serviceId}/gameservers/stop`, { method: 'POST', token })
  };
}

function servicesSummary(data) {
  return (data?.data?.services || []).map(s => ({
    id: String(s.id),
    name: s.details?.name || s.type || 'Service Nitrado',
    address: s.details?.address || '',
    status: s.status || s.details?.status || 'unknown',
    game: s.details?.game || s.type || ''
  }));
}

module.exports = {
  request,
  cooldownUntil,
  withToken,
  listServices: () => request('/services'),
  getGameServer: (serviceId) => request(`/services/${serviceId}/gameservers`),
  getFileServer: (serviceId) => request(`/services/${serviceId}/gameservers/file_server`),
  restart: (serviceId) => request(`/services/${serviceId}/gameservers/restart`, { method: 'POST' }),
  start: (serviceId) => request(`/services/${serviceId}/gameservers/start`, { method: 'POST' }),
  stop: (serviceId) => request(`/services/${serviceId}/gameservers/stop`, { method: 'POST' }),
  servicesSummary
};
