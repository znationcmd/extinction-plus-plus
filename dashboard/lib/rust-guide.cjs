const base='https://wiki.facepunch.com/rust/item/';
const rows=[
 ['wood','Bois','Wood','Ressources','https://files.facepunch.com/wiki/files/b67cc/8de6b07c8f33216.png'],
 ['cloth','Tissu','Cloth','Ressources','https://files.facepunch.com/wiki/files/b67cc/8de6b04915a8925.png'],
 ['lowgradefuel','Carburant de basse qualité','Low Grade Fuel','Ressources','https://files.facepunch.com/wiki/files/b67cc/8de6b061b27ee29.png'],
 ['stones','Pierres','Stones','Ressources'],['torch','Torche','Torch','Survie'],['sleepingbag','Sac de couchage','Sleeping Bag','Survie'],
 ['box.wooden','Caisse en bois','Wood Storage Box','Stockage'],['campfire','Feu de camp','Camp Fire','Survie'],
 ['bandage','Bandage','Bandage','Soins'],['stonehatchet','Hache de pierre','Stone Hatchet','Outils'],['tshirt','T-shirt','T-Shirt','Vêtements'],
 ['sofa','Canapé','Sofa','Mobilier'],['scrap','Ferraille','Scrap','Ressources','https://files.facepunch.com/wiki/files/b67cc/8de6b06c65697ff.png']
];
const items=rows.map(([id,name,sourceName,category,image])=>({id:'rust:'+id,name,sourceName,category,kind:category==='Ressources'?'resource':'item',sourceUrl:base+id,imageSourceUrl:base+id,imageUrl:image||'https://files.facepunch.com/rust/item/'+id+'_512.png'}));
const get=id=>items.find(i=>i.id==='rust:'+id);
const r=(id,ingredients,station='Inventaire',notes='')=>({...get(id),id:'rust-recipe:'+id,kind:'recipe',yield:1,station,notes,ingredients:ingredients.map(([id,amount])=>({name:get(id).name,itemId:get(id).id,amount}))});
module.exports={items,resources:items.filter(i=>i.kind==='resource'),recipes:[
 r('torch',[['wood',30],['cloth',1],['lowgradefuel',1]]),r('sleepingbag',[['cloth',30]]),
 r('box.wooden',[['wood',100]]),r('campfire',[['wood',100]]),r('bandage',[['cloth',4]]),
 r('stonehatchet',[['wood',200],['stones',100]]),r('tshirt',[['cloth',25]],'Établi niveau 1'),r('sofa',[['wood',100],['cloth',30]],'Inventaire','Recette débloquée avec le skin Workshop associé.')
],version:'Rust : références vanilla sélectionnées dans le wiki officiel Facepunch. Données de jeu, images liées à leur source.',sourceUrl:'https://wiki.facepunch.com/rust/'};
