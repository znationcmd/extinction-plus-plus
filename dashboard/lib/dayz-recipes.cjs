// Game recipes, not real-world instructions. Ingredient IDs are vanilla DayZ classes.
const imageMap=require('./dayz-item-images.json');
const recipe=(id,name,category,parts,page,notes,yieldCount=1,variant='')=>({id:'dayz-recipe-'+id+variant,name,sourceName:id,kind:'recipe',category,yield:yieldCount,station:'Fabrication dans le jeu',ingredients:parts.map(([itemId,amount])=>({name:itemId,itemId,amount})),...imageMap[id],notes,sourceUrl:'https://dayz.wiki.gg/wiki/'+page});
module.exports=[
 recipe('Fireplace','Feu de camp','Survie',[['Firewood',1],['Paper',1]],'Fireplace','Une combinaison possible : d’autres combustibles et amorces sont acceptés par le jeu.'),
 recipe('HandDrillKit','Kit d’allumage','Survie',[['WoodenStick',1],['Bark_Oak',1]],'Short_Stick','L’écorce de bouleau peut aussi convenir.'),
 recipe('ImprovisedFishingRod','Canne à pêche improvisée','Pêche',[['LongWoodenStick',1],['Rope',1]],'Simple_Fishing_Rod','Appât requis pour pêcher, non consommé pour fabriquer la canne.'),
 recipe('StoneKnife','Couteau en pierre','Outils',[['SmallStone',2]],'Stone_Knife','Une petite pierre peut aussi être travaillée sur un rocher du décor.'),
 recipe('BoneKnife','Couteau en os','Outils',[['Bone',2]],'Bone_Knife','Une variante utilise un os et un rocher du décor.'),
 recipe('Splint','Attelle','Soins',[['Rag',4],['WoodenStick',2]],'Splint','Recette du jeu uniquement.'),
 recipe('Rope','Corde','Survie',[['Rag',12]],'Crafting','Deux piles de six chiffons.'),
 recipe('RopeBelt','Ceinture en corde','Vêtements',[['Rope',1]],'Rope_Belt',''),
 recipe('WoodenStick','Bâtons courts','Ressources',[['LongWoodenStick',1]],'Crafting','Séparer le bâton long.',3),
 recipe('Fireplace','Feu de camp (chiffon)','Survie',[['WoodenStick',1],['Rag',1]],'Crafting','Variante.',1,'-rag'),
 recipe('HandDrillKit','Kit d’allumage (écorce claire)','Survie',[['WoodenStick',1],['Bark_Birch',1]],'Crafting','Variante.',1,'-birch'),
 recipe('EyePatch_Improvised','Cache-œil improvisé','Vêtements',[['Rag',1]],'Crafting',''),
 recipe('FaceCover_Improvised','Protection du visage','Vêtements',[['Rag',2]],'Crafting',''),
 recipe('FeetCover_Improvised','Protection des pieds','Vêtements',[['Rag',2]],'Crafting',''),
 recipe('HandsCover_Improvised','Protection des mains','Vêtements',[['Rag',2]],'Crafting',''),
 recipe('HeadCover_Improvised','Protection de la tête','Vêtements',[['Rag',2]],'Crafting',''),
 recipe('LegsCover_Improvised','Protection des jambes','Vêtements',[['Rag',4]],'Crafting',''),
 recipe('TorsoCover_Improvised','Protection du torse','Vêtements',[['Rag',6]],'Crafting',''),
 recipe('CourierBag','Sac de coursier en toile','Stockage',[['BurlapSack',1],['Rope',1]],'Crafting',''),
 recipe('ImprovisedBag','Sac à dos en toile','Stockage',[['CourierBag',1],['WoodenStick',3]],'Crafting',''),
 recipe('Torch','Torche courte','Survie',[['WoodenStick',1],['Rag',1]],'Crafting',''),
 recipe('LongTorch','Torche longue','Survie',[['LongWoodenStick',1],['Rag',1]],'Crafting',''),
 recipe('FenceKit','Kit de clôture','Construction',[['WoodenStick',2],['Rope',1]],'Crafting',''),
 recipe('TerritoryFlagKit','Kit de mât de drapeau','Construction',[['WoodenStick',3],['Rope',1]],'Crafting',''),
 recipe('WatchtowerKit','Kit de tour de guet','Construction',[['WoodenStick',4],['Rope',1]],'Crafting',''),
 recipe('WoodenCrate','Caisse en bois','Stockage',[['WoodenPlank',8],['Nail',16]],'Crafting','')
];
