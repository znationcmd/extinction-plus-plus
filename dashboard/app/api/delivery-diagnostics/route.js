import {guarded,activeGuild} from '../../../lib/dashboard-auth';
import {readDb} from '../../../lib/db';
import {allServers} from '../../../lib/servers';
export const GET=guarded(async req=>{
 const guildId=await activeGuild(),serverId=new URL(req.url).searchParams.get('serverId'),db=await readDb();
 if(!allServers(db,guildId).some(s=>String(s.id)===serverId))return Response.json({error:'unknown_server'},{status:404});
 const rows=(db.deliveries||[]).filter(d=>d.guildId===guildId&&String(d.serverId||d.server)===serverId).slice(-200).reverse().map(d=>({id:d.id,status:d.status,mode:d.deliveryMode||null,createdAt:d.createdAt,updatedAt:d.updatedAt||null,requiresReview:/failed|error|awaiting_staff|reconcile|unverified|interrupted/i.test(d.status||'')}));
 return Response.json({serverId,rows});
});
