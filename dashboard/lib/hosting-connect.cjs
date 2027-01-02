'use strict';
// Read-only connector tests for authorized public game hosts. Never scan local networks.
const net=require('node:net'),dns=require('node:dns/promises'),https=require('node:https'),dgram=require('node:dgram'),crypto=require('node:crypto');
const MODES={manual:'Inscription manuelle / panel web',nitrado:'API Nitrado',pterodactyl:'API client Pterodactyl / compatible',cmdhosting:'API CMD Hosting',rcon:'RCON (authentification uniquement)',ftp:'FTP / FTPS (lecture uniquement)'};
const GAMES=['dayz_pc','dayz_ps','dayz_xbox','ark','arma','palworld','conan','7dtd','rust','aniimo'];
const sourceGames=['ark','palworld','conan'];
const battleGames=['dayz_pc','arma'];
const safeText=(v,n)=>{const s=String(v??'').trim();if(s.length>n||/[\x00-\x1f\x7f]/.test(s))throw Error('Champ invalide ou trop long.');return s;};
const secret=v=>{const s=String(v??'');if(s.length>2048||s.includes('\0')||/[\r\n]/.test(s))throw Error('Secret invalide.');return s;};
function port(v){const n=Number(v);if(!Number.isInteger(n)||n<1||n>65535)throw Error('Port requis (1 à 65535).');return n;}
function host(v){const h=safeText(v,253).toLowerCase().replace(/\.$/,'');if(!h||!(/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(h)||net.isIP(h)===4)||h.includes('..'))throw Error('Adresse IP publique ou nom DNS requis, sans protocole ni port.');return h;}
function public4(ip){if(net.isIP(ip)!==4)return false;const [a,b,c]=ip.split('.').map(Number);return a>0&&a<224&&![10,127].includes(a)&&!(a===100&&b>=64&&b<=127)&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&!(a===192&&(b===168||b===0||b===88&&c===99||b===0&&c===2))&&!(a===198&&(b===18||b===19||b===51&&c===100))&&!(a===203&&b===0&&c===113);}
async function publicHost(h,lookup=dns.lookup){const name=host(h);if(net.isIP(name)===4){if(!public4(name))throw Error('Adresse non publique refusée.');return {name,ip:name};}const all=await lookup(name,{family:4,all:true,verbatim:true});if(!Array.isArray(all)||!all.length||all.some(a=>!public4(a.address)))throw Error('L’hôte ne résout pas exclusivement vers des adresses IPv4 publiques.');return {name,ip:all[0].address};}
function url(v){const u=new URL(safeText(v,400));if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('Lien HTTPS du panel requis, sans identifiants, paramètres ni fragment.');host(u.hostname);return u;}
function modeFor(provider){return provider==='nitrado'?'nitrado':provider==='cmdhosting'?'cmdhosting':provider==='pterodactyl'?'pterodactyl':'manual';}
function protocol(game){return sourceGames.includes(game)?'source':battleGames.includes(game)?'battleye':null;}
function normalize(body,{arkOnly=false}={}){
 const b=body||{},game=arkOnly?'ark':safeText(b.game,30),provider=safeText(b.provider,40),mode=safeText(b.mode||modeFor(provider),30);
 if(!GAMES.includes(game)||!provider||!Object.hasOwn(MODES,mode))throw Error('Jeu, hébergeur et connexion requis.');
 if(mode==='nitrado'&&provider!=='nitrado'||mode==='cmdhosting'&&provider!=='cmdhosting')throw Error('Ce connecteur ne correspond pas à cet hébergeur.');
 if(game==='aniimo'&&mode!=='manual')throw Error('Ce jeu est enregistré en mode communautaire uniquement.');
 const data={name:safeText(b.name||b.label,100),game,provider,providerName:safeText(b.providerName,100),platform:safeText(b.platform,60),map:safeText(b.map,100),mode,ip:b.ip?host(b.ip):'',port:b.port?port(b.port):'',panelUrl:b.panelUrl?url(b.panelUrl).href:'',enabled:true};
 if(!data.name)throw Error('Nom du serveur requis.');if(provider==='other'&&!data.providerName)throw Error('Précise le nom de ton hébergeur.');
 if(mode==='nitrado'){data.nitradoId=safeText(b.nitradoId||b.serviceId,20);if(!/^\d{1,20}$/.test(data.nitradoId))throw Error('ID de service Nitrado numérique requis.');data.apiType='nitrado';}
 if(mode==='pterodactyl'||mode==='cmdhosting'){data.panelServerId=safeText(b.panelServerId,64);if(!/^[A-Za-z0-9-]{1,64}$/.test(data.panelServerId))throw Error('Identifiant du serveur du panel requis.');if(mode==='pterodactyl'&&!data.panelUrl)throw Error('Adresse HTTPS du panel requise.');data.apiType=mode;data.panelApiKey=secret(b.panelApiKey);if(!data.panelApiKey)throw Error('Clé API client du panel requise.');}
 if(mode==='rcon'){data.rconProtocol=protocol(game);if(!data.rconProtocol)throw Error('RCON non pris en charge pour cette version du jeu.');data.rconHost=host(b.rconHost||b.ip);data.rconPort=port(b.rconPort);data.rconPassword=secret(b.rconPassword);if(!data.rconPassword)throw Error('Mot de passe RCON requis.');}
 if(mode==='ftp'){data.ftpHost=host(b.ftpHost||b.ip);data.ftpPort=port(b.ftpPort||21);data.ftpUser=safeText(b.ftpUser,200);data.ftpPassword=secret(b.ftpPassword);data.ftpTls=b.ftpTls!==false;data.logDirectory=safeText(b.logDirectory,400);data.logPath=safeText(b.logPath,400);if(!data.ftpUser||!data.ftpPassword)throw Error('Identifiants FTP requis.');}
 return data;
}
function jsonHttps(u,target,headers,options={}){return new Promise((resolve,reject)=>{
 const payload=options.body?JSON.stringify(options.body):null;
 const req=https.request(u,{method:options.method||'GET',headers:payload?{...headers,'Content-Type':'application/json','Content-Length':Buffer.byteLength(payload)}:headers,lookup:(_h,options,cb)=>options?.all?cb(null,[{address:target.ip,family:4}]):cb(null,target.ip,4),timeout:8000,agent:false},res=>{if(res.statusCode<200||res.statusCode>=300){res.resume();return reject(Error('Le panel refuse la connexion (HTTP '+res.statusCode+').'));}let size=0;const chunks=[];res.on('data',c=>{size+=c.length;if(size>1024*1024){req.destroy(Error('Réponse trop volumineuse.'));}else chunks.push(c);});res.on('end',()=>{try{resolve(size?JSON.parse(Buffer.concat(chunks).toString('utf8')):{})}catch{reject(Error('Réponse du panel non reconnue.'));}});res.on('error',reject);});req.on('timeout',()=>req.destroy(Error('Délai de connexion dépassé.')));req.on('error',reject);req.end(payload||undefined);
});}
function sourceAuth(ip,p,password){return new Promise((resolve,reject)=>{const s=net.createConnection({host:ip,port:p});const requestId=crypto.randomInt(1,2147483647);let buffer=Buffer.alloc(0),settled=false;const timer=setTimeout(()=>done(Error('Délai RCON dépassé.')),6000);function done(err){if(settled)return;settled=true;clearTimeout(timer);s.destroy();err?reject(err):resolve(true);}
 s.on('connect',()=>{const body=Buffer.from(password),b=Buffer.alloc(14+body.length);b.writeInt32LE(10+body.length,0);b.writeInt32LE(requestId,4);b.writeInt32LE(3,8);body.copy(b,12);s.write(b);});
 s.on('data',chunk=>{if(buffer.length+chunk.length>65536)return done(Error('Réponse RCON invalide.'));buffer=Buffer.concat([buffer,chunk]);while(buffer.length>=4){const length=buffer.readInt32LE(0);if(length<10||length>65532)return done(Error('Réponse RCON invalide.'));if(buffer.length<length+4)return;const id=buffer.readInt32LE(4),type=buffer.readInt32LE(8);buffer=buffer.subarray(length+4);if(type===2){if(id===-1)return done(Error('Authentification RCON refusée.'));if(id===requestId)return done();}}});s.on('error',()=>done(Error('Connexion RCON impossible.')));s.on('end',()=>done(Error('Connexion RCON fermée.')));});}
