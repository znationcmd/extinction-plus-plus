import appStore from '../../../../lib/app-store.cjs';
import {dbPath} from '../../../../lib/db';
import catalogs from '../../../../lib/catalog-store.cjs';
import rules from '../../../../lib/catalog-import.cjs';
import atlas from '../../../../lib/atlas.cjs';
export async function GET(req){const q=new URL(req.url).searchParams,game=q.get('game'),gid=q.get('guildId');if(!atlas.families.includes(game)||gid&&!/^\d{15,22}$/.test(gid))return Response.json({error:'Rubrique ou Discord invalide.'},{status:400});try{const data=atlas.publicView(await appStore.read(dbPath()),game,gid);if(gid)try{data.library=rules.merge(data.library,await catalogs.published(gid,game));}catch(e){console.warn('Catalogue du Discord indisponible :',e.code||e.name);data.catalogNotice='Catalogue personnalisé temporairement indisponible.';}return Response.json(data,{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Explorateur temporairement indisponible.'},{status:503});}}

