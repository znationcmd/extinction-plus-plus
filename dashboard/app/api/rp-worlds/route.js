import { activeGuild, guarded } from '../../../lib/dashboard-auth';
import { session, discord } from '../../../lib/mod-auth';
import { readDb } from '../../../lib/db';
import appStore from '../../../lib/app-store.cjs';
import model from '../../../lib/multi-game-rp.cjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
let service;
async function context(){
 const g=await activeGuild(),s=await session(),actor=String(s.userId||s.user?.id||(await discord('/users/@me',s.token)).id||'');
 if(!/^\d{15,22}$/.test(actor))throw Object.assign(Error('Identité Discord invalide'),{status:403});
 const linked=model.linkedWorlds(await readDb(),g);
 if(!service)service=model.create(await appStore.ready());return {g,actor,linked};
}
export const GET=guarded(async(req)=>{
 const {g,actor,linked}=await context();const id=new URL(req.url).searchParams.get('world');
 return Response.json(id?await service.get(g,id,linked,actor,true):await service.list(g,linked,true));
});
export const POST=guarded(async(req)=>{
 const {g,actor,linked}=await context(),b=await req.json();
 if(b.action==='create-world')return Response.json(await service.newWorld(g,b.game,b.label,actor,true));
 if(b.action==='configure')return Response.json(await service.configure(g,b.world,linked,b.config,actor,true));
 if(b.action==='act')return Response.json(await service.act(g,b.world,linked,actor,true,b.input||{}));
 throw Object.assign(Error('Action inconnue'),{status:400});
});
