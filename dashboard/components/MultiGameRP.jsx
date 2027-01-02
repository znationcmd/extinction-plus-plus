'use client';
import {useEffect,useState} from 'react';
const endpoint='/api/rp-worlds';
const modeName=m=>m.startsWith('rp-')?'RP · '+m.slice(3).replaceAll('-',' '):m.toUpperCase();
const fmt=s=>s?.replaceAll('_',' ')||'';
async function request(world,body){const r=await fetch(endpoint+(world?'?world='+encodeURIComponent(world):''),body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Service RP indisponible');return d;}
export default function MultiGameRP(){
 const [catalog,setCatalog]=useState(null),[selected,setSelected]=useState(''),[detail,setDetail]=useState(null),[form,setForm]=useState(null),[jobs,setJobs]=useState(''),[game,setGame]=useState('conan'),[name,setName]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[filter,setFilter]=useState('all'),[kind,setKind]=useState('contract'),[title,setTitle]=useState(''),[description,setDescription]=useState(''),[amount,setAmount]=useState('0'),[date,setDate]=useState(''),[target,setTarget]=useState('');
 const preset=detail&&catalog?.presets[detail.game];
 const jobsText=c=>Object.entries(c.jobs).map(([k,v])=>k+' = '+v).join('\n');
 function show(d){setDetail(d);setForm({...d.config,label:d.label});setJobs(jobsText(d.config));setFilter('all');setKind('contract');}
 async function refresh(id){const data=await request();setCatalog(data);const key=id||selected||data.worlds[0]?.key||'';setSelected(key);if(key)show(await request(key));else{setDetail(null);setForm(null);}}
 useEffect(()=>{refresh('').catch(e=>setNotice(e.message));},[]);
 async function run(fn){setBusy(true);setNotice('');try{await fn();}catch(e){setNotice('Erreur : '+e.message);}finally{setBusy(false);}}
 function update(k,v){setForm(s=>({...s,[k]:v}));}
 function toggle(k){setForm(s=>({...s,modules:{...s.modules,[k]:!s.modules[k]}}));}
 async function save(){const parsed=Object.create(null);for(const line of jobs.split('\n').map(l=>l.trim()).filter(Boolean)){const m=line.match(/^(.+?)\s*=\s*(\d+)$/);if(!m)throw Error('Métiers : une ligne Nom = salaire.');parsed[m[1].trim()]=Number(m[2]);}await request(null,{action:'configure',world:selected,config:{...form,startingBalance:Number(form.startingBalance),taxRate:Number(form.taxRate),jobs:parsed}});await refresh(selected);setNotice('Configuration enregistrée.');}
 async function act(input){await request(null,{action:'act',world:selected,input});show(await request(selected));setNotice('Action RP enregistrée.');}
 return <section className="card mb-8 space-y-5">
 <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-2xl font-black">RP multijeu</h3><p className="text-sm opacity-75">Calibrage selon le jeu, configuration par serveur et Discord. Aucun changement de fichiers de jeu ni redémarrage.</p></div><div className="rounded-full border border-cyan-500/40 px-3 py-1 text-cyan-300 text-sm">5 profils de jeu</div></div>
 {notice&&<p role="status" className="rounded border border-cyan-500/40 p-3">{notice}</p>}
 {!catalog?<p>Chargement des profils RP…</p>:<>
 <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{Object.entries(catalog.presets).map(([id,p])=><button type="button" key={id} onClick={()=>setGame(id)} className={'rounded-xl border p-3 text-left '+(game===id?'border-cyan-400 bg-cyan-500/10':'border-white/10')}><strong>{p.name}</strong><p className="text-xs opacity-70 mt-2">{p.description}</p></button>)}</div>
 <div className="grid gap-3 lg:grid-cols-2">
 <div className="rounded-xl border border-white/10 p-4 space-y-2"><label className="block font-bold">Choisir un monde / serveur</label><select className="w-full" disabled={busy} value={selected} onChange={e=>{const k=e.target.value;setSelected(k);setDetail(null);setForm(null);if(k)run(async()=>show(await request(k)));}}><option value="">Sélectionner un monde</option>{catalog.worlds.map(w=><option key={w.key} value={w.key}>{w.label} · {catalog.presets[w.game].name} · {w.config.enabled?'Actif':'Inactif'}</option>)}</select><p className="text-sm opacity-70">Les serveurs enregistrés sont reconnus automatiquement.</p></div>
 <form onSubmit={e=>{e.preventDefault();run(async()=>{const r=await request(null,{action:'create-world',game,label:name});setName('');await refresh(r.key);setNotice('Monde créé, RP désactivé jusqu’à validation.');});}} className="rounded-xl border border-white/10 p-4 space-y-2"><label className="block font-bold">Créer un monde RP Discord indépendant</label><div className="flex flex-wrap gap-2"><select value={game} onChange={e=>setGame(e.target.value)}>{Object.entries(catalog.presets).map(([k,p])=><option key={k} value={k}>{p.name}</option>)}</select><input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="Nom du monde" /><button className="btn" disabled={busy}>Créer</button></div><p className="text-sm opacity-70">Sans connexion au serveur de jeu. Exemple : {catalog.presets[game].examples[0]}.</p></form></div>
 {detail&&form&&preset&&<>
 <div className="rounded-xl border border-white/10 p-4 space-y-4">
 <div className="flex flex-wrap items-center justify-between gap-3"><div><h4 className="text-xl font-black">{detail.label}</h4><p className="text-sm opacity-75">{preset.name} · {detail.source==='linked'?'Serveur enregistré':'Monde Discord indépendant'}</p></div><span className={detail.config.enabled?'text-green-400':'text-amber-400'}>{detail.config.enabled?'● RP actif':'● RP désactivé'}</span></div>
 <p className="text-sm">{preset.description}</p>
 <div className="rounded-lg bg-white/5 p-3"><strong>Scénarios adaptés</strong><ul className="list-disc ml-5 mt-2 text-sm">{preset.examples.map(x=><li key={x}>{x}</li>)}</ul></div>
 <form className="space-y-4" onSubmit={e=>{e.preventDefault();run(save);}}>
 <div className="flex flex-wrap gap-4 items-center"><label className="flex gap-2 items-center"><input type="checkbox" checked={form.enabled} onChange={e=>update('enabled',e.target.checked)}/> Activer le RP de ce monde</label><button type="button" className="btn" onClick={()=>{setForm({...form,mode:preset.mode,currency:preset.currency,startingBalance:0,taxRate:0,modules:{...preset.modules},jobs:{...preset.jobs}});setJobs(jobsText(preset));setNotice('Profil recalibré en aperçu. Enregistre pour appliquer ; les personnages et dossiers sont conservés.');}}>Recalibrer selon le jeu</button></div>
 <div className="grid gap-3 md:grid-cols-3">
 {detail.source==='custom'&&<label>Nom<input className="block w-full" required maxLength={100} value={form.label} onChange={e=>update('label',e.target.value)}/></label>}
 <label>Mode RP<select className="block w-full" value={form.mode} onChange={e=>update('mode',e.target.value)}>{preset.modes.map(m=><option key={m} value={m}>{modeName(m)}</option>)}</select></label>
 <label>Monnaie fictive<input className="block w-full" required maxLength={24} value={form.currency} onChange={e=>update('currency',e.target.value)}/></label>
 <label>Capital initial<input className="block w-full" type="number" min="0" max="1000000000" required value={form.startingBalance} onChange={e=>update('startingBalance',e.target.value)}/></label>
 <label>Taxe commerce (%)<input className="block w-full" type="number" min="0" max="50" required value={form.taxRate} onChange={e=>update('taxRate',e.target.value)}/></label></div>
 <div className="grid gap-3 md:grid-cols-3">{Object.entries(catalog.modules).map(([k,label])=><label className="rounded border border-white/10 p-2 flex gap-2 items-center" key={k}><input type="checkbox" disabled={k==='identity'||k==='creatures'&&!preset.modules.creatures} checked={Boolean(form.modules[k])} onChange={()=>toggle(k)}/>{k==='creatures'?preset.labels.creature:k==='realms'?preset.labels.realm:k==='territories'?preset.labels.territory:k==='assets'?preset.labels.asset:label}</label>)}</div>
 <div className="grid gap-3 md:grid-cols-2"><label>Métiers et salaires journaliers<textarea rows={10} className="block w-full" value={jobs} onChange={e=>setJobs(e.target.value)}/><small>Une ligne par métier : Nom = salaire RP.</small></label><label>Règlement RP<textarea rows={10} maxLength={3000} className="block w-full" value={form.laws} onChange={e=>update('laws',e.target.value)}/><small>Visible par les joueurs dans /rp-monde fiche.</small></label></div>
 <button disabled={busy} className="btn">Enregistrer la configuration</button></form></div>
 {detail.config.enabled&&<div className="rounded-xl border border-white/10 p-4 space-y-4">
 <div className="grid gap-3 sm:grid-cols-3"><div><strong>{detail.directory.length}</strong><p className="text-sm opacity-70">Personnages</p></div><div><strong>{detail.records.filter(r=>['pending','submitted'].includes(r.status)).length}</strong><p className="text-sm opacity-70">Dossiers à valider</p></div><div><strong>{detail.treasury} {detail.config.currency}</strong><p className="text-sm opacity-70">Trésorerie RP</p></div></div>
 <h4 className="text-xl font-black">Dossiers & missions</h4>
 <form className="grid gap-2 md:grid-cols-2" onSubmit={e=>{e.preventDefault();run(async()=>{await act({action:'create',kind,title,details:description,amount:Number(amount),at:date?new Date(date).toISOString():undefined,target});setTitle('');setDescription('');});}}>
 <select value={kind} onChange={e=>setKind(e.target.value)}>{Object.entries(catalog.kinds).filter(([,m])=>detail.config.modules[m]).map(([k])=><option key={k} value={k}>{preset.labels[k]}</option>)}</select>
 <input required placeholder="Titre" maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/>
 <textarea required placeholder="Description du dossier" maxLength={1500} value={description} onChange={e=>setDescription(e.target.value)}/>
 {['contract','offer'].includes(kind)&&<input aria-label="Montant RP" type="number" min="0" value={amount} onChange={e=>setAmount(e.target.value)}/>}
 {kind==='event'&&<input aria-label="Date de l’événement" required type="datetime-local" value={date} onChange={e=>setDate(e.target.value)}/>}
 {['membership','alliance','war'].includes(kind)&&<select required value={target} onChange={e=>setTarget(e.target.value)}><option value="">Groupe cible</option>{detail.records.filter(r=>r.kind==='realm'&&r.status==='active').map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select>}
 <button type="submit" className="btn" disabled={busy}>Créer le dossier</button>
 </form>
 <select aria-label="Filtre dossiers" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Tous les dossiers</option><option value="review">À valider</option>{Object.keys(catalog.kinds).map(k=><option key={k} value={k}>{preset.labels[k]}</option>)}</select>
 <div className="space-y-2 max-h-[440px] overflow-y-auto">{detail.records.filter(r=>filter==='all'||filter===r.kind||filter==='review'&&['pending','submitted'].includes(r.status)).map(r=><div key={r.id} className="rounded-lg border border-white/10 p-3"><div className="flex gap-3 justify-between"><strong>{r.title}</strong><span className="text-xs opacity-70">{fmt(r.status)}</span></div><p className="text-sm opacity-75">{preset.labels[r.kind]} · {r.details}</p>{r.proof&&<p className="mt-2 text-sm">Preuve : {r.proof}</p>}{r.amount>0&&<p className="text-sm">{r.amount} {form.currency}</p>}<p className="text-xs opacity-60 break-all">ID : {r.id}</p>{['pending','submitted'].includes(r.status)&&<div className="flex gap-2 mt-2"><button className="btn" disabled={busy} onClick={()=>run(()=>act({action:'review',id:r.id,approve:true}))}>Valider</button><button className="btn" disabled={busy} onClick={()=>run(()=>act({action:'review',id:r.id,approve:false}))}>Refuser</button></div>}</div>)}</div>
 <h4 className="font-bold">Registre des personnages</h4><div className="max-h-60 overflow-y-auto space-y-2">{detail.directory.map(p=><div className="border-b border-white/10 py-2 text-sm" key={p.id}>{p.name} · {p.job} · réputation {p.reputation} <span className="opacity-60">({p.id})</span></div>)}</div>
 <details><summary>Journal des opérations RP</summary>{detail.journal.map(j=><p className="text-xs mt-1" key={j.id}>{new Date(j.at).toLocaleString('fr-FR')} · {j.action} · {j.actor}</p>)}</details>
 <p className="text-sm opacity-75">Les joueurs utilisent <code>/rp-monde</code> sur Discord : personnage, métier, salaire, paiement, registre, contrats et commerce. Les actions RP ne modifient pas les sauvegardes des jeux.</p>
 </div>}</>}
 </>}
 </section>;
}
