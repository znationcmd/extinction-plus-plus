import {activeGuild,guarded} from '../../../lib/dashboard-auth';
import {authorize,session,discord} from '../../../lib/mod-auth';
import appStore from '../../../lib/app-store.cjs';
import recurring from '../../../lib/recurring-messages.cjs';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const store=recurring.createStore({query:async(sql,args)=>(await appStore.ready()).query(sql,args)});
const error=(message,status)=>Object.assign(new Error(message),{status});
async function botGet(path){
 const token=String(process.env.DISCORD_TOKEN||process.env.TOKEN||process.env.BOT_TOKEN||'').replace(/^Bot\s+/i,'');
 if(!token)throw error('Bot Discord indisponible.',503);
 const r=await fetch('https://discord.com/api/v10'+path,{headers:{Authorization:'Bot '+token},cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw error('Bot Discord ou salon inaccessible.',503);
 return r.json();
}
async function founder(guildId){
 const sess=await session(),guilds=await discord('/users/@me/guilds',sess.token),guild=guilds.find(g=>String(g.id)===guildId);
 if(!guild)throw error('Accès refusé.',403);
 try{await authorize(guildId,false,{session:sess,guilds});return;}catch(e){if(e.status!==403)throw e;}
 let admin=false;try{admin=Boolean(BigInt(guild.permissions||'0')&8n);}catch{}
 if(admin){
  const me=await discord('/users/@me',sess.token);
  const [member,roles]=await Promise.all([botGet('/guilds/'+guildId+'/members/'+me.id),botGet('/guilds/'+guildId+'/roles')]);
  if(roles.some(r=>member.roles?.includes(r.id)&&r.name.trim().normalize('NFKC').toLowerCase()==='fondateur'))return;
 }
 throw error('Réservé aux propriétaires et fondateurs autorisés de ce Discord.',403);
}
async function channels(guildId){
 return (await botGet('/guilds/'+guildId+'/channels')).filter(c=>[0,5].includes(Number(c.type))).map(c=>({id:String(c.id),name:c.name,type:Number(c.type)}));
}
async function importLegacy(guildId){
 const pool=await appStore.ready();
 const {rows}=await pool.query("SELECT item FROM extinction_app_state CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(data->'discordModules')='array' THEN data->'discordModules' ELSE '[]'::jsonb END) item WHERE id='main' AND item->>'guildId'=$1 AND item->>'key'='recurring'",[guildId]);
 const items=[];
 for(const {item} of rows){
  let config;try{config=typeof item.config==='string'?JSON.parse(item.config):item.config;}catch{}
  if(Array.isArray(config?.items))items.push(...config.items.map(i=>({...i,channelId:i.channelId||item.channelId})));
  else if(item.message)items.push({...item,intervalMinutes:config?.intervalMinutes||60});
 }
 // Old generic entries did not have a guaranteed delivery scheduler; import as drafts.
 await store.migrate(guildId,items,{draft:true});
}
export const GET=guarded(async req=>{
 const guildId=String(await activeGuild());await founder(guildId);
 const image=new URL(req.url).searchParams.get('image');
 if(image){const value=await store.getImage(guildId,image);if(!value)return new Response(null,{status:404});const [,kind,bytes]=/^data:image\/(png|jpeg|gif|webp);base64,(.+)$/.exec(value);return new Response(Buffer.from(bytes,'base64'),{headers:{'Content-Type':'image/'+kind,'X-Content-Type-Options':'nosniff'}});}
 await importLegacy(guildId);
 return Response.json({guildId,channels:await channels(guildId),items:await store.list(guildId)});
});
export const POST=guarded(async req=>{
 const guildId=String(await activeGuild());await founder(guildId);const body=await req.json();
 if(body.action==='delete')await store.remove(guildId,String(body.id||''));
 else if(body.action==='publish')await store.publishNow(guildId,String(body.id||''));
 else if(body.action==='save')await store.save(guildId,body,await channels(guildId));
 else throw error('Action invalide.',400);
 return Response.json({ok:true});
},{maxBytes:5*1024*1024});
