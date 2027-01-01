const config = require('../config');

function getToken(options = {}) {
  const token = options.token || process.env.NITRADO_TOKEN || config.NITRADO_TOKEN;
  if (!token) throw new Error('Token Nitrado manquant. Utilise /nitrado connect token:<ton_token> ou ajoute NITRADO_TOKEN dans Railway pour test global.');
  return token;
}

const {createHash}=require('node:crypto');
const cooldowns=new Map(), pending=new Map();
let globalCooldown=0;
async function request(endpoint, options = {}) {
  const token=getToken(options), key=createHash('sha256').update(token).digest('hex');
  const until=Math.max(globalCooldown,cooldowns.get(key)||0);
  if(Date.now()<until)throw Object.assign(new Error('Nitrado API 429: pause temporaire après limitation'),{status:429,retryAt:until});
  const method=(options.method||'GET').toUpperCase();
  const id=JSON.stringify([key,endpoint]);
  const share=method==='GET'&&!options.signal&&!options.headers&&!options.body;
  if(share&&pending.has(id))return pending.get(id);
  const task=performRequest(endpoint,{...options,token},key);
  if(share)pending.set(id,task);
  try{return await task;}finally{if(share&&pending.get(id)===task)pending.delete(id);}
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
  if (!res.ok) throw new Error(`Nitrado API ${res.status}: ${text.slice(0, 700)}`);
  return data;
}

function withToken(token) {
  return {
    request: (endpoint, options = {}) => request(endpoint, { ...options, token }),
    listServices: () => request('/services', { token }),
    getGameServer: (serviceId) => request(`/services/${serviceId}/gameservers`, { token }),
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
  withToken,
  listServices: () => request('/services'),
  getGameServer: (serviceId) => request(`/services/${serviceId}/gameservers`),
  getFileServer: (serviceId) => request(`/services/${serviceId}/gameservers/file_server`),
  restart: (serviceId) => request(`/services/${serviceId}/gameservers/restart`, { method: 'POST' }),
  start: (serviceId) => request(`/services/${serviceId}/gameservers/start`, { method: 'POST' }),
  stop: (serviceId) => request(`/services/${serviceId}/gameservers/stop`, { method: 'POST' }),
  servicesSummary
};
