import {session,sameOrigin} from '../../../../lib/mod-auth';
import {ownerAccess} from '../../owner-config/route';
import appStore from '../../../../lib/app-store.cjs';
import {dbPath} from '../../../../lib/db';
import catalog from '../../../../lib/cmd-shop.cjs';
import scope from '../../../../lib/dayz-scope.cjs';
export const dynamic='force-dynamic';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function auth(guildId){
 if(typeof guildId!=='string'||!/^\d{15,22}$/.test(guildId))throw Object.assign(Error('Discord invalide'),{status:400});
 await session();
 const a=await ownerAccess(guildId);
 if(!a.allowed)throw Object.assign(Error('Accès réservé au fondateur de ce Discord.'),{status:403});
}
function list(db,g){
 return (db.guilds?.[g]?.shop||[]).filter(i=>i.cmdCatalog===true).map(i=>({id:i.id,name:i.name,serverId:i.serverId,map:i.map,game:i.game,price:i.price,pricePending:i.cmdPricePending===true&&!i.cmdPriceValidated&&!i.cmdPriceApprovedAt,enabled:i.enabled!==false}));
}
export async function GET(req){
 try{const g=new URL(req.url).searchParams.get('guildId');await auth(g);return json({guildId:g,items:list(await appStore.read(dbPath()),g)});}
 catch(e){return json({error:e.message||'Accès refusé'},e.status||500);}
}
export async function POST(req){
 try{
  sameOrigin(req);
  if(!req.headers.get('content-type')?.includes('application/json'))return json({error:'JSON requis'},415);
  if(Number(req.headers.get('content-length')||0)>2048)return json({error:'Requête trop grande'},413);
  const b=await req.json(),g=b?.guildId;
  await auth(g);
  if(typeof b.itemId!=='string'||!/^cmd-[a-f0-9]{18}$/.test(b.itemId)||!Number.isSafeInteger(b.price)||b.price<0||b.price>1000000000)return json({error:'Article ou prix invalide (0 à 1 milliard de crédits).'},400);
  const result=await appStore.transact(dbPath(),db=>{
   const item=(db.guilds?.[g]?.shop||[]).find(i=>i.id===b.itemId&&i.cmdCatalog===true);
   if(!item)throw Object.assign(Error('Article introuvable sur ce Discord.'),{status:404});
   const server=(db.guilds[g].servers||[]).find(s=>s.id===item.serverId);
   if(!server||!scope.allowedServer(db,g,{...server,guildId:g}))throw Object.assign(Error('Serveur non autorisé.'),{status:409});
   item.price=b.price;item.cmdPricePending=false;item.cmdPriceValidated=true;item.cmdPriceApprovedAt=new Date().toISOString();
   item.cmdPriceApprovedBy='discord-founder';
   // A price update must never certify a missing CE class, map calibration or delivery test.
   const status=catalog.effective(db,g,item);
   return {id:item.id,price:item.price,available:status.available,reason:status.reason};
  });
  return json({ok:true,item:result});
 }catch(e){return json({error:e.message||'Enregistrement impossible'},e.status||500);}
}
