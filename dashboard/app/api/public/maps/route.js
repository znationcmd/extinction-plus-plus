import appStore from '../../../../lib/app-store.cjs';
import {dbPath} from '../../../../lib/db';
import publicView from '../../../../lib/public-maps.cjs';
export async function GET(req) {
  const guildId=new URL(req.url).searchParams.get('guildId');
  if(guildId&&!/^\d{15,22}$/.test(guildId))return Response.json({error:'Discord invalide.'},{status:400});
  try {
    return Response.json(publicView.publicMaps(await appStore.read(dbPath()),guildId), {headers:{'Cache-Control':'no-store'}});
  } catch {
    return Response.json({error:'Cartes temporairement indisponibles.'}, {status:503,headers:{'Cache-Control':'no-store'}});
  }
}
