import ModuleEditor from '../../components/ModuleEditor';
import Shell from '../../components/Shell';
import { readPageDb as readDb } from '../../lib/db';

export default async function Page() {
  const db = (await readDb());
  const items = Array.isArray(db.alarms) ? db.alarms : [];

  return (
    <Shell>
      <h2 className="mb-6 text-4xl font-black">Alarmes de base</h2>

      <div className="card mb-6">
        <p className="text-white/70">Alertes Discord à l’entrée d’un joueur non autorisé dans une zone. Active les logs automatiques dans Serveurs. La détection dépend des positions présentes dans les logs DayZ.</p>
        <div className="mt-4 rounded-2xl bg-black/40 p-4 font-mono text-sm">/alarme creer serveur: Sakhal nom: Base x: 5000 z: 5000 rayon: 100</div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <div key={item.id || item.name || JSON.stringify(item)} className="card">
            <h3 className="text-xl font-black">{item.title || item.name || item.player || item.itemName || item.label || 'Entrée'}</h3>
            <div className="mt-3 space-y-1 text-white/70">
              <p>Serveur : {item.serverId || '—'}</p>
<p>Nom : {item.name || '—'}</p>
<p>X : {item.x || '—'}</p>
<p>Z : {item.z || '—'}</p>
<p>Rayon : {item.radius || '—'}</p>
              {item.createdAt && <p>Date : {item.createdAt}</p>}
              {item.status && <p>Statut : {item.status}</p>}
            </div>
          </div>
        ))}

        {!items.length && (
          <div className="card md:col-span-2 xl:col-span-3">
            <p>Aucune donnée pour le moment.</p>
            <p className="mt-2 text-white/60">Configure le module depuis Discord ou depuis Config propriétaires.</p>
          </div>
        )}
      </div>
    <ModuleEditor endpoint="/api/alarms" fields={[{name:"recipientUserId",label:"ID Discord du membre destinataire des MP"},{"name": "name", "label": "Nom", "required": true}, {"name": "game", "label": "Jeu"}, {"name": "serverId", "label": "Serveur (ID ou nom)"}, {"name":"autoBan","label":"Ajouter les intrus au fichier ban.txt configuré (chargement par le jeu requis)","type":"boolean"},{"name":"allowed","label":"Joueurs autorisés (UID ou pseudos, séparés par des virgules)","type":"strings"}, {"name": "enabled", "label": "Activé", "type": "boolean"}, {"name": "x", "label": "Position X", "type": "number"}, {"name": "z", "label": "Position Z", "type": "number"}, {"name": "radius", "label": "Rayon", "type": "number"}]} /></Shell>
  );
}
