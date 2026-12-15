import Shell from '../../components/Shell';
import {activeGuild} from '../../lib/dashboard-auth';
import {readDb,dbPath} from '../../lib/db';
import appStore from '../../lib/app-store.cjs';

export const dynamic = 'force-dynamic';
const paris = new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',month:'numeric',day:'numeric'});

export default async function AdventPage({searchParams}) {
  const query=await searchParams;
  let active;
  try { active=await activeGuild(); } catch {}
  const guildId=/^\d{15,22}$/.test(query.guildId||'')?query.guildId:active;
  const admin=Boolean(active&&active===guildId);
  const db=guildId?(admin?await readDb():await appStore.read(dbPath())):null;
  const guild=db?.guilds?.[guildId];
  const rewards=new Map();
  for(const item of guild?.shop||[]) {
    const reward=guild.dayzRewardItems?.[item.id];
    if(reward?.source==='avent' && !item.hidden && item.enabled!==false && item.deliveryMode==='dayz_restart') {
      const options=rewards.get(reward.tier)||[];
      options.push(item);
      rewards.set(reward.tier,options);
    }
  }
  const {month,day}=Object.fromEntries(paris.formatToParts(new Date())
    .map(part=>[part.type,Number(part.value)]));
  return <Shell>
    <section className="card mb-6">
      <h2 className="text-4xl font-black">Calendrier de l’Avent</h2>
      <p className="mt-2">Une case par jour du 1er au 24 décembre, à l’heure de Paris.</p>
      <p>Dans Discord, récupère le lot avec <code>/shop retirer</code> et les coordonnées de ton point de dépôt. Ton PSN doit être vérifié sur le serveur de l’article.</p>
      {admin&&<p>Fondateurs · Associez un article du shop à une case avec <code>/shop recompense</code>, source <code>avent</code> et numéro du jour.</p>}
    </section>
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6" aria-label="Les 24 cases de décembre">
      {Array.from({length:24},(_,index)=>{
        const date=index+1,open=month===12&&day>=date,items=rewards.get(date)||[];
        return <li key={date} className={open?'card border border-amber-300/50':'card opacity-70'}>
          <h3 className="font-bold"><span aria-hidden="true">🎁 </span>{date} décembre</h3>
          {!open?<p>Case fermée</p>:items.length?items.map(item=><p key={item.id} className="break-words">
            {item.name}<br/><code className="text-xs">ID {item.id}</code>
          </p>):<p>{guild?'Aucun lot publié':'Retrait dans Discord'}</p>}
        </li>;
      })}
    </ol>
  </Shell>;
}
