import {NextResponse} from 'next/server';
export async function GET(req){
 const map=new URL(req.url).searchParams.get('map')||'';
 if(!/^[a-z0-9]{1,40}$/.test(map))return NextResponse.json({error:'Invalid map'},{status:400});
 try{const r=await fetch('https://extinction-dzmap-production.up.railway.app/maps/'+map+'/locations.geojson',{next:{revalidate:3600},signal:AbortSignal.timeout(10000)});if(!r.ok)return NextResponse.json({error:'Locations unavailable'},{status:502});const data=await r.json();return NextResponse.json(data);}catch{return NextResponse.json({error:'Locations unavailable'},{status:502});}
}