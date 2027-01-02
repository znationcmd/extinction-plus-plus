const artwork=require('./item-artwork.cjs');
const games=['ark','palworld','aniimo','dayz','conan','arma','7dtd','rust'];
const err=m=>{throw Object.assign(new Error(m),{status:400});};
function string(v,max=160){if(typeof v!=='string'||!v.trim()||v.trim().length>max)err('Texte requis ou trop long.');return v.trim();}
function optional(v,max=160){return v===undefined||v===null||v===''?'':string(v,max);}
function reference(v){if(v===undefined||v===null||v==='')return undefined;const url=artwork.safeUrl(v);if(!url||url.length>2000)err('Référence HTTPS valide requise.');return url;}
function number(v){if(!Number.isSafeInteger(v)||v<1||v>100000)err('Quantité entière entre 1 et 100000 requise.');return v;}
function validate(data,game){
 if(!games.includes(game)||!data||data.format!=='cmd-catalog-v1'||data.game!==game)err('Format ou jeu invalide.');
 if(!Array.isArray(data.items)||!Array.isArray(data.recipes)||data.items.length>5000||data.recipes.length>5000||!data.items.length)err('De 1 à 5000 objets et jusqu’à 5000 recettes.');
 const idMap=new Map();
 const items=data.items.map(row=>{
  const externalId=string(row.id,150);if(idMap.has(externalId))err('Identifiant objet en double : '+externalId);
  const imageUrl=reference(row.imageUrl),imageSourceUrl=reference(row.imageSourceUrl);
  if(imageUrl&&!imageSourceUrl)err('Source de l’image obligatoire : '+externalId);
  const item={id:'custom:'+externalId,name:string(row.name),sourceName:optional(row.sourceName),kind:row.kind==='resource'?'resource':'item',category:optional(row.category)||'Catalogue du Discord',sourceUrl:reference(row.sourceUrl),imageUrl,imageSourceUrl};
  idMap.set(externalId,item);return item;
 });
 const recipes=[],seen=new Set();
 for(const r of data.recipes){
  const id=string(r.id,150),output=idMap.get(r.outputId);if(seen.has(id)||!output)err('Recette en double ou résultat absent : '+id);seen.add(id);
  if(!Array.isArray(r.ingredients)||!r.ingredients.length||r.ingredients.length>100)err('Ingrédients absents ou trop nombreux.');
  const used=new Set();
  const ingredients=r.ingredients.map(i=>{
   const item=idMap.get(i.itemId);if(!item||used.has(i.itemId))err('Ingrédient inconnu ou en double : '+i.itemId);
   used.add(i.itemId);return {name:item.name,itemId:item.id,amount:number(i.amount)};
  });
  recipes.push({...output,id:'custom-recipe:'+id,kind:'recipe',category:optional(r.category)||'Catalogue du Discord',station:optional(r.station,250),yield:r.yield==null?null:number(r.yield),notes:optional(r.notes,1000),sourceUrl:reference(r.sourceUrl)||output.sourceUrl,ingredients});
 }
 return {items,resources:items.filter(i=>i.kind==='resource'),recipes,version:string(data.version,180)};
}
function merge(base,extra){
 if(!extra)return base;
 return {...(base||{}),items:[...(base?.items||[]),...extra.items],resources:[...(base?.resources||[]),...extra.resources],recipes:[...(base?.recipes||[]),...extra.recipes],customVersion:extra.version};
}
module.exports={games,validate,merge};
