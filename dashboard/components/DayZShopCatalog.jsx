'use client';

import scope from '../lib/dayz-scope.cjs';
import {useMemo,useState} from 'react';

const pageSize = 24;
export default function DayZShopCatalog({items,servers,sourceCommit,selection}) {
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('');
  const [type,setType] = useState('');
  const [map,setMap] = useState('');
  const [page,setPage] = useState(0);
  const [selected,setSelected] = useState(null);
  const [serverId,setServerId] = useState('');
  const [price,setPrice] = useState('');
  const [notice,setNotice] = useState('');
  const [saving,setSaving] = useState(false);
  const filtered = useMemo(() => items.filter(item =>
    (!category || item.category === category) && (!type || item.type === type)
    && (!map || item.maps.includes(map)) && item.name.toLowerCase().includes(query.trim().toLowerCase())
  ), [items,category,type,map,query]);
  const types = [...new Set(items.filter(item => !category || item.category === category).map(item => item.type))].sort();
  const totalPages = Math.max(1,Math.ceil(filtered.length / pageSize));
  const options = (values) => values.map(value => <option key={value} value={value}>{value}</option>);

  async function addItem(event) {
    event.preventDefault();
    const server = servers.find(entry => entry.id === serverId);
    if (!selected || !server || price === '' || !Number.isSafeInteger(Number(price)) || Number(price) < 0) return;
    setSaving(true);
    setNotice('');
    try {
      const response = await fetch('/api/shop', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          name:selected.name, className:selected.name, category:selected.category, type:selected.type,
          price:Number(price), game:server.game, serverId:server.id, server:server.name,
          map:server.map || '', quantity:1, hidden:true
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Ajout impossible.');
      setNotice(selected.name + ' ajouté aux articles masqués. Configure sa livraison avant publication.');
      setSelected(null);
      setPrice('');
      window.dispatchEvent(new Event('shop-catalog-added'));
    } catch (error) {
      setNotice(error.message);
    } finally {
      setSaving(false);
    }
  }

  return <section className="card my-6 space-y-4">
    <h3 className="text-2xl font-black">Catalogue DayZ</h3>
    <div className="grid gap-3 md:grid-cols-4">
      <label>Classe<input className="input mt-2" value={query} onChange={event=>{setQuery(event.target.value);setPage(0);}} /></label>
      <label>Catégorie<select className="input mt-2" value={category} onChange={event=>{setCategory(event.target.value);setType('');setPage(0);}}><option value="">Toutes</option>{options([...new Set(items.map(item=>item.category))])}</select></label>
      <label>Type<select className="input mt-2" value={type} onChange={event=>{setType(event.target.value);setPage(0);}}><option value="">Tous</option>{options(types)}</select></label>
      <label>Carte<select className="input mt-2" value={map} onChange={event=>{setMap(event.target.value);setPage(0);}}><option value="">Toutes</option>{options(selection?scope.distinct(selection.platforms.flatMap(p=>selection.mapsByPlatform[p]||[])).filter(n=>items.some(i=>i.maps.some(m=>scope.mapKey(m)===scope.mapKey(n)))):scope.OFFICIAL)}</select></label>
    </div>
    <p>{filtered.length} classes · <a className="underline" href={"https://github.com/BohemiaInteractive/DayZ-Central-Economy/tree/"+sourceCommit}>Central Economy de Bohemia Interactive</a></p>
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {filtered.slice(page * pageSize,(page+1) * pageSize).map(item=><li key={item.name} className="rounded-xl bg-black/25 p-3">
        <p className="break-all font-bold">{item.name}</p>
        <p className="text-sm">{item.category} · {item.type}</p>
        <p className="text-sm text-white/60">{item.maps.join(', ')}{item.nominal===0?' · nominal 0':''}</p>
        <button type="button" className="btn mt-2 bg-white/10" disabled={!servers.length || saving}
          onClick={()=>{setSelected(item);setPrice('');setNotice('');}}>Choisir</button>
      </li>)}
    </ul>
    <div className="flex items-center gap-3">
      <button type="button" className="btn bg-white/10" disabled={page===0} onClick={()=>setPage(page-1)}>Précédent</button>
      <span>{page+1} / {totalPages}</span>
      <button type="button" className="btn bg-white/10" disabled={page+1>=totalPages} onClick={()=>setPage(page+1)}>Suivant</button>
    </div>
    {!servers.length&&<p>Associe un serveur DayZ à ce Discord pour ajouter un article.</p>}
    {selected&&<form onSubmit={addItem} className="space-y-3 rounded-xl border border-white/20 p-4">
      <h4 className="font-bold">{selected.name}</h4>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Serveur<select required className="input mt-2" value={serverId} onChange={event=>setServerId(event.target.value)}>
          <option value="">Choisir</option>{servers.map(server=><option key={server.id} value={server.id}>{server.name}</option>)}
        </select></label>
        <label>Prix en crédits<input required className="input mt-2" type="number" min="0" step="1" value={price} onChange={event=>setPrice(event.target.value)} /></label>
      </div>
      <button className="btn btn-primary" disabled={saving}>Ajouter aux articles masqués</button>
    </form>}
    <p role="status">{notice}</p>
  </section>;
}
