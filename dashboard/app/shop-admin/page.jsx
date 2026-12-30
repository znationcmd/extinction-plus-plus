import {cookies} from 'next/headers';
import {session} from '../../lib/mod-auth';
import appStore from '../../lib/app-store.cjs';
import {dbPath} from '../../lib/db';
import access from '../../lib/admin-shop.cjs';
import {publicShop,publicDayzScope} from '../../lib/public-shop';
import CmdShopGrid from '../../components/CmdShopGrid';

export const dynamic='force-dynamic';
export const revalidate=0;
export default async function StaffShop({searchParams}){
 const query=await searchParams;
 const g=typeof query.guildId==='string'?query.guildId:(await cookies()).get('extinction_guild')?.value;
 const valid=/^\d{15,22}$/.test(g||'');
 const login='/api/mod-auth/login?next=shop-admin&guildId='+encodeURIComponent(valid?g:'');
 const notice=(message,connect=false)=><main className="min-h-screen p-5 grid place-items-center"><div className="card max-w-lg space-y-4"><h1 className="text-3xl font-black">Shop staff · Extinction++ RSS</h1><p>{message}</p>{connect&&<a className="btn btn-primary block text-center" href={login}>Connexion Discord</a>}<p className="text-sm text-white/70">Dans ton Discord, utilise /shop-admin catalogue. Le propriétaire ou un administrateur choisit les rôles autorisés avec /shop-admin autoriser.</p><a className="underline" href={valid?'/shop?guildId='+g:'/shop'}>Retour au shop joueurs</a></div></main>;
 if(!valid)return notice('Ouvre le shop depuis ton Discord pour sélectionner la bonne communauté.');
 let s;try{s=await session();}catch(e){return notice('Connecte-toi avec Discord pour vérifier ton rôle staff.',true);}
 try{
  // Resolve current membership directly, without the general dashboard permissions or its cache.
  const response=await fetch('https://discord.com/api/v10/users/@me/guilds/'+g+'/member',{headers:{Authorization:'Bearer '+s.token},cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(response.status===401)return notice('Connexion Discord expirée. Reconnecte-toi.',true);
  if(response.status===403||response.status===404)return notice('Tu ne fais pas partie de ce Discord ou ton accès est refusé.');
  if(!response.ok)return notice('Discord est temporairement indisponible. Réessaie dans un instant.');
  const member=await response.json(),db=await appStore.read(dbPath());
  if(!access.accessRole(db,g,member.roles))return notice('Accès réservé aux rôles autorisés par ce Discord. Demande à ton fondateur de configurer le shop staff.');
  const [all,selection]=await Promise.all([publicShop(g),publicDayzScope(g)]);
  const items=all.filter(i=>i.cmdCatalog).map(access.zeroPrice).map(i=>i.className==='DigitalCodeLock'&&String(i.map).toLowerCase()==='sakhal'&&!i.hidden&&i.enabled!==false?{...i,available:true,reason:'Test staff : commande gratuite en attente de livraison vérifiée'}:i);
  items.sort((a,b)=>String(a.category||'').localeCompare(String(b.category||''),'fr')||String(a.name||'').localeCompare(String(b.name||''),'fr'));
  return <main className="max-w-6xl mx-auto p-4 md:p-8 space-y-5"><header className="card space-y-3"><h1 className="text-3xl font-black">Shop administrateur · 0 €</h1><p className="text-green-300 font-bold">Accès staff vérifié</p><p>Choisis ton serveur, ta carte et ton article. Aucun débit de banque. Ton rôle sera à nouveau contrôlé lors de la confirmation du panier.</p><a href={'/shop?guildId='+g} className="btn bg-white/10 inline-block">Shop joueurs</a></header><CmdShopGrid items={items} selection={selection} guildId={g} staff/></main>;
 }catch{return notice('Impossible de vérifier ton accès au shop staff. Réessaie dans un instant.');}
}
