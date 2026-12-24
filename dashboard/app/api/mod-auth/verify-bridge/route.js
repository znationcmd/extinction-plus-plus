import crypto from 'crypto';
import { NextResponse } from 'next/server';
export const dynamic='force-dynamic';
export async function POST(req){
 try{
  const {token,aud,state}=await req.json();
  if(typeof token!=='string'||token.length>16000)return NextResponse.json({error:'invalid'},{status:400});
  const [p,s,...extra]=token.split('.');
  const secret=String(process.env.DISCORD_BRIDGE_SECRET||'');
  if(!p||!s||extra.length||secret.length<32)return NextResponse.json({error:'invalid'},{status:400});
  const expected=crypto.createHmac('sha256',secret).update(p).digest('base64url');
  const a=Buffer.from(s),b=Buffer.from(expected);
  if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return NextResponse.json({error:'signature'},{status:403});
  const d=JSON.parse(Buffer.from(p,'base64url').toString('utf8'));
  if(d.v!==1||!d.user?.id||!/^\d{15,22}$/.test(String(d.user.id))||!Array.isArray(d.guilds)||d.exp<Date.now()||d.exp>Date.now()+600000)return NextResponse.json({error:'expired'},{status:403});
  if(d.aud||aud){if(aud!=='https://cmd-extinction-dayz-production.up.railway.app'||d.aud!==aud||!state||d.state!==state)return NextResponse.json({error:'audience'},{status:403});}
  return NextResponse.json({user:{id:String(d.user.id),name:String(d.user.name||'Discord').slice(0,100)}},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'invalid'},{status:400})}
}