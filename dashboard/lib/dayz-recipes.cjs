// Game recipes, not real-world instructions. Ingredient IDs are vanilla DayZ classes.
const imageMap=require('./dayz-item-images.json');
const recipe=(id,name,category,parts,page,notes)=>({id:'dayz-recipe-'+id,name,sourceName:id,kind:'recipe',category,yield:1,station:'Fabrication dans le jeu',ingredients:parts.map(([itemId,amount])=>({name:itemId,itemId,amount})),...imageMap[id],notes,sourceUrl:'https://dayz.wiki.gg/wiki/'+page});
module.exports=[
 recipe('Fireplace','Feu de camp','Survie',[['Firewood',1],['Paper',1]],'Fireplace','Une combinaison possible : d’autres combustibles et amorces sont acceptés par le jeu.'),
 recipe('HandDrillKit','Kit d’allumage','Survie',[['WoodenStick',1],['Bark_Oak',1]],'Short_Stick','L’écorce de bouleau peut aussi convenir.'),
 recipe('ImprovisedFishingRod','Canne à pêche improvisée','Pêche',[['LongWoodenStick',1],['Rope',1]],'Simple_Fishing_Rod','Appât requis pour pêcher, non consommé pour fabriquer la canne.'),
 recipe('StoneKnife','Couteau en pierre','Outils',[['SmallStone',2]],'Stone_Knife','Une petite pierre peut aussi être travaillée sur un rocher du décor.'),
 recipe('BoneKnife','Couteau en os','Outils',[['Bone',2]],'Bone_Knife','Une variante utilise un os et un rocher du décor.'),
 recipe('Splint','Attelle','Soins',[['Rag',4],['WoodenStick',2]],'Splint','Recette du jeu uniquement.')
];
