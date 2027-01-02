// Reference links to exact file names listed by ARK Official Community Wiki.
// These are links to third-party assets, not copies of image files.
const base='https://ark.wiki.gg/wiki/';
const specs=[
 ['Poudre-étincelle','Sparkpowder'],['Poudre à canon','Gunpowder'],['Narcotique','Narcotic'],
 ['Silex','Flint'],['Pierre','Stone'],['Charbon','Charcoal'],['Narcoberry','Narcoberry'],
 ['Champignon ascerbique','Ascerbic Mushroom'],['Viande avariée','Spoiled Meat'],
 ['Bois','Wood'],['Fibres','Fiber'],['Chaume','Thatch'],['Peau','Hide'],['Cristal','Crystal'],
 ['Métal','Metal'],['Lingot de métal','Metal Ingot'],['Obsidienne','Obsidian'],['Pétrole','Oil'],
 ['Polymère','Polymer'],['Polymère organique','Organic Polymer'],['Électronique','Electronics'],
 ['Ciment','Cementing Paste'],['Chitine','Chitin'],['Kératine','Keratin'],['Fragment de carapace','Shell Fragment'],
 ['Perles de silice','Silica Pearls'],['Silicate','Silicate'],['Perle noire','Black Pearl'],
 ['Élément','Element'],['Fragment d’élément','Element Shard'],['Poussière d’élément','Element Dust'],
 ['Sable','Sand'],['Argile','Clay'],['Sel brut','Raw Salt'],['Soufre','Sulfur'],['Sève','Sap'],
 ['Fleur rare','Rare Flower'],['Champignon rare','Rare Mushroom'],['Biotoxine','Bio Toxin'],
 ['Engrais','Fertilizer'],['Viande crue','Raw Meat'],['Amarberry','Amarberry'],['Azulberry','Azulberry'],
 ['Stimberry','Stimberry'],['Essence','Gasoline'],['Fourrure','Pelt'],['Laine','Wool']
];
const hashes={"Amarberry":"ad6dea","Azulberry":"4bfcd0","Bio Toxin":"bc6a71","Black Pearl":"77a507","Cementing Paste":"95f434","Charcoal":"f4b513","Chitin":"9a323f","Clay":"1e01ac","Crystal":"da1f2f","Electronics":"37fab0","Element Dust":"490baa","Element Shard":"707668","Element":"487c94","Fertilizer":"a2a4d8","Fiber":"369938","Flint":"8f9bfc","Gasoline":"687fca","Gunpowder":"5c8bc3","Hide":"c3c64e","Keratin":"bcd823","Metal Ingot":"b0dea7","Metal":"2f50af","Narcotic":"380ff6","Obsidian":"9b1459","Oil":"bee78c","Organic Polymer":"2c7a22","Pelt":"7e74e4","Polymer":"b7e5e3","Rare Flower":"da2f70","Rare Mushroom":"f1fca8","Raw Salt":"2c2336","Sand":"d2c50b","Sap":"41c61a","Shell Fragment":"b0c372","Silica Pearls":"1ac144","Silicate":"808751","Sparkpowder":"261d7d","Stone":"ba6cca","Sulfur":"c5c387","Thatch":"144efe","Wood":"2fb6c6","Wool":"171794","Narcoberry":"1cdd81","Raw Meat":"533cc8","Spoiled Meat":"8b9551","Stimberry":"b8a28d","Ascerbic Mushroom":"45adc6"};
function item(name,english){
 const file=encodeURIComponent(english.replace(/ /g,'_')+'.png');
 return {id:'ark-item-'+english.toLowerCase().replace(/ /g,'-'),name,sourceName:english,kind:'resource',category:'Ressources',imageUrl:'https://ark.wiki.gg/images/thumb/'+file+'/120px-'+file+'?'+hashes[english],imageSourceUrl:base+'File:'+file,sourceUrl:base+encodeURIComponent(english.replace(/ /g,'_'))};
}
const items=specs.map(([name,english])=>item(name,english));
const byName=new Map(items.map(i=>[i.name,i]));
const simple=(name,amount)=>({name,amount,itemId:byName.get(name)?.id});
const alternate=(names,amount)=>({name:names.join(' ou '),amount,alternatives:names.map(name=>({name,itemId:byName.get(name)?.id}))});
const recipe=(id,name,station,yieldCount,ingredients,extra={})=>{
 const result=byName.get(name);
 return {...result,id:'ark-recipe-'+id,kind:'recipe',category:name==='Narcotique'?'Apprivoisement':'Matériaux',station,yield:yieldCount,ingredients,...extra};
};
const recipes=[
 recipe('sparkpowder','Poudre-étincelle','Mortier et pilon',2,[simple('Silex',2),simple('Pierre',1)]),
 recipe('gunpowder','Poudre à canon','Mortier et pilon',1,[simple('Poudre-étincelle',1),simple('Charbon',1)]),
 recipe('narcotic','Narcotique','Mortier et pilon',1,[alternate(['Narcoberry','Champignon ascerbique'],5),simple('Viande avariée',1)]),
 recipe('narcotic-chemistry','Narcotique','Établi de chimie',6,[alternate(['Narcoberry','Champignon ascerbique'],20),simple('Viande avariée',4)]),
 recipe('metal-ingot','Lingot de métal','Forge',1,[simple('Métal',2)]),
 recipe('cementing-paste','Ciment','Mortier et pilon',1,[alternate(['Chitine','Kératine','Fragment de carapace'],4),simple('Pierre',8)]),
 recipe('electronics','Électronique','Fabricateur',1,[alternate(['Perles de silice','Silicate'],3),simple('Lingot de métal',1)]),
 recipe('polymer','Polymère','Fabricateur',1,[simple('Obsidienne',2),simple('Ciment',2)])
];
module.exports=require('./ark-reference.cjs').extend({version:'Ressources et recettes vanilla de référence (ASE/ASA). Catalogue partiel : variantes, mods et bonus serveur peuvent modifier les coûts.',recipes,items,resources:items,sourceUrl:'https://ark.wiki.gg/',licenseUrl:'/ark-recipes-license.txt'});
