import {activeGuild,guarded} from '../../../lib/dashboard-auth';
import {session,discord} from '../../../lib/mod-auth';
import {readDb,writeDb} from '../../../lib/db';
import scope from '../../../lib/dayz-scope.cjs';
async function owner(id){
 const sess=await session(),guilds=await discord('/users/@me/guilds',sess.token),g=guilds.find(x=>String(x.id)===id);
 if(!g)return false;
 if(g.owner===true)return true;
 // A founder role is accepted only with administrator permission and verified membership in THIS Discord.
 try{
  if(!(BigInt(g.permissions||0)&8n))return false;
  const token=String(process.env.DISCORD_TOKEN||'').replace(/^Bot\s+/i,'').trim(),uid=String(sess.userId||'');
  if(!token||!/^\d{15,22}$/.test(uid))return false;
  const headers={Authorization:'Bot '+token},options={headers,signal:AbortSignal.timeout(8000),cache:'no-store'};
  const [m,r]=await Promise.all([fetch('https://discord.com/api/v10/guilds/'+id+'/members/'+uid,options),fetch('https://discord.com/api/v10/guilds/'+id+'/roles',options)]);
  if(!m.ok||!r.ok)return false;
  const member=await m.json(),roles=await r.json();return roles.some(role=>role.id!==id&&member.roles?.includes(role.id)&&String(role.name).normalize('NFKC').trim().toLowerCase()==='fondateur');
 }catch{return false;}
}
function payload(db,id,allowed){const rows=scope.servers(db,id),saved=scope.configured(db,id);return {guildId:id,canEdit:allowed,configured:saved!==null,selection:saved||scope.infer(rows),known:scope.infer(rows).mapsByPlatform,excludedCount:saved?rows.filter(s=>!scope.allowed(saved,s)).length:0};}
export const GET=guarded(async()=>{const id=await activeGuild(),db=await readDb();return Response.json(payload(db,id,await owner(id)));});
export const POST=guarded(async req=>{const id=await activeGuild();if(!await owner(id))throw Object.assign(Error('Réservé au propriétaire de ce Discord ou à son rôle Fondateur administrateur vérifié.'),{status:403});const b=await req.json(),selection=scope.normalize(b.selection),db=await readDb();db.guilds[id]||={id,shop:[],servers:[]};db.guilds[id].dayzScope=selection;await writeDb(db);return Response.json(payload(db,id,true));});
