import {session,sameOrigin} from '../../../../lib/mod-auth';
import appStore from '../../../../lib/app-store.cjs';
import {dbPath} from '../../../../lib/db';
import engine from '../../../../lib/dayz-checkout.cjs';
export const dynamic='force-dynamic';
const respond=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req){
 try{
  sameOrigin(req);
  if(!req.headers.get('content-type')?.includes('application/json'))return respond({error:'JSON requis.'},415);
  if(Number(req.headers.get('content-length')||0)>4096)return respond({error:'Requête trop volumineuse.'},413);
  const reader=req.body?.getReader();let size=0;const chunks=[];if(reader)while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>4096){await reader.cancel();return respond({error:'Requête trop volumineuse.'},413);}chunks.push(Buffer.from(r.value));}
  const b=JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if(!b||typeof b!=='object'||Array.isArray(b)||!/^\d{15,22}$/.test(b.guildId||'')||typeof b.staff!=='boolean')return respond({error:'Discord ou type de commande invalide.'},400);
  const s=await session(),u=String(s.userId||s.user?.id||'');
  if(!/^\d{15,22}$/.test(u))return respond({error:'Reconnecte-toi avec Discord.'},401);
  const memberResponse=await fetch('https://discord.com/api/v10/users/@me/guilds/'+b.guildId+'/member',{headers:{Authorization:'Bearer '+s.token},cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(memberResponse.status===401)return respond({error:'Connexion Discord expirée.'},401);
  if([403,404].includes(memberResponse.status))return respond({error:'Tu dois être membre de ce Discord.'},403);
  if(!memberResponse.ok)return respond({error:'Discord temporairement indisponible. Réessaie sans modifier la commande.'},503);
  const member=await memberResponse.json();
  if(member.user?.id&&member.user.id!==u||!Array.isArray(member.roles))return respond({error:'Identité Discord non vérifiée.'},403);
  const result=await appStore.transact(dbPath(),db=>{
   const args={guildId:b.guildId,userId:u,roles:member.roles,staff:b.staff,expectedTotal:b.expectedTotal,expectedServer:b.serverId,expectedMapId:b.mapId,position:b.position,requestId:b.requestId};
   return Array.isArray(b.lines)?{cart:engine.checkoutCart(db,{...args,lines:b.lines})}:{order:engine.checkout(db,{...args,itemId:b.itemId,quantity:b.quantity,source:'web'})};
  });
  return respond(result);
 }catch(e){
  const status=Number.isInteger(e.status)?e.status:e.name==='SyntaxError'?400:e.name==='TimeoutError'||/database|postgres|stockage|timeout|fetch failed/i.test(e.message||'')?503:400;
  return respond({error:status>=500?'Service momentanément indisponible. Réessaie avec la même commande.':String(e.message||'Commande refusée.').slice(0,300)},status);
 }
}