function crc32(data){let crc=0xffffffff;for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
function battleAuth(ip,p,password){return new Promise((resolve,reject)=>{const s=dgram.createSocket('udp4');let ended=false;const timer=setTimeout(()=>done(Error('Délai BattlEye dépassé.')),6000);function done(err){if(ended)return;ended=true;clearTimeout(timer);try{s.close()}catch{}err?reject(err):resolve(true);}s.on('error',()=>done(Error('Connexion BattlEye impossible.')));s.on('message',b=>{if(b.length>=9&&b.toString('ascii',0,2)==='BE'&&b[6]===255&&b.readUInt32LE(2)===crc32(b.subarray(6))&&b[7]===0)done(b[8]===1?undefined:Error('Authentification BattlEye refusée.'));});s.connect(p,ip,()=>{const body=Buffer.concat([Buffer.from([255,0]),Buffer.from(password)]),head=Buffer.alloc(6);head.write('BE');head.writeUInt32LE(crc32(body),2);s.send(Buffer.concat([head,body]),e=>{if(e)done(e)});});});}
async function ftpAuth(target,data){const {Client}=require('basic-ftp');const c=new Client(7000);try{await c.access({host:target.ip,port:data.ftpPort,user:data.ftpUser,password:data.ftpPassword,secure:data.ftpTls,secureOptions:{servername:net.isIP(target.name)?undefined:target.name,rejectUnauthorized:true}});await c.pwd();return true;}finally{c.close();}}
function safeObserved(v){return typeof v==='string'?v.slice(0,100):null;}
async function test(data,{nitradoToken='',lookup=dns.lookup,request=jsonHttps,source=sourceAuth,battle=battleAuth,ftp=ftpAuth}={}){
 const checkedAt=new Date().toISOString();
 try{
 if(data.mode==='manual')return {verified:false,status:'manual',message:'Inscription manuelle ; aucune connexion automatisée testée.',checkedAt};
 if(data.mode==='nitrado'||data.mode==='cmdhosting'||data.mode==='pterodactyl'){
  let u,token;if(data.mode==='nitrado'){if(!nitradoToken)throw Error('Connecte d’abord le compte Nitrado du Discord.');token=nitradoToken;u=new URL('https://api.nitrado.net/services/'+data.nitradoId+'/gameservers');}
  else if(data.mode==='cmdhosting'){token=data.panelApiKey;u=new URL('https://cmd-hosting-web-production.up.railway.app/api/pc/i/status?serverId='+encodeURIComponent(data.panelServerId));}
  else{token=data.panelApiKey;u=new URL('/api/client/servers/'+encodeURIComponent(data.panelServerId)+'/resources',data.panelUrl);}
  const target=await publicHost(u.hostname,lookup),body=await request(u,target,{Authorization:'Bearer '+token,Accept:'application/json'});
  if(data.mode==='nitrado'){const g=body.data?.gameserver;if(!g||typeof g.status!=='string')throw Error('Service Nitrado non reconnu.');const reported=String(g.game||g.game_human||'').toLowerCase();const expected=data.game.startsWith('dayz')?/dayz/:({ark:/ark|ascended|evolved/,arma:/arma|reforger/,palworld:/palworld/,conan:/conan/, '7dtd':/7day|7 day|7dtd/,rust:/rust/})[data.game];if(expected&&reported&&!expected.test(reported))throw Error('Le service Nitrado ne correspond pas au jeu sélectionné.');let ip=null,p=null;try{ip=g.ip?host(String(g.ip)):null;p=g.port?port(g.port):null;}catch{}if(ip&&data.ip&&ip!==data.ip&&net.isIP(data.ip)===4)throw Error('Le service Nitrado ne correspond pas à l’adresse indiquée.');if(p&&data.port&&p!==data.port)throw Error('Le service Nitrado ne correspond pas au port indiqué.');return {verified:true,status:'connected',checkedAt,message:'API Nitrado authentifiée.',serverStatus:safeObserved(g.status),map:safeObserved(g.query?.map||g.map),ip,port:p,players:Number.isFinite(g.query?.player_current)?g.query.player_current:null};}
  if(data.mode==='pterodactyl'&&typeof body.attributes?.current_state==='string')return {verified:true,status:'connected',checkedAt,message:'API client Pterodactyl authentifiée.',serverStatus:safeObserved(body.attributes.current_state)};
  if(data.mode==='cmdhosting'&&body.server?.configured===true)return {verified:true,status:'connected',checkedAt,message:'API CMD Hosting authentifiée.',serverStatus:body.server.running?'running':'stopped'};
  throw Error('Réponse du connecteur non reconnue ou serveur non configuré.');
 }
 if(data.mode==='rcon'){const target=await publicHost(data.rconHost,lookup);await (data.rconProtocol==='battleye'?battle:source)(target.ip,data.rconPort,data.rconPassword);return {verified:true,status:'connected',checkedAt,message:'Authentification '+data.rconProtocol+' réussie. Aucune commande exécutée.'};}
 if(data.mode==='ftp'){const target=await publicHost(data.ftpHost,lookup);await ftp(target,data);return {verified:true,status:'connected',checkedAt,message:'Authentification '+(data.ftpTls?'FTPS':'FTP')+' réussie. Aucun fichier modifié.'};}
 throw Error('Connecteur non pris en charge.');
 }catch(e){const known=/^(?:Le panel|Connecte d’abord|Service Nitrado|Le service Nitrado|Réponse |Adresse non publique|L’hôte|Délai |Authentification |Connexion |Connecteur |Champ invalide)/.test(e.message||'');return {verified:false,status:'failed',checkedAt,message:known?String(e.message).slice(0,180):'Connexion refusée ou inaccessible. Vérifie les accès, le port et les permissions.'};}
}
async function restart(data,{nitradoToken='',lookup=dns.lookup,request=jsonHttps}={}){
 let u,token,body;
 if(data.mode==='nitrado'){if(!nitradoToken||!/^\d{1,20}$/.test(data.nitradoId||''))throw Error('Compte Nitrado non connecté.');token=nitradoToken;u=new URL('https://api.nitrado.net/services/'+data.nitradoId+'/gameservers/restart');}
 else if(data.mode==='pterodactyl'){token=data.panelApiKey;u=new URL('/api/client/servers/'+encodeURIComponent(data.panelServerId)+'/power',data.panelUrl);body={signal:'restart'};}
 else if(data.mode==='cmdhosting'){token=data.panelApiKey;u=new URL('https://cmd-hosting-web-production.up.railway.app/api/pc/i/command');body={serverId:data.panelServerId,action:'restart'};}
 else throw Error('Aucun connecteur de redémarrage compatible.');
 if(!token)throw Error('Accès API requis.');
 await request(u,await publicHost(u.hostname,lookup),{Authorization:'Bearer '+token,Accept:'application/json'},{method:'POST',body});
 return {accepted:true,message:'Demande de redémarrage envoyée. Vérifie le statut avant toute nouvelle demande.'};
}
const limitMap=new Map();function rateLimit(key){const now=Date.now();for(const [k,v] of limitMap)if(now-v.at>=60000)limitMap.delete(k);let row=limitMap.get(key);if(!row){row={at:now,n:0};limitMap.set(key,row);}if(++row.n>6||limitMap.size>1000)throw Object.assign(Error('Trop de tests. Réessaie dans une minute.'),{status:429,code:'rateLimit'});}
module.exports={MODES,GAMES,modeFor,protocol,normalize,public4,publicHost,test,restart,rateLimit};
