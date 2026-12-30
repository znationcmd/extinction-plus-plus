'use strict';
const crypto=require('node:crypto');
const { target }=require('./cmd-dayz-positions.cjs');
const BASE='https://extinction-dzmap-production.up.railway.app';
const WORLDS=Object.freeze({sakhal:{name:'Sakhal',size:15360,steam:2968040},nasdara:{name:'Nasdara',size:16384,steam:3816030}});
function metadata(rows,key){
 const expected=WORLDS[key];if(!expected||!Array.isArray(rows))return null;
 const found=rows.filter(m=>m?.name===key);
 if(found.length!==1)return null;
 const m=found[0];if(m.size!==expected.size||String(m.id)!==String(expected.steam)||m.no_topographic===true||!Number.isInteger(m.zoom)||m.zoom<1||m.zoom>15)return null;
 return {size:m.size,zoom:Math.min(8,m.zoom),satellite:m.no_satellite!==true};
}
async function liveMetadata(fetcher=fetch){
 const res=await fetcher(BASE+'/api/maps',{signal:AbortSignal.timeout(10000),redirect:'error'});
 if(!res.ok)throw Error('DZMap metadata unavailable');
 const rows=await res.json();if(!Array.isArray(rows))throw Error('Invalid DZMap metadata');
 return rows;
}
function copies(db,g,id){return [...(db.guilds?.[g]?.servers||[]),...(db.connectedServers||[]).filter(s=>s.guildId===g)].filter(s=>s.id===id);}
function prepare(db,g,s,rows){
 const t=target(s),key=t?.key,w=WORLDS[key],m=metadata(rows,key);
 if(!t||s.game!=='dayz_ps'||s.guildId!==g||!m)return {status:'metadata_unverified',changed:false};
 const servers=copies(db,g,s.id);
 if(!servers.length||servers.some(x=>x.game!=='dayz_ps'||target(x)?.key!==key))return {status:'server_mismatch',changed:false};
 const existing=(db.maps||[]).filter(x=>x.guildId===g&&x.serverId===s.id);
 const id='cmd-dzmap-'+crypto.createHash('sha256').update(g+':'+s.id).digest('hex').slice(0,24);
 if(servers.some(x=>x.restartMapId&&x.restartMapId!==id)||existing.some(x=>x.id!==id))return {status:'staff_map_preserved',changed:false};
 if(servers.some(x=>x.restartShopEnabled||x.restartValidated))return {status:'active_config_preserved',changed:false};
 if((db.maps||[]).some(x=>x.id===id&&(x.guildId!==g||x.serverId!==s.id)))return {status:'map_conflict',changed:false};
 const row={id,guildId:g,serverId:s.id,game:'dayz_ps',name:w.name,worldCoordinates:true,public:true,publicPins:false,xMin:0,xMax:m.size,yMin:0,yMax:m.size,flipY:true,tileTemplate:BASE+'/maps/'+key+'/topographic/{z}/{x}/{y}.webp',tileBaseGrid:1,tileMinZoom:0,tileMaxZoom:m.zoom,attribution:'DZMap / auteurs des cartes DayZ',sourceUrl:BASE+'/'+key+'/topographic',cmdDzMap:key,cmdSatellite:m.satellite};
 let changed=false;
 // Do not change any existing staff-edited calibration; only create our own new map.
 if(!existing.length){(db.maps||=[]).push(row);changed=true;}
 else {
   // Migrate only the exactly matching bot-created record. The previous query URL
   // is ignored by DZMap and opens Chernarus; the canonical path selects the world.
   const old={...row,sourceUrl:BASE+'/?map='+key};
   if(Object.keys(old).every(k=>existing[0][k]===old[k])){existing[0].sourceUrl=row.sourceUrl;changed=true;}
   else if(Object.keys(row).some(k=>existing[0][k]!==row[k]))return {status:'staff_map_preserved',changed:false};
 }
 for(const c of servers){
   if(c.restartMapId!==id){c.restartMapId=id;changed=true;}
   if(!Number.isInteger(c.restartBootSeconds)||c.restartBootSeconds<120||c.restartBootSeconds>3600){c.restartBootSeconds=300;changed=true;}
 }
 return {status:'calibrated',changed,map:w.name,size:m.size,bootSeconds:servers[0].restartBootSeconds};
}
module.exports={BASE,WORLDS,metadata,liveMetadata,copies,prepare};

