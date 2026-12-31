'use strict';

// Documents exclusivement fictifs pour DAYZ RP. Aucun modèle ou emblème officiel.
const TYPES = {
  identity: {name: 'Carte d’identité RP', color: '#4778aa', code: 'IDENTITÉ'},
  drive: {name: 'Permis de conduire RP', color: '#a65b80', code: 'CONDUITE'},
  weapon: {name: 'Permis de port d’armes RP', color: '#476b5a', code: 'AUTORISATION'},
  vehicle: {name: 'Carte grise RP', color: '#93743b', code: 'VÉHICULE'}
};
const PAGE_SIZE = 4;
const ASSET = 'DOCUMENT FICTIF • DAYZ RP • SANS VALEUR OFFICIELLE';

function documents(db, guildId, userId, kind = 'all') {
  if (!guildId || !userId) return [];
  return (Array.isArray(db?.rpRequests) ? db.rpRequests : [])
    .filter(r => r && r.guildId === guildId && r.userId === userId && r.status === 'Validé' &&
      Object.hasOwn(TYPES, r.kind) && (kind === 'all' || r.kind === kind))
    .sort((a,b) => Object.keys(TYPES).indexOf(a.kind) - Object.keys(TYPES).indexOf(b.kind) ||
      String(b.reviewedAt || b.createdAt || '').localeCompare(String(a.reviewedAt || a.createdAt || '')));
}

