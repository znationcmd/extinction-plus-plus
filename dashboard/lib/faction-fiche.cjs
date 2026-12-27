'use strict';
const crypto=require('node:crypto');
const MAPS={sakhal:{name:'Sakhal',url:'https://www.izurvive.com/sakhalSat/'},nasdara:{name:'Nasdara',url:'https://web-beta.izurvive.com/nasdara/'}};
Object.assign(MAPS,{deerisle:{name:'Deer Isle',url:'https://dayz.xam.nu/deerisle'},lux:{name:'LuxRedux',url:'https://dayz.xam.nu/lux'},namalsk:{name:'Namalsk',url:'https://dayz.xam.nu/namalsk'},chernarus:{name:'Chernarus',url:'https://www.izurvive.com/chernarusplus/'},livonia:{name:'Livonia',url:'https://www.izurvive.com/livonia/'}});
const snow=v=>typeof v==='string'&&/^\d{15,22}$/.test(v);
function mapKey(v){const s=String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');return s.includes('sakhal')?'sakhal':s.includes('nasdar')?'nasdara':s.includes('deerisle')?'deerisle':s.includes('lux')?'lux':s.includes('namalsk')?'namalsk':s.includes('chernarus')?'chernarus':s.includes('livonia')||s.includes('enoch')?'livonia':null;}
function point(v){const s=String(v||'').trim();if(!s)return null;const m=s.match(/^\s*(\d+(?:[.,]\d+)?)\s*[/;]\s*(\d+(?:[.,]\d+)?)\s*$/);if(!m)throw Error('Coordonnées : utilise X / Z (ex. 4567 / 8901).');const a=m.slice(1).map(x=>Number(x.replace(',','.')));if(a.some(n=>!Number.isFinite(n)||n<0||n>100000))throw Error('Coordonnées hors limites.');return {x:a[0],z:a[1]};}
function parseMap(text){const lines=String(text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(lines.length>2)throw Error('Deux lignes maximum : base puis avant-poste.');const result={base:null,outpost:null};let index=0;for(const line of lines){const labeled=line.match(/^(base(?: principale)?|avant[- ]poste)\s*:\s*(.*)$/i);const key=labeled?(/^base/i.test(labeled[1])?'base':'outpost'):['base','outpost'][index];result[key]=point(labeled?labeled[2]:line);index++;}return result;}
const showPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)?p.x+' / '+p.z:'Non renseigné';
const mapText=m=>['Base : '+(m?.base?showPoint(m.base):''),'Avant-poste : '+(m?.outpost?showPoint(m.outpost):'')].join('\n');
function profile({sakhal,nasdara,recruiting,description,mapKey:single,coordinates}){const r=String(recruiting||'').trim().toLowerCase();if(!['oui','non',''].includes(r))throw Error('Recrutement : écris Oui ou Non.');return {maps:single&&MAPS[single]?{[single]:parseMap(coordinates)}:{sakhal:parseMap(sakhal),nasdara:parseMap(nasdara)},recruiting:r==='oui',description:String(description||'').trim().slice(0,600)};}
function staffRoles(cfg,gid){return [...new Set([...(cfg?.factionConfig?.staffRoleIds||[]),cfg?.roles?.staff,cfg?.roles?.admin].filter(x=>snow(x)&&x!==gid))];}
function canEdit(f,user,admin){return !!f&&(f.leaderId===user||admin===true);}
function member(f,user,admin){return !!f&&((f.members||[]).includes(user)||f.leaderId===user||admin===true);}
function slug(name){return String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,65)||'faction';}
function locationUrl(key,point){const map=MAPS[key];if(!map)return null;if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return map.url;return map.url+'#location='+point.x+';'+point.z+';4';}
function digest(f,roles){return crypto.createHash('sha256').update(JSON.stringify(['direct-location-flags-v2',f.name,f.leaderId,f.members,f.profile,f.photo,roles])).digest('hex');}
module.exports={MAPS,snow,mapKey,point,parseMap,showPoint,mapText,profile,staffRoles,canEdit,member,slug,digest,locationUrl};
