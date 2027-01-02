const rows=require('./ark-reference-recipes.json');
const structureArt=require('./ark-structure-image-links.cjs');
// Facts from the published wiki-derived 2026-10-19 snapshot; no game code or artwork.
// The reference does not include output amounts. Never assume a one-unit yield.
function extend(base){
 const items=[...base.items],recipes=[...base.recipes],names=new Map(items.map(i=>[i.sourceName,i])),used=new Set(recipes.map(r=>r.sourceName));
 const wiki=n=>'https://ark.wiki.gg/wiki/'+encodeURIComponent(n.replace(/ /g,'_'));
 function get(en,sourceUrl,kind='item'){
  if(names.has(en))return names.get(en);
  const item={id:'ark-reference-item:'+en,name:en,sourceName:en,kind,category:kind==='resource'?'Matériaux':'Objets de référence',sourceUrl:sourceUrl||wiki(en),...structureArt(en)};
  names.set(en,item);items.push(item);return item;
 }
 for(const [en,url,stations,ingredients] of rows){
  const output=get(en,url);
  if(used.has(en))continue;
  const built=ingredients.map(([name,amount])=>{
   const options=name.split(' or ');
   if(options.length>1)return {name:options.map(n=>get(n,null,'resource').name).join(' ou '),amount,alternatives:options.map(n=>{const x=get(n,null,'resource');return {name:x.name,itemId:x.id,sourceUrl:x.sourceUrl};})};
   const i=get(name,null,'resource');return {name:i.name,itemId:i.id,amount,sourceUrl:i.sourceUrl};
  });
  recipes.push({...output,id:'ark-reference-recipe:'+en,kind:'recipe',category:'Recette de référence ASA',station:stations.join(' / ')||'Station non précisée',ingredients:built,yield:null,notes:'Coût de fabrication de référence, rendement non fourni. Les stations, variantes ASE/ASA, mods et réglages peuvent modifier ces coûts. Vérifier la fiche source.'});
 }
 return {...base,items,recipes,resources:items.filter(i=>i.kind==='resource'),version:'ARK : recettes vanilla vérifiées séparément et index étendu ASA (référence wiki du 19/10/2026). Les variantes et rendements non documentés ne sont pas estimés.'};
}
module.exports={extend};
