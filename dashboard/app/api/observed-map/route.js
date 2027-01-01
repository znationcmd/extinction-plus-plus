import {guarded,activeGuild} from '../../../lib/dashboard-auth';
import {session,discord} from '../../../lib/mod-auth';
import {readDb} from '../../../lib/db';
import {allServers} from '../../../lib/servers';
import appStore from '../../../lib/app-store.cjs';
import observed from '../../../../lib/cmd-observed-map.js';
export const GET=guarded(async req=>{
 const guildId=await activeGuild(),sess=await session();
 const guild=(await discord('/users/@me/guilds',sess.token)).find(g=>g.id===guildId);
 if(!guild||(!guild.owner&&!(BigInt(guild.permissions||'0')&8n)))return Response.json({error:'forbidden'},{status:403});
 const serverId=new URL(req.url).searchParams.get('serverId');
 if(!allServers(await readDb(),guildId).some(s=>String(s.id)===serverId))return Response.json({error:'unknown_server'},{status:404});
 const pool=await appStore.ready();
 if(!pool)return Response.json({error:'storage_unavailable'},{status:503});
 const {rows}=await pool.query("SELECT id,kind,payload,created_at FROM cmd_ephemeral_logs WHERE guild_id=$1 AND server_id=$2 AND kind IN ('movement','killfeed') ORDER BY created_at DESC LIMIT 1000",[guildId,serverId]);
 const events=rows.map(r=>({...r.payload,id:String(r.id),guildId,serverId,kind:r.kind==='killfeed'?'kill':'movement',timestamp:new Date(r.created_at).getTime()}));
 return Response.json({points:observed.observedMap(events,{guildId,serverId}),source:'observed_logs'});
});
