import {activeGuild,guarded} from '../../../lib/dashboard-auth';
import {authorize} from '../../../lib/mod-auth';
import store from '../../../lib/catalog-store.cjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const GET=guarded(async()=>{const id=String(await activeGuild());await authorize(id);return Response.json({guildId:id,catalogs:await store.list(id)});});
export const POST=guarded(async req=>{
 const id=String(await activeGuild());await authorize(id);
 const body=await req.json();
 if(body.action==='publication'){await store.publication(id,body.game,body.published===true);return Response.json({ok:true});}
 if(body.action!=='import'||body.authorized!==true)return Response.json({error:'Import et autorisation d’utilisation requis.'},{status:400});
 return Response.json({ok:true,...await store.save(id,body.game,body.data,body.published===true)});
},{maxBytes:3*1024*1024});
