import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { seal, origin, cookieOptions, failure } from '../../../../lib/mod-auth';
export const dynamic = 'force-dynamic';
// Pending authorization lasts for the browser session, without a timer.
function bridgeTarget(value){
  if(!value)return null;
  let target;try{target=new URL(value)}catch{throw new Error('Dashboard partenaire invalide.');}
  const allowed=[...String(process.env.DISCORD_BRIDGE_TARGETS||'').split(',').map(x=>x.trim()).filter(Boolean),'https://cmd-ark-portail-production.up.railway.app','https://cmd-extinction-dayz-production.up.railway.app','https://cmd-top-serveur-production.up.railway.app'];
  if(target.protocol!=='https:'||!allowed.includes(target.origin))throw new Error('Dashboard partenaire non autorisé.');
  return target.origin;
}
export async function GET(req) {
  try {
    if (!process.env.CLIENT_ID || !process.env.CLIENT_SECRET) throw new Error('CLIENT_ID et CLIENT_SECRET Discord requis sur le Dashboard.');
    const requestUrl=new URL(req.url);
    const bridge=bridgeTarget(requestUrl.searchParams.get('bridge'));
    const bridgeState=requestUrl.searchParams.get('bridge_state');
    if(bridgeState&&bridgeState.length>7000)throw new Error('État de connexion partenaire trop volumineux.');
    const isDayz=bridge==='https://cmd-extinction-dayz-production.up.railway.app';
    if(isDayz&&!/^[a-f0-9]{48}$/.test(bridgeState||''))throw new Error('État CMD DAYZ requis.');
    const state = isDayz?'cmddayz.'+seal({typ:'cmddayz_oauth',nonce:crypto.randomBytes(24).toString('hex'),bridgeTarget:bridge,bridgeState,expires:Date.now()+600000}):bridge==='https://cmd-ark-portail-production.up.railway.app' ? 'cmdark.'+seal({typ:'cmdark_oauth',nonce:crypto.randomBytes(24).toString('hex'),bridgeTarget:bridge,expires:Date.now()+600000}) : crypto.randomBytes(32).toString('hex');
    const url = new URL('https://discord.com/oauth2/authorize');
    url.search = new URLSearchParams({ client_id: process.env.CLIENT_ID, response_type: 'code', redirect_uri: `${origin()}/api/mod-auth/callback`, scope: isDayz?'identify':'identify guilds guilds.members.read', state }).toString();
    if(requestUrl.searchParams.get('prompt')==='consent')url.searchParams.set('prompt','consent');
    const res = NextResponse.redirect(url);
    const staffGuild=requestUrl.searchParams.get('guildId');
    const next=requestUrl.searchParams.get('next');
    const returnTo=['shop','shop-admin'].includes(next)&&/^\d{15,22}$/.test(staffGuild||'')?'/'+next+'?guildId='+staffGuild:next==='shop'?'/shop':next==='groups'?'/groups':'/select-discord';
    res.cookies.set(bridge==='https://cmd-ark-portail-production.up.railway.app'?'cmd_ark_discord_oauth':'extinction_mod_oauth', seal({ typ: 'discord_login', state, returnTo, bridgeTarget:bridge, bridgeState:bridgeState||null, expires: 0 }), { ...cookieOptions });
    return res;
  } catch(e) { return failure(e); }
}
