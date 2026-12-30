import scope from '../../../lib/dayz-scope.cjs';
import {readDb,writeDb} from '../../../lib/db';
import {activeGuild,guarded} from '../../../lib/dashboard-auth';
import {authorize,session,discord} from '../../../lib/mod-auth';
import discovery from '../../../lib/dayz-discovery.cjs';
import {encrypt,maskSecret,decrypt} from '../../../lib/secure';
import {allServers,publicServer,validateServer,saveServers} from '../../../lib/servers';
import premium from '../../../lib/premium.cjs';
import {isProjectOwner} from '../../../lib/project-owner';
// Owner configuration is sensitive: authorization remains scoped to the selected Discord.
export async function ownerAccess(id){
 const sess=await session(),me=await discord('/users/@me',sess.token),uid=String(me.id||'');
 const guilds=await discord('/users/@me/guilds',sess.token),guild=guilds.find(g=>String(g.id)===id);
 if(!guild||!/^\d{15,22}$/.test(uid))throw Object.assign(new Error('Identité Discord invalide.'),{status:403});
 const primary=id==='1389518899107856405'||id===String(process.env.GUILD_ID||'');
 const result={userId:uid,name:String(me.global_name||me.username||'Discord').slice(0,100),allowed:false,reason:'Non reconnu',primary};
 if(guild.owner===true)return {...result,allowed:true,reason:'Propriétaire Discord'};
 try{await authorize(id,true);return {...result,allowed:true,reason:'Fondateur autorisé'};}catch(e){if(e.status!==403)throw e;}
 if(primary&&await isProjectOwner(uid))return {...result,allowed:true,reason:'Propriétaire du bot'};
 // A founder role is only accepted after Discord verifies the authenticated member,
 // the guild administrator grant, and the role definition in this specific community.
 // Never infer privileges from a role label in a screenshot or in a client request.
 if(primary){
  let admin=false;try{admin=(BigInt(guild.permissions||'0')&8n)===8n}catch{}
  if(admin){
   const token=String(process.env.DISCORD_TOKEN||'').replace(/^Bot\s+/i,'').trim();
   if(token){
    const headers={Authorization:'Bot '+token};
    try{
     const [memberRes,rolesRes,guildRes]=await Promise.all([
      fetch('https://discord.com/api/v10/guilds/'+id+'/members/'+uid,{headers,signal:AbortSignal.timeout(8000),cache:'no-store'}),
      fetch('https://discord.com/api/v10/guilds/'+id+'/roles',{headers,signal:AbortSignal.timeout(8000),cache:'no-store'}),
      fetch('https://discord.com/api/v10/guilds/'+id,{headers,signal:AbortSignal.timeout(8000),cache:'no-store'})
     ]);
     if(guildRes.ok&&(await guildRes.json()).owner_id===uid)return {...result,allowed:true,reason:'Propriétaire Discord vérifié'};
     if(memberRes.ok&&rolesRes.ok){
      const member=await memberRes.json(),roles=await rolesRes.json();
      const names=roles.filter(r=>member.roles?.includes(r.id)&&r.id!==id).map(r=>String(r.name||'').trim().normalize('NFKC').toLowerCase());
      if(names.includes('fondateur'))return {...result,allowed:true,reason:'Fondateur + Administrateur vérifiés'};
     }
    }catch{}
   }
  }
 }
 return result;
}
async function saveNitrado(db,id,token){if(typeof token!=='string'||!token.trim()||token.length>4000)throw new Error('Token Nitrado invalide.');token=token.trim();const reply=await fetch('https://api.nitrado.net/services',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});if(!reply.ok)throw new Error('Nitrado a refusé le token ('+reply.status+').');db.nitradoAccounts||={};db.nitradoAccounts[id]={guildId:id,tokenEncrypted:encrypt(token),tokenPreview:maskSecret(token),updatedAt:new Date().toISOString()};}
export const GET=guarded(async()=>{const db=await readDb(),id=await activeGuild();const access=await ownerAccess(id);return Response.json({guildId:id,servers:allServers(db,id).map(publicServer),nitradoConnected:!!db.nitradoAccounts[id]?.tokenEncrypted,access});});
export const POST=guarded(async req=>{const body=await req.json(),id=await activeGuild();const access=await ownerAccess(id);if(!access.allowed)throw Object.assign(new Error('Compte Discord '+access.userId+' : accès Fondateur non confirmé pour ce serveur. Vérifie le compte sélectionné.'),{status:403});const sess=await session(),owner=await isProjectOwner(access.userId),db=await readDb();if(owner){db.premiumComplimentaryUsers||=[];if(!db.premiumComplimentaryUsers.includes(String(sess.userId)))db.premiumComplimentaryUsers.push(String(sess.userId));}if(body.action==='detect-dayz'){const found=await discovery.discover(decrypt(db.nitradoAccounts[id]?.tokenEncrypted),body);return Response.json({server:found,selected:scope.allowed(scope.configured(db,id),{game:found.game||body.game,map:found.map})});}if(body.action==='connect-nitrado'){await saveNitrado(db,id,body.nitradoToken);await writeDb(db);return Response.json({ok:true,nitradoConnected:true,servers:allServers(db,id).map(publicServer)});}const limit=premium.serverLimit(db,id,owner,sess.userId);if(!Array.isArray(body.servers)||body.servers.length>limit)throw Object.assign(new Error(`Cette offre autorise ${limit} serveur(s). Premium Multi-serveur permet jusqu’à 20 serveurs.`),{status:403});const previous=allServers(db,id);if(body.nitradoToken)await saveNitrado(db,id,body.nitradoToken);const token=decrypt(db.nitradoAccounts[id]?.tokenEncrypted);const servers=[];for(const s of body.servers){const before=previous.find(p=>p.id===s.id);const next=validateServer(s,before||{},id);await discovery.verify(token,next,before);scope.requireServer(db,id,next,before);scope.safeIdentityChange(db,id,next,before);servers.push(next);}saveServers(db,id,servers);db.ownerConfigs[id]={guildId:id,servers:servers.map(publicServer),updatedAt:new Date().toISOString()};await writeDb(db);return Response.json({ok:true,servers:servers.map(publicServer)});});
