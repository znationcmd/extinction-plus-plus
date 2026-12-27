'use client';
import {useMemo,useState} from 'react';
import ShopPosition from './ShopPosition';
const price = n=>new Intl.NumberFormat('fr-FR').format(n)+' €';
const perPage=24;
function Picture({item}){const [broken,setBroken]=useState(false);return <div className="flex h-32 items-center justify-center rounded-xl bg-black/30">{item.imageUrl&&!broken?<img loading="lazy" src={item.imageUrl} alt={item.name} className="max-h-28 max-w-full object-contain" onError={()=>setBroken(true)}/>:<span className="text-sm text-white/60">Image indisponible</span>}</div>;}
export default function CmdShopGrid({items}){
 const maps=[...new Set(items.map(i=>i.map))];const [map,setMap]=useState(maps[0]||''),[cat,setCat]=useState(''),[type,setType]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(0),[onlyReady,setOnlyReady]=useState(false),[copied,setCopied]=useState('');
 const categories=[...new Set(items.map(i=>i.category))];
 const types=[...new Set(items.filter(i=>!cat||i.category===cat).map(i=>i.type))];
 const filtered=useMemo(()=>items.filter(i=>(!map||i.map===map)&&(!cat||i.category===cat)&&(!type||i.type===type)&&(!onlyReady||i.available)&&[i.name,i.className,i.type].join(' ').toLowerCase().includes(query.trim().toLowerCase())),[items,map,cat,type,query,onlyReady]);
 const pages=Math.max(1,Math.ceil(filtered.length/perPage)),current=Math.min(page,pages-1);
 return <section className="space-y-4 mb-8">
  <div className="card space-y-3"><h3 className="text-2xl font-black">Sakhal &amp; Nasdara</h3><p className="text-white/70">Prix en euros du jeu · Livraison au sol au prochain redémarrage lancé par le bot, après validation. Aucun achat possible pour les articles en attente.</p>
   <div className="flex gap-2 flex-wrap">{maps.map(m=><button type="button" key={m} className={'btn '+(map===m?'btn-primary':'bg-white/10')} onClick={()=>{setMap(m);setPage(0);}}>{m}</button>)}</div>
   <div className="grid gap-3 md:grid-cols-3"><label>Catégorie<select className="input mt-2" value={cat} onChange={e=>{setCat(e.target.value);setType('');setPage(0);}}><option value="">Toutes</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Type<select className="input mt-2" value={type} onChange={e=>{setType(e.target.value);setPage(0);}}><option value="">Tous</option>{types.map(t=><option key={t}>{t}</option>)}</select></label><label>Rechercher<input className="input mt-2" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="Ex. clous"/></label></div>
   <label className="flex items-center gap-2"><input type="checkbox" checked={onlyReady} onChange={e=>{setOnlyReady(e.target.checked);setPage(0);}}/> Uniquement achetables</label>
   <p>{filtered.length} articles / variantes · {filtered.filter(i=>i.available).length} achetables</p>
  </div>
  <div className="grid gap-3 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
  {filtered.slice(current*perPage,(current+1)*perPage).map(item=><article key={item.id} className="card space-y-2 min-w-0">
   <Picture item={item}/><p className="text-xs text-white/60">{item.type}</p><h4 className="font-bold break-words">{item.name}</h4><p className="font-black text-xl text-amber-400">{price(item.price)}</p><p className={'text-sm '+(item.available?'text-green-400':'text-amber-300')}>{item.available?'Disponible':item.reason||'En attente'}</p>
   {item.sourceUrl&&<a href={item.sourceUrl} target="_blank" rel="noreferrer" className="text-xs underline">Fiche objet DayZ</a>}
   {item.available&&<><button type="button" className="btn btn-primary w-full" onClick={async()=>{const cmd='/shop buy id:'+item.id;try{await navigator.clipboard.writeText(cmd);setCopied(item.id);}catch{setCopied(item.id);}}}>Acheter via Discord</button>{copied===item.id&&<code className="block text-xs break-all">/shop buy id:{item.id}</code>}{item.positionMap&&<ShopPosition item={item}/>}</>}
  </article>)}
  </div>
  {!filtered.length&&<p className="card">Aucun article ne correspond à la recherche.</p>}
  <div className="flex items-center justify-center gap-3"><button className="btn bg-white/10" disabled={!current} onClick={()=>setPage(current-1)}>Précédent</button><span>{current+1} / {pages}</span><button className="btn bg-white/10" disabled={current+1>=pages} onClick={()=>setPage(current+1)}>Suivant</button></div>
  <p className="text-xs text-white/60">Images de référence : ZIPANG DayZ Wiki (non officiel). Les variantes correspondent aux classes de la Central Economy ; le loot personnalisé des serveurs peut différer.</p>
 </section>;
}
