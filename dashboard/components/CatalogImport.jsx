'use client';
import {useEffect,useState} from 'react';
import rules from '../lib/catalog-import.cjs';
const names={ark:'ARK',dayz:'DayZ',palworld:'Palworld',conan:'Conan Exiles',aniimo:'Aniimo',arma:'Arma Reforger','7dtd':'7 Days to Die',rust:'Rust'};
function xmlRecipes(text){
 if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('DTD et entités XML interdites.');
 const xml=new DOMParser().parseFromString(text,'application/xml');
 if(xml.querySelector('parsererror')||xml.documentElement.tagName!=='recipes')throw Error('Fichier recipes.xml de jeu requis.');
 const items=new Map(),recipes=[],signatures=new Set();let skipped=0;
 const get=(id,kind)=>{if(!items.has(id))items.set(id,{id,name:id,kind,category:'Classes du serveur'});return items.get(id);};
 for(const recipe of Array.from(xml.documentElement.children)){
  if(recipe.localName!=='recipe')continue;
  const name=recipe.getAttribute('name'),output=Number(recipe.getAttribute('count')||'1'),station=recipe.getAttribute('craft_area')||'Inventaire';
  const parts=Array.from(recipe.children).filter(x=>x.localName==='ingredient').map(x=>({itemId:x.getAttribute('name'),amount:Number(x.getAttribute('count'))}));
  if(!name||name.length>150||!Number.isSafeInteger(output)||output<1||output>100000||!parts.length||parts.some(i=>!i.itemId||i.itemId.length>150||!Number.isSafeInteger(i.amount)||i.amount<1||i.amount>100000)){skipped++;continue;}
  const combined=new Map();for(const i of parts)combined.set(i.itemId,(combined.get(i.itemId)||0)+i.amount);
  const ingredients=[...combined].map(([itemId,amount])=>({itemId,amount}));
  if(ingredients.some(i=>i.amount>100000)){skipped++;continue;}
  const signature=JSON.stringify([name,output,station,ingredients.slice().sort((a,b)=>a.itemId.localeCompare(b.itemId))]);if(signatures.has(signature)){skipped++;continue;}signatures.add(signature);
  get(name,'item');ingredients.forEach(i=>get(i.itemId,'resource'));
  recipes.push({id:'xml-'+recipes.length,outputId:name,yield:output,station,ingredients,notes:'Base du fichier du serveur. Qualité, compétences, bonus et conditions non calculés.'});
 }
 return {data:{format:'cmd-catalog-v1',game:'7dtd',version:'recipes.xml fourni par le fondateur',items:[...items.values()],recipes},skipped};
}
export default function CatalogImport(){
 const [game,setGame]=useState('7dtd'),[data,setData]=useState(null),[error,setError]=useState(''),[info,setInfo]=useState(''),[list,setList]=useState([]),[guild,setGuild]=useState(''),[consent,setConsent]=useState(false),[publish,setPublish]=useState(false),[busy,setBusy]=useState(false);
 const api='/api/catalog-import';
 async function refresh(){try{const r=await fetch(api,{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error);setList(d.catalogs);setGuild(d.guildId);}catch(e){setError(e.message);}}
 useEffect(()=>{refresh();},[]);
 async function read(event){const f=event.target.files?.[0];event.target.value='';if(!f)return;setData(null);setError('');setInfo('');setConsent(false);try{
  if(f.size>3*1024*1024)throw Error('Fichier limité à 3 Mo.');
  const raw=await f.text();let input,skipped=0;if(f.name.toLowerCase().endsWith('.xml')){if(game!=='7dtd')throw Error('Import XML disponible pour 7 Days to Die.');({data:input,skipped}=xmlRecipes(raw));}else input=JSON.parse(raw);
  const valid=rules.validate(input,game);setData(input);setInfo(valid.items.length+' objets, '+valid.recipes.length+' recettes, '+valid.items.filter(i=>i.imageUrl).length+' images référencées. '+(skipped?skipped+' entrées XML invalides ou doublons écartés.':''));
 }catch(e){setError(e.message);}}
 async function action(payload){setError('');setBusy(true);try{const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),d=await r.json();if(!r.ok)throw Error(d.error);setInfo(payload.action==='import'?d.items+' objets et '+d.recipes+' recettes enregistrés.':'Publication actualisée.');setData(null);setConsent(false);await refresh();}catch(e){setError(e.message);}finally{setBusy(false);}}
 function sample(){const example={format:'cmd-catalog-v1',game,version:'Version du serveur',items:[{id:'exemple-matiere',name:'Exemple matière',kind:'resource',category:'Exemple'},{id:'exemple-produit',name:'Exemple produit',kind:'item',category:'Exemple'}],recipes:[{id:'exemple-recette',outputId:'exemple-produit',yield:1,station:'Inventaire',ingredients:[{itemId:'exemple-matiere',amount:2}]}]};const url=URL.createObjectURL(new Blob([JSON.stringify(example,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='cmd-'+game+'-catalog-example.json';a.click();URL.revokeObjectURL(url);}
 return <section className="card my-5"><h2 className="text-xl font-black">Catalogues d’objets et recettes du serveur</h2><p className="text-sm text-white/70 my-2">Importe les données que tu es autorisé à utiliser, notamment les variantes de mods. Elles seront stockées uniquement pour ton Discord. Chaque nouvel import remplace le catalogue personnalisé du jeu, sans modifier le catalogue intégré.</p>
 <label>Jeu<select className="input" value={game} onChange={e=>{setGame(e.target.value);setData(null);setConsent(false);setInfo('');setError('');}}>{Object.entries(names).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
 <div className="my-3 flex flex-wrap gap-2"><button type="button" className="btn bg-white/10" onClick={sample}>Modèle JSON</button></div><p className="text-sm text-white/70">JSON : objets avec id, nom, catégorie, liens HTTPS imageUrl et imageSourceUrl ; recettes avec outputId, yield, station et ingrédients avec itemId et amount. {game==='7dtd'&&'XML : choisis Data/Config/recipes.xml de ton installation. Les classes et les quantités de base sont importées, pas les images ni la traduction.'}</p>
 <label className="block my-3">Fichier du catalogue<input className="input" type="file" accept={game==='7dtd'?'.json,.xml':'.json'} onChange={read}/></label>
 {data&&<div className="border border-purple-500/30 rounded-xl p-3"><label className="flex items-start gap-2 my-2"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Je possède les droits nécessaires pour utiliser ces données et les images référencées.</label><label className="flex items-start gap-2 my-2"><input type="checkbox" checked={publish} onChange={e=>setPublish(e.target.checked)}/> Publier sur l’explorateur de ce Discord (accessible par lien public).</label><button className="btn btn-primary" type="button" disabled={!consent||busy} onClick={()=>action({action:'import',game,data,authorized:true,published:publish})}>Enregistrer le catalogue</button></div>}
 {info&&<p role="status" className="my-3 text-emerald-300">{info}</p>}{error&&<p role="alert" className="my-3 text-amber-300">{error}</p>}
 {list.map(row=><div key={row.game} className="border-t border-white/10 py-3"><b>{names[row.game]}</b> — {row.items} objets · {row.recipes} recettes<p className="text-sm">{row.version} · {row.published?'Publié':'Privé'}</p><div className="flex flex-wrap gap-3 mt-2"><button className="btn bg-white/10" disabled={busy} onClick={()=>action({action:'publication',game:row.game,published:!row.published})}>{row.published?'Retirer de la publication':'Publier'}</button>{row.published&&<a className="btn bg-white/10" href={'/explorer/'+row.game+'?view=items&guildId='+encodeURIComponent(guild)}>Ouvrir le catalogue</a>}</div></div>)}
 </section>;
}
