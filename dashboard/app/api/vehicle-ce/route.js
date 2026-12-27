import crypto from 'node:crypto';
import {guarded,activeGuild} from '../../../lib/dashboard-auth';
import {readDb} from '../../../lib/db';
import ce from '../../../lib/vehicle-ce.cjs';
export const POST=guarded(async req=>{
 const gid=await activeGuild(),body=await req.json(),db=await readDb();
 const item=(db.guilds?.[gid]?.shop||[]).find(i=>i.id===body.itemId&&i.cmdVehicle);
 if(!item)throw Error('Véhicule introuvable.');
 const s=[...(db.guilds?.[gid]?.servers||[]),...(db.connectedServers||[]).filter(s=>s.guildId===gid)].find(s=>s.id===item.serverId&&(!s.guildId||s.guildId===gid));
 const map=(db.maps||[]).find(m=>m.id===s?.restartMapId&&m.guildId===gid&&m.serverId===s.id&&m.worldCoordinates===true);
 if(!map||![map.xMin,map.xMax,map.yMin,map.yMax].every(Number.isFinite)||!Number.isFinite(body.x)||!Number.isFinite(body.z)||body.x<map.xMin||body.x>map.xMax||body.z<map.yMin||body.z>map.yMax)throw Error('Carte calibrée et point de test dans les limites du serveur requis.');
 return Response.json(ce.plan(item,{id:crypto.randomBytes(10).toString('hex'),x:body.x,z:body.z}));
});
