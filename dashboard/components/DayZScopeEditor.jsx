'use client';
import {useEffect,useState} from 'react';
import scope from '../lib/dayz-scope.cjs';
const blank={version:1,platforms:[],mapsByPlatform:{}};
export default function DayZScopeEditor({onSaved}){
 const [data,setData]=useState(null),[draft,setDraft]=useState(blank),[query,setQuery]=useState({}),[custom,setCustom]=useState({}),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function load(){try{const r=await fetch('/api/dayz-scope',{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error||'Configuration indisponible.');setData(d);setDraft(d.selection);onSaved?.(d.configured?d.selection:null);}catch(e){setMessage(e.message);}}
 useEffect(()=>{load();},[]);
 function toggle(p){setDraft(d=>({...d,platforms:d.platforms.includes(p)?d.platforms.filter(k=>k!==p):scope.KEYS.filter(k=>k===p||d.platforms.includes(k)),mapsByPlatform:{...d.mapsByPlatform,[p]:d.mapsByPlatform[p]||data?.known?.[p]||[]}}));}
 function assign(p,maps){setDraft(d=>({...d,mapsByPlatform:{...d.mapsByPlatform,[p]:scope.distinct(maps)}}));}
 function add(p){const n=scope.mapName(custom[p]);if(!n){setMessage('Nom de carte invalide.');return;}assign(p,[...(draft.mapsByPlatform[p]||[]),n]);setCustom(s=>({...s,[p]:''}));setMessage('Carte ajoutée à ta sélection. Enregistre pour l’appliquer.');}
 async function save(){setBusy(true);setMessage('');try{const selection=scope.normalize(draft),r=await fetch('/api/dayz-scope',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({guildId:data.guildId,selection})}),d=await r.json();if(!r.ok)throw Error(d.error||'Enregistrement impossible.');setData(d);setDraft(d.selection);onSaved?.(d.selection);setMessage('Configuration enregistrée pour ce Discord.');}catch(e){setMessage(e.message);}finally{setBusy(false);}}
 const selected=draft.platforms.reduce((n,p)=>n+(draft.mapsByPlatform[p]?.length||0),0),valid=draft.platforms.length>0&&draft.platforms.every(p=>draft.mapsByPlatform[p]?.length);
 return <section id="dayz-platforms" className="card mb-6 space-y-4">
  <div className="flex items-start justify-between flex-wrap gap-2"><div><h3 className="text-2xl font-black">Plateformes et cartes DayZ</h3><p className="text-sm text-white/60 mt-1">Choisis les plateformes et les cartes visibles sur ce Discord uniquement.</p></div><a href="/select-discord" className="btn bg-white/10">Changer de Discord</a></div>
  {!data?<p>{message||'Chargement de la configuration…'} <button className="underline" onClick={load}>Réessayer</button></p>:<>
   {!data.configured&&<p className="text-sm text-amber-200">Aucun filtre enregistré. Les serveurs connus sont présélectionnés ; enregistre tes choix pour les appliquer.</p>}
   {!data.canEdit&&<p className="text-sm text-amber-200">Lecture seule : seul le propriétaire ou un Fondateur administrateur vérifié de ce Discord peut modifier les choix.</p>}
   <div className="grid gap-2 sm:grid-cols-3">{scope.KEYS.map(p=><button type="button" key={p} disabled={!data.canEdit||busy} aria-pressed={draft.platforms.includes(p)} className={'btn '+(draft.platforms.includes(p)?'btn-primary':'bg-white/10')} onClick={()=>toggle(p)}>{draft.platforms.includes(p)?'✓ ':''}{scope.PLATFORMS[p]}</button>)}</div>
   {draft.platforms.map(p=>{const current=draft.mapsByPlatform[p]||[],available=scope.catalog(p,[...(data.known?.[p]||[]),...current]),q=scope.key(query[p]),rows=available.filter(n=>!q||scope.key(n).includes(q));return <fieldset key={p} className="rounded-xl border border-white/20 p-3 space-y-3"><legend className="px-2 font-bold">{scope.PLATFORMS[p]} — {current.length} carte(s)</legend>
    {p!=='dayz_pc'&&<p className="text-xs text-white/60">Cartes officielles et cartes de tes serveurs. Les terrains moddés Steam ne sont pas automatiquement compatibles console.</p>}
    <div className="flex flex-wrap gap-2"><button type="button" className="btn bg-white/10" disabled={!data.canEdit||busy} onClick={()=>assign(p,available)}>Tout sélectionner</button><button type="button" className="btn bg-white/10" disabled={!data.canEdit||busy} onClick={()=>assign(p,[])}>Tout désélectionner</button></div>
    <input type="search" className="input" placeholder="Rechercher une carte" aria-label={'Rechercher une carte '+scope.PLATFORMS[p]} value={query[p]||''} onChange={e=>setQuery(s=>({...s,[p]:e.target.value}))}/>
    <div className="grid sm:grid-cols-2 gap-2 max-h-72 overflow-auto">{rows.map(n=><label key={scope.mapKey(n)} className="rounded-lg border border-white/10 bg-black/20 p-2 flex items-center gap-2"><input type="checkbox" disabled={!data.canEdit||busy} checked={current.some(m=>scope.mapKey(m)===scope.mapKey(n))} onChange={e=>assign(p,e.target.checked?[...current,n]:current.filter(m=>scope.mapKey(m)!==scope.mapKey(n)))}/><span>{n}</span></label>)}</div>
    {!rows.length&&<p className="text-sm text-white/60">Aucune carte correspondante.</p>}
    <div className="flex gap-2 flex-wrap"><input className="input flex-1 min-w-[150px]" maxLength={100} disabled={!data.canEdit||busy} placeholder="Nom d’une autre carte" aria-label={'Ajouter une carte '+scope.PLATFORMS[p]} value={custom[p]||''} onChange={e=>setCustom(s=>({...s,[p]:e.target.value}))}/><button type="button" className="btn bg-white/10" disabled={!data.canEdit||busy||!custom[p]?.trim()} onClick={()=>add(p)}>+ Ajouter</button></div>
   </fieldset>;})}
   <p className="text-sm text-white/70">{draft.platforms.length} plateforme(s) · {selected} carte(s). Masquer une carte ne supprime ni son serveur, ni ses données ou commandes déjà enregistrées.</p>
   <div className="flex flex-wrap gap-2"><button className="btn btn-primary" type="button" disabled={!data.canEdit||busy||!valid} onClick={save}>{busy?'Enregistrement…':'Enregistrer les plateformes et cartes'}</button>{data.configured&&<a href={'/shop?guildId='+data.guildId} className="btn bg-white/10">Voir le shop de ce Discord</a>}{data.configured&&<a href={'/public?guildId='+data.guildId} className="btn bg-white/10">Cartes publiques du Discord</a>}</div>
  </>}
  {message&&data&&<p role="status">{message}</p>}
 </section>;
}
