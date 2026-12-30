import scope from '../../lib/dayz-scope.cjs';
import VehicleCE from '../../components/VehicleCE';
import CmdShopGrid from '../../components/CmdShopGrid';
import DayZShopCatalog from '../../components/DayZShopCatalog';
import catalog from '../../lib/dayz-shop-catalog.cjs';
import {readDb,dbPath} from '../../lib/db';
import appStore from '../../lib/app-store.cjs';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import games from '../../lib/games.cjs';
import ShopPosition from '../../components/ShopPosition';
import ModuleEditor from '../../components/ModuleEditor';
import Shell from '../../components/Shell';
import { publicShop, publicDayzScope } from '../../lib/public-shop';
import {activeGuild} from '../../lib/dashboard-auth';
import {session,discord} from '../../lib/mod-auth';
import staffAccess from '../../lib/admin-shop.cjs';
export const dynamic='force-dynamic';

function shopServer(server) {
  try {
    const game=games.normalize(server.game,server.platform);
    if (!['dayz_ps','dayz_pc','dayz_xbox'].includes(game)) return null;
    return {id:server.id,name:server.name||server.id,game,map:server.map};
  } catch {
    return null;
  }
}

export default async function Shop({searchParams}) {
  const query=await searchParams;let admin=false,id=query.guildId||(await cookies()).get('extinction_guild')?.value||process.env.GUILD_ID;
  let auth;try{auth=await session();}catch{}if(!auth?.token)redirect('/api/mod-auth/login?next=shop'+(id?'&guildId='+encodeURIComponent(id):''));
  const memberships=await discord('/users/@me/guilds',auth.token);const state=await appStore.read(dbPath());const eligible=memberships.filter(g=>state.guilds?.[g.id]);if(!eligible.some(g=>g.id===id))id=eligible.length===1?eligible[0].id:null;
  if(!id)return <Shell><h2 className="text-3xl font-black mb-5">Choisir ton Discord</h2>{eligible.map(g=><a key={g.id} className="btn block mb-3" href={'/shop?guildId='+encodeURIComponent(g.id)}>{g.name}</a>)}{!eligible.length&&<p>Aucun de tes Discord ne dispose du Shop Extinction++ RSS.</p>}</Shell>;
  try{const active=await activeGuild();admin=active===id;}catch{}
  const [shops,selection]=await Promise.all([publicShop(id),publicDayzScope(id)]);
  const db=admin?await readDb():null;
  let staffVisible=false,identity=null;try{identity=await discord('/users/@me',auth.token);}catch{}
  if(/^\d{15,22}$/.test(id||'')){try{const member=await discord('/users/@me/guilds/'+id+'/member',auth.token);staffVisible=Boolean(staffAccess.accessRole(state,id,member.roles));}catch(e){console.warn('STAFF SHOP verification '+e.message);}}

  const servers=admin?[...new Map([
    ...(db.guilds?.[id]?.servers||[]), ...(db.connectedServers||[]).filter(server=>server.guildId===id)
  ].filter(server=>server.id&&(!server.guildId||server.guildId===id)&&scope.allowed(selection,server))
    .map(shopServer).filter(Boolean).map(server=>[server.id,server])).values()]:[];
  shops.sort((a,b)=>(a.category||'').localeCompare(b.category||'','fr')||(a.type||'').localeCompare(b.type||'','fr')||String(a.name||'').localeCompare(String(b.name||''),'fr'));

  return (
    <Shell>
      <h2 className="mb-6 text-4xl font-black">{shops.some(i=>i.cmdCatalog)?"SHOP CMD EXTINCTION — DAYZ":"Shop"}</h2>
      <div className="mb-4 flex flex-wrap items-center gap-3"><span>Discord : {identity?.global_name||identity?.username||'session connectée'}</span><a className="btn" href={'/api/mod-auth/login?next=shop&prompt=consent'+(id?'&guildId='+encodeURIComponent(id):'')}>Changer de compte Discord</a></div>
      <div className="mb-4"><strong>Discord : {eligible.find(g=>g.id===id)?.name}</strong><div className="flex flex-wrap gap-2 mt-2">{eligible.filter(g=>g.id!==id).map(g=><a key={g.id} className="btn" href={'/shop?guildId='+encodeURIComponent(g.id)}>{g.name}</a>)}</div></div>
      {staffVisible&&<a className="btn btn-primary mb-5 inline-block" href={'/shop-admin?guildId='+encodeURIComponent(id)}>🛡️ Shop STAFF — 0 €</a>}
      {(shops.some(i=>i.cmdCatalog)||selection?.platforms?.length>0)&&<CmdShopGrid items={shops.filter(i=>i.cmdCatalog)} selection={selection} guildId={id}/>}
      {(!shops.some(i=>i.cmdCatalog)||shops.some(i=>!i.cmdCatalog))&&<div className="card mb-6">
        <h3 className="text-2xl font-black">Shop par serveur / map</h3>
        <p className="mt-2 text-white/70">Créer un item : /shop create jeu: DayZ serveur: MonServeur map: Sakhal name: Kit prix: 100</p>
        <p className="mt-2 text-white/70">Acheter : /shop buy id: ID x: 5000 z: 5000</p>
      </div>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shops.filter(i=>!i.cmdCatalog).map(i => (
          <div className="card" key={i.id || i.name}>
            <h3 className="text-2xl font-black">{i.name}</h3>
            <p>{scope.PLATFORMS[i.game]||i.game||'Jeu'} — {i.server || i.serverId || 'Serveur'} — {i.map || 'Map'}</p>
            <p>Prix : {i.price || 0}</p>
            <p>{i.category || 'Sans catégorie'}{i.type ? ' · '+i.type : ''}</p>
            <p>ID : {i.id || '—'}</p>{(['dayz_restart','bridge_restart'].includes(i.deliveryMode)||i.deliveryMode==='manual'&&i.positionMap)&&<ShopPosition item={i}/>}
          </div>
        ))}
        {!shops.length && <div className="card md:col-span-2 xl:col-span-3">Aucun item. Utilise /shop create.</div>}
      </div>
    {admin&&<section className="card my-5 space-y-3"><h3 className="text-2xl font-black">Shop staff — 0 €</h3><p>Dans Discord, le propriétaire ou un administrateur sélectionne chaque rôle autorisé avec <code>/shop-admin autoriser</code> (Admin, Superviseur, Fondateur…). Retire un rôle avec <code>/shop-admin retirer-role</code>. Les réglages sont indépendants pour chaque Discord.</p></section>}
    {admin&&<VehicleCE items={shops.filter(i=>i.cmdVehicle)}/>}
    {admin&&<DayZShopCatalog items={catalog.items} servers={servers} selection={selection} sourceCommit={catalog.sourceCommit}/>}
    {admin&&<ModuleEditor endpoint="/api/shop" dayzSelection={selection} serverOptions={servers} fields={[{"name": "name", "label": "Nom", "required": true}, {"name": "game", "label": "Jeu"}, {"name": "serverId", "label": "Serveur (ID ou nom)"}, {"name": "enabled", "label": "Activé", "type": "boolean"}, {"name": "server", "label": "Nom du serveur"}, {"name": "map", "label": "Carte"}, {"name": "price", "label": "Prix banque", "type": "integer"}, {"name":"cmdPricePending","label":"Prix proposé : en attente de validation (décocher après vérification)","type":"boolean"},{"name":"vehicleRestockSeconds","label":"Véhicule CE : délai de réapparition (secondes)","type":"integer"},{"name":"vehicleRespawn","label":"Véhicule CE : respawn au point fixe","type":"boolean"}, {"name": "category", "label": "Catégorie"},{"name":"type","label":"Type d’objet"}, {"name":"deliveryMode","label":"Méthode de livraison","options":{"bridge_restart":"ARK : adaptateur au sol / redémarrage installé","dayz_vehicle_ce":"Véhicule DayZ — Central Economy (test requis)","dayz_restart":"DayZ PC / Xbox / PlayStation : position au redémarrage","manual":"Staff (tous jeux)","rcon":"RCON ARK","cftools":"DayZ PC via CFTools + GameLabs installé","bridge":"Adaptateur de jeu installé"}},{name:'kitItems',label:'Kit : JSON (ex. [{"className":"BandageDressing","quantity":2}])'},{"name":"className","label":"Classe de l’objet pour l’adaptateur"},{"name":"quantity","label":"Quantité pour l’adaptateur","type":"integer"},{"name": "blueprint", "label": "Blueprint ou ID ARK"}, {"name": "hidden", "label": "Masqué", "type": "boolean"}]} />}</Shell>
  );
}
