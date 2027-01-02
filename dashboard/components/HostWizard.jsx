'use client';
import {useEffect,useState} from 'react';
import hosting from '../lib/hosting.cjs';
import games from '../lib/games.cjs';
import dayz from '../lib/dayz-scope.cjs';
const MODES={manual:'Manuel / panel web',nitrado:'API Nitrado',pterodactyl:'API client Pterodactyl / compatible',cmdhosting:'API CMD Hosting',rcon:'RCON',ftp:'FTP / FTPS'};
const defaults={name:'',game:'dayz_ps',provider:'nitrado',platform:'PlayStation',map:'',mode:'nitrado',ftpTls:true};
const selectMode=p=>p==='nitrado'?'nitrado':p==='cmdhosting'?'cmdhosting':p==='pterodactyl'?'pterodactyl':'manual';
async function call(path,body){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),d=await r.json();if(!r.ok)throw Error(d.error||'Demande refusée.');return d;}
export default function HostWizard(){
 const [form,setForm]=useState({...defaults}),[scope,setScope]=useState(null),[busy,setBusy]=useState(false),[result,setResult]=useState(null),[notice,setNotice]=useState('');
 useEffect(()=>{fetch('/api/servers',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(d?.dayzScope)setScope(d.dayzScope)}).catch(()=>{});},[]);
 const isDayz=dayz.KEYS.includes(form.game),hasRcon=['ark','palworld','conan','dayz_pc','arma'].includes(form.game),p=form.provider;
 const options=Object.entries(MODES).filter(([k])=>k==='manual'||form.game!=='aniimo'&&(k==='pterodactyl'||k==='ftp'||k==='rcon'&&hasRcon||k==='nitrado'&&p==='nitrado'||k==='cmdhosting'&&p==='cmdhosting'));
 function change(k,v){setResult(null);setNotice('');setForm(old=>{const next={...old,[k]:v};if(k==='provider'){next.mode=selectMode(v);next.panelUrl='';next.nitradoId='';next.panelServerId='';next.panelApiKey='';next.providerName='';}if(k==='game'){next.map='';next.platform=dayz.PLATFORMS[v]||'Crossplay';if(v==='aniimo'||next.mode==='rcon'&&!['ark','palworld','conan','dayz_pc','arma'].includes(v))next.mode='manual';}return next;});}
 const input=(key,label,type='text',required=false,placeholder='')=><label className="block" key={key}>{label}<input className="input mt-2" autoComplete={type==='password'?'new-password':'off'} type={type} required={required} value={form[key]??''} onChange={e=>change(key,e.target.value)} placeholder={placeholder} min={type==='number'?1:undefined} max={type==='number'?65535:undefined}/></label>;
 const select=(key,label,opts)=><label className="block">{label}<select className="input mt-2" value={form[key]||''} onChange={e=>change(key,e.target.value)} required><option value="">Choisir</option>{opts.map(([id,n])=><option value={id} key={id}>{n}</option>)}</select></label>;
 function valid(e){return e.currentTarget.closest('form').reportValidity();}
 async function run(testOnly){setBusy(true);setNotice('');try{if(testOnly){setResult(await call('/api/servers/connection-test',form));}else{const d=await call('/api/servers',{...form,hostingWizard:true});setResult(null);setNotice('Serveur inscrit : '+d.server.name+(form.mode==='manual'?' · inscription manuelle':' · connexion vérifiée'));setForm({...form,name:'',panelApiKey:'',rconPassword:'',ftpPassword:''});window.dispatchEvent(new Event('servers-updated'));}}catch(e){setNotice('Erreur : '+e.message);}finally{setBusy(false);}}
 return <section id="hosting-wizard" className="card my-6 space-y-4">
 <div><h3 className="text-2xl font-black">Inscription guidée d’un serveur</h3><p className="text-sm text-white/70">Sélectionne le jeu et l’hébergeur : seuls les accès utiles sont demandés. Test sans redémarrage, sans modification de fichiers.</p></div>
 <form onSubmit={e=>{e.preventDefault();run(false);}} className="grid gap-4 sm:grid-cols-2">
 {input('name','Nom du serveur','text',true)}
 {select('game','Jeu',Object.entries(games.games).filter(([id])=>!dayz.KEYS.includes(id)||!scope||scope.platforms.includes(id)).map(([id,g])=>[id,g.name]))}
 {select('provider','Hébergeur',Object.entries(hosting.providers))}
 {form.provider==='other'&&input('providerName','Nom de ton hébergeur','text',true)}
 {isDayz?<label>Carte<select className="input mt-2" required value={form.map} onChange={e=>change('map',e.target.value)}><option value="">Choisir une carte</option>{(scope?.mapsByPlatform?.[form.game]||dayz.catalog(form.game)).map(m=><option key={m}>{m}</option>)}</select></label>:input('map','Carte / monde')}
 {isDayz?<label>Plateforme<input className="input mt-2" readOnly value={dayz.PLATFORMS[form.game]}/></label>:select('platform','Plateforme',['Crossplay','PC','Xbox','PlayStation'].map(v=>[v,v]))}
 {input('ip','Adresse publique du jeu','text',false,'IP ou nom DNS')}
 {input('port','Port du jeu','number')}
 {select('mode','Méthode de connexion',options)}
 {form.mode==='nitrado'&&<>{input('nitradoId','ID du service Nitrado','text',true)}<p className="text-sm opacity-75 sm:col-span-2">Le jeton est celui du Discord sélectionné. <a className="underline" href="/owner-config">Connecter mon compte Nitrado</a>. La carte DayZ est vérifiée par l’API avant inscription.</p></>}
 {form.mode==='manual'&&<>{input('panelUrl','Lien HTTPS du panel (facultatif)','url')}<p className="sm:col-span-2 text-sm text-amber-300">Le serveur est enregistré sans accès automatique ; tu peux utiliser son panel ou ajouter un connecteur ensuite.</p></>}
 {['pterodactyl','cmdhosting'].includes(form.mode)&&<>{form.mode==='pterodactyl'&&input('panelUrl','URL HTTPS du panel','url',true)}{input('panelServerId','Identifiant du serveur du panel','text',true)}{input('panelApiKey','Clé API client (secrète)','password',true)}<p className="sm:col-span-2 text-sm opacity-75">Le test lit le statut. Les droits de redémarrage dépendent de la clé fournie.</p></>}
 {form.mode==='rcon'&&<>{input('rconHost','Hôte RCON public','text',true)}{input('rconPort','Port RCON','number',true)}{input('rconPassword','Mot de passe RCON','password',true)}<p className="sm:col-span-2 text-sm opacity-75">Protocole : {['dayz_pc','arma'].includes(form.game)?'BattlEye UDP':'Source TCP'}. Test d’authentification uniquement.</p></>}
 {form.mode==='ftp'&&<>{input('ftpHost','Hôte FTP public','text',true)}{input('ftpPort','Port FTP (21 par défaut)','number')}{input('ftpUser','Utilisateur FTP','text',true)}{input('ftpPassword','Mot de passe FTP','password',true)}<label><input type="checkbox" checked={form.ftpTls!==false} onChange={e=>change('ftpTls',e.target.checked)}/> FTPS (recommandé)</label>{form.ftpTls===false&&<p className="text-amber-300 text-sm">FTP en clair : le mot de passe n’est pas protégé pendant le transport.</p>}{input('logPath','Chemin du journal de jeu (facultatif)')}{input('logDirectory','Dossier de journaux (facultatif)')}<p className="sm:col-span-2 text-sm opacity-75">Le test authentifie l’accès FTP ; l’activation des modules de lecture se règle ensuite dans les paramètres avancés.</p></>}
 <div className="sm:col-span-2 flex flex-wrap gap-3"><button type="button" className="btn bg-white/10" disabled={busy} onClick={e=>{if(valid(e))run(true);}}>Tester la connexion</button><button className="btn btn-primary" disabled={busy}>{busy?'Vérification…':'Inscrire le serveur'}</button></div>
 </form>{result&&<div role="status" className={'rounded-xl border p-3 '+(result.verified?'border-green-500/60 text-green-300':'border-amber-400/50 text-amber-200')}><strong>{result.verified?'Connexion vérifiée':result.status==='manual'?'Mode manuel':'Connexion non vérifiée'}</strong><p>{result.message}</p>{result.serverStatus&&<p>Statut serveur : {result.serverStatus}</p>}{result.map&&<p>Carte signalée : {result.map}</p>}</div>}{notice&&<p role="status" className="rounded border border-white/20 p-3">{notice}</p>}
 </section>;
}