function clean(value) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g,' ').trim();
}
function escapeXml(value) {
  return clean(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
}
function short(value,max=44) {
  const c = Array.from(clean(value) || 'Non renseigné');
  return c.length > max ? c.slice(0,max-1).join('')+'…' : c.join('');
}
function wrap(value,max=43,limit=3) {
  const remaining=Array.from(clean(value) || 'Non renseigné');
  const out=[];
  while(remaining.length && out.length<limit) {
    if(remaining.length<=max) {out.push(remaining.splice(0).join(''));break;}
    if(out.length===limit-1) {out.push(remaining.splice(0,max-1).join('')+'…');break;}
    let n=remaining.slice(0,max+1).lastIndexOf(' ');
    if(n<Math.floor(max/2))n=max;
    out.push(remaining.splice(0,n).join(''));if(remaining[0]===' ')remaining.shift();
  }
  return out;
}
function date(value) {
  if(!value)return 'Non renseignée';
  const d=new Date(value);
  return Number.isNaN(d.getTime())?'Non renseignée':new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',year:'numeric'}).format(d);
}
function details(r) {
  if(r.kind==='identity') return [
    ['Nationalité RP',r.identity?.nationality],
    ['Âge RP', Number.isInteger(r.identity?.age)?r.identity.age+' ans':null],
    ['Lieu de naissance RP',r.identity?.birthplace]
  ];
  if(r.kind==='drive') return [
    ['Catégories validées',Array.isArray(r.categories)?r.categories.join(' · '):null],
    ['Capital routier',Number.isInteger(r.points)?r.points+' / 12 points':'Non renseigné / non applicable']
  ];
  return [[r.kind==='vehicle'?'Informations du véhicule validées':'Autorisation RP validée',r.detail]];
}
function cardSvg(r,hasPhoto=false) {
  const type=TYPES[r.kind];
  if(!type)throw Error('Document RP inconnu');
  const esc=escapeXml;
  const txt=(x,y,s,size=25,fill='#172b38',weight=500,extra='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" font-weight="'+weight+'" '+extra+'>'+esc(s)+'</text>';
  const labels=details(r);
  let y=318;
  const rows=labels.map(([label,value])=>{
    const lines=wrap(value,43,labels.length===1?4:1);
    const result=txt(326,y,label,18,'#53636d',700)+lines.map((l,i)=>txt(326,y+29+i*30,l,25)).join('');
    y+=72;return result;
  }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="700" viewBox="0 0 1120 700">'+
    '<defs><linearGradient id="paper" x2="1" y2="1"><stop stop-color="#f8faf8"/><stop offset="1" stop-color="#e0e9e9"/></linearGradient><pattern id="grid" width="58" height="58" patternUnits="userSpaceOnUse"><path d="M58 0H0V58" fill="none" stroke="'+type.color+'" stroke-opacity=".10"/></pattern><clipPath id="card"><rect x="3" y="3" width="1114" height="694" rx="40"/></clipPath><clipPath id="body"><rect x="318" y="176" width="740" height="430"/></clipPath></defs>'+
    '<g clip-path="url(#card)" font-family="DejaVu Sans, sans-serif"><rect width="1120" height="700" fill="url(#paper)"/><rect width="1120" height="700" fill="url(#grid)"/>'+
    '<rect width="1120" height="150" fill="'+type.color+'"/><path d="M860 0h260v150H755z" fill="#13212c" opacity=".23"/>'+
    txt(52,47,'EXTINCTION++  /  ADMINISTRATION RP',22,'#ffffff',700)+
    txt(52,100,type.name,43,'#ffffff',700)+
    txt(1053,49,type.code,18,'#ffffff',700,'text-anchor="end"')+
    txt(1053,100,'DAYZ • RP',23,'#ffffff',700,'text-anchor="end"')+
    '<text x="660" y="545" font-size="240" font-weight="800" text-anchor="middle" fill="'+type.color+'" opacity=".08">RP</text>'+
    '<rect x="49" y="176" width="240" height="240" rx="15" fill="#ccd6da" stroke="'+type.color+'" stroke-width="2"/>'+
    (hasPhoto?'':'<circle cx="169" cy="266" r="48" fill="#8195a3"/><path d="M82 386c0-95 174-95 174 0" fill="#8195a3"/>'+txt(169,402,'AVATAR DISCORD',13,'#344b58',700,'text-anchor="middle"'))+
    txt(49,453,'RÉFÉRENCE RP',15,'#53636d',700)+txt(49,480,'RP-'+short(r.id,18),20)+
    txt(49,526,'CARTE / SERVEUR',15,'#53636d',700)+txt(49,553,short(r.server,17),20)+
    '<line x1="309" y1="176" x2="309" y2="597" stroke="'+type.color+'" stroke-opacity=".35" stroke-width="2"/>'+
    '<g clip-path="url(#body)">'+txt(326,202,'PERSONNAGE RP',18,'#53636d',700)+txt(326,239,short(r.name,34),34,'#172b38',700)+
    txt(326,275,'VALIDATION STAFF : '+date(r.reviewedAt),20,type.color,700)+rows+'</g>'+
    '<rect y="620" width="1120" height="80" fill="#142a37"/>'+txt(560,669,ASSET,23,'#ffffff',700,'text-anchor="middle"')+
    '</g><rect x="3" y="3" width="1114" height="694" rx="40" fill="none" stroke="'+type.color+'" stroke-width="5"/></svg>';
}
async function loadAvatar(user) {
  // Utilise uniquement l’avatar officiel Discord de l’auteur, jamais une URL saisie.
  try {
    const url=new URL(user.displayAvatarURL({extension:'png',size:256,forceStatic:true}));
    if(url.protocol!=='https:' || !['cdn.discordapp.com','media.discordapp.net'].includes(url.hostname))return null;
    const res=await fetch(url,{signal:AbortSignal.timeout(4500),redirect:'error'});
    if(!res.ok || Number(res.headers.get('content-length')||0)>1024*1024)return null;
    const chunks=[];let total=0;
    for await(const chunk of res.body){total+=chunk.byteLength;if(total>1024*1024)return null;chunks.push(Buffer.from(chunk));}
    return await require('sharp')(Buffer.concat(chunks),{limitInputPixels:1024*1024}).resize(236,236,{fit:'cover'}).png().toBuffer();
  } catch {return null;}
}
async function renderCard(r,avatar) {
  const sharp=require('sharp');
  const image=sharp(Buffer.from(cardSvg(r,Boolean(avatar))));
  if(avatar)image.composite([{input:avatar,left:51,top:178}]);
  return image.png().toBuffer();
}
async function handle(i,{loadDb}) {
  if(!i.isChatInputCommand() || i.commandName!=='portefeuille')return false;
  await i.deferReply({ephemeral:true});
  if(!i.guildId){await i.editReply('Utilise /portefeuille dans ton Discord RP.');return true;}
  const kind=i.options.getString('document')||'all';
  const page=i.options.getInteger('page')||1;
  const all=documents(await loadDb(),i.guildId,i.user.id,kind);
  if(!all.length){await i.editReply('Aucun document RP validé pour ton compte dans ce Discord. Dépose tes demandes dans les salons de l’administration RP.');return true;}
  const pages=Math.ceil(all.length/PAGE_SIZE);
  if(page<1||page>pages){await i.editReply('Page indisponible. Ton portefeuille comporte '+pages+' page(s).');return true;}
  const chosen=all.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
  const avatar=await loadAvatar(i.user);
  const files=await Promise.all(chosen.map(async(r,n)=>({attachment:await renderCard(r,avatar),name:'rp-'+r.kind+'-'+((page-1)*PAGE_SIZE+n+1)+'.png'})));
  const content='🗂️ **Ton portefeuille EXTINCTION++ RSS** — '+all.length+' document(s) RP validé(s) · page '+page+'/'+pages+'.'+
    (pages>1?'\nUtilise /portefeuille avec l’option page pour consulter les autres documents.':'')+
    '\nDocuments fictifs réservés à DAYZ RP. Seul toi peux voir ce message.';
  await i.editReply({content,files,embeds:files.map((f,n)=>({title:TYPES[chosen[n].kind].name,color:parseInt(TYPES[chosen[n].kind].color.slice(1),16),image:{url:'attachment://'+f.name}})),allowedMentions:{parse:[]}});
  return true;
}
module.exports={documents,details,cardSvg,renderCard,handle};
