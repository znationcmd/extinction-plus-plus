'use strict';
const validId=id=>typeof id==='string'&&/^\d{15,22}$/.test(id);
function roleIds(db,g){return validId(g)&&Array.isArray(db.guilds?.[g]?.adminShop?.roleIds)?[...new Set(db.guilds[g].adminShop.roleIds.filter(id=>validId(id)&&id!==g))]:[];}
function accessRole(db,g,roles){if(!Array.isArray(roles))return null;return roleIds(db,g).find(id=>roles.includes(id))|| (validId(g)?['1389520102646481006','1446583190432124948','1397099987258576949'].find(id=>id!==g&&roles.includes(id)):null)||null;}
function memberRoles(member){return Array.isArray(member?.roles)?member.roles:member?.roles?.cache?[...member.roles.cache.keys()]:[];}
function setRole(db,g,role,enabled,actor){
 if(!validId(g)||!validId(role?.id)||role.id===g||role.managed||String(role.guild?.id||role.guildId||'')!==g)throw Error('Choisis un rôle attribuable de ce Discord (hors @everyone).');
 if(!db.guilds?.[g])throw Error('Configure ce Discord dans Extinction++ RSS avant le shop staff.');
 const ids=new Set(roleIds(db,g));if(enabled){if(ids.size>=25&&!ids.has(role.id))throw Error('25 rôles maximum.');ids.add(role.id);}else ids.delete(role.id);
 db.guilds[g].adminShop={roleIds:[...ids],updatedBy:actor,updatedAt:new Date().toISOString()};
 return [...ids];
}
function zeroPrice(item){return {...item,price:0,unitPrice:0};}
function staffView(db,g){return {...db,guilds:{...db.guilds,[g]:{...db.guilds?.[g],shop:(db.guilds?.[g]?.shop||[]).filter(i=>i.cmdCatalog).map(zeroPrice)}}};}
function freeOrder(item,role,actor){if(!validId(role)||!validId(actor)||!item.cmdCatalog||!Number.isSafeInteger(item.price)||item.price<0)throw Error('Commande staff invalide.');return {item:zeroPrice(item),audit:{staffShop:true,staffShopRoleId:role,staffShopActorId:actor,listPrice:item.price}};}
module.exports={roleIds,accessRole,memberRoles,setRole,zeroPrice,staffView,freeOrder};
