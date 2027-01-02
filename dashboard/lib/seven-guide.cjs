// Links to the community wiki's exact images; no artwork copied into this repository.
const base='https://7daystodie.wiki.gg/';
const raw=[
 ['Wood','Bois','Woodresource','e95d62'],['Small Stone','Petite pierre','RockSmall','64a5b8'],['Plant Fibers','Fibres végétales','YuccaFibers','1b591d'],
 ['Beeswax','Cire d’abeille','ResourceBeeswax','d104d1'],['Bone','Os','Bone','ec1a4b'],['Bottle of Acid','Bouteille d’acide','Acid','bcd4a0'],
 ['Brass','Laiton','ScrapBrass','1c8170'],['Broken Glass','Verre brisé','BrokenGlass','9e8334'],['Chicken Feed','Nourriture pour poules','ResourceChickenFeed','512765'],
 ['Clay Soil','Terre argileuse','ClaySoil','5b0bfc'],['Coal','Charbon','Coal','f5b8d6'],['Cotton','Coton','PlantedCotton3Harvest','49e641'],
 ['Crushed Sand','Sable concassé','CrushedSand','26f641'],['Electrical Parts','Composants électriques','ElectricParts','fdcbe9'],
 ['Feather','Plume','Feather','d82c00'],['Gold Nugget','Pépite d’or','GoldNugget','1f589c'],['Iron','Fer','ScrapIron','4bdd37'],
 ['Lead','Plomb','ScrapLead','40a4ac'],['Leather','Cuir','Leather','5c4d03'],['Mechanical Parts','Pièces mécaniques','MechanicalParts','534308'],
 ['Nitrate Powder','Poudre de nitrate','PotassiumNitratePowder','764d63'],['Oil Shale','Schiste bitumineux','OilShale','442e3d'],
 ['Old Cash','Anciens billets','OldCash','870110'],['Raw Diamond','Diamant brut','RawDiamond','d20c41'],['Scrap Polymers','Polymères','ScrapPlastics','35340d'],
 ['Sewing Kit','Kit de couture','SewingKit','b3ccc8'],['Silver Nugget','Pépite d’argent','SilverNugget','a927ee'],['Snowball','Boule de neige','Snowball','f05c0a'],
 ['Brass Radiator','Radiateur en laiton','Radiator','e5fd5a'],['Cement','Ciment','Cement','c79907'],['Cloth Fragment','Morceau de tissu','Cloth','f071a0'],
 ['Cobblestone Rocks','Moellons','Cobblestones','465f22'],['Concrete Mix','Béton','ConcreteMix','958db2'],['Duct Tape','Ruban adhésif','DuctTape','d026f1'],
 ['Forged Iron','Fer forgé','ForgedIron','e97af9'],['Forged Steel','Acier forgé','IngotSteel','37db7b'],['Gas Can','Bidon d’essence','GasCan','f2634d'],
 ['Glue','Colle','Glue','231244'],['Gunpowder','Poudre à canon','GunPowder','8cc50b'],['Lens','Lentille','ResourceScopeLens','b8913f'],
 ['Nails','Clous','Nails','d61b33'],['Paint','Peinture','Paint','2964cd'],['Paper','Papier','Paper','576df2'],['Repair Kit','Kit de réparation','WeaponRepairKit','53f455'],
 ['Short Iron Pipe','Tuyau en fer','ShortMetalPipe','46d9db'],['Spring','Ressort','Spring','6ab26a'],['Armor Crafting Kit','Kit de fabrication d’armure','ResourceArmorCraftingKit','a1ad43'],
 ['Armor Parts','Pièces d’armure','ArmorParts','269462'],['Engine','Moteur','SmallEngine','68e3eb'],['Headlight','Phare','Headlight','48e775'],
 ['Lead Car Battery','Batterie de voiture','CarBattery','fe4b41'],['Legendary Parts','Pièces légendaires','LegendaryParts','2fdb8b'],
 ['Steel Tool Parts','Pièces d’outil en acier','SteelToolParts','5dc83f'],['Rotting Flesh','Chair avariée','FoodRottingFlesh','cb82bb'],['Water','Eau','DrinkJarBoiledWater','863076']
];
const equipment=[
 ['Building Block','Bloc de construction','FrameShapes','6eb0fd','Construction'],['Wood Storage Crate','Caisse de stockage','CntWoodWritableCrate','8bfbd8','Stockage'],
 ['Wood Door','Porte en bois','SecureWoodDoor','e7d678','Construction'],['Wooden Ladder','Échelle en bois','Ladder','e207d1','Construction'],
 ['Stone Axe','Hache de pierre','StoneAxe','d52cf2','Outils'],['Stone Shovel','Pelle de pierre','StoneShovel','b05582','Outils'],
 ['Workbench','Établi','NewWorkbench','7d898b','Ateliers'],['Splint','Attelle','Splint','5ea6b3','Soins'],
 ['Paint Brush','Pinceau','Paintbrush','4d7dbb','Outils'],['Farm Plot','Parcelle agricole','FarmPlot','4457c9','Agriculture'],
 ['Cabinets and Cupboards','Placards et armoires','CntCabinetBottomFiller','8d1f86','Mobilier'],
 ['Primitive Gloves','Gants primitifs','ArmorPrimitiveGloves','bc26ae','Vêtements'],
 ['Primitive Hood','Capuche primitive','ArmorPrimitiveHelmet','cd52a3','Vêtements'],
 ['Primitive Outfit','Tenue primitive','ArmorPrimitiveOutfit','2b393e','Vêtements'],
 ['Primitive Shoes','Chaussures primitives','ArmorPrimitiveBoots','23d4e8','Vêtements'],
 ['Honey Extractor','Extracteur de miel','ToolApiaryExtractor','77de6d','Agriculture'],
 ['Advanced Bellows','Soufflet amélioré','Bellows','d404cb','Ateliers'],['King Sized Bed','Grand lit','Bed02','7ec253','Mobilier'],
 ['Old Chair','Vieille chaise','Chair01','2f92d8','Mobilier'],['Wooden Sign','Panneau en bois','PlayerSignWood1x1','8e0cf2','Mobilier']
];
function item([en,name,file,hash,category='Ressources']){
 const f=file+'.png',sourceUrl=base+'wiki/'+encodeURIComponent(en.replace(/ /g,'_'));
 return {id:'7dtd:'+en,name,sourceName:en,category,kind:category==='Ressources'?'resource':'item',sourceUrl,
 imageSourceUrl:sourceUrl,imageUrl:base+'images/'+f+'?'+hash,imageFallbackUrl:base+'images/thumb/'+f+'/30px-'+f+'?'+hash};
}
const resources=raw.map(item),items=resources.concat(equipment.map(item)),index=new Map(items.map(i=>[i.sourceName,i]));
const r=(en,materials,station='Inventaire',yieldCount=1,variant='',notes='')=>{const output=index.get(en);return {...output,id:'7dtd-recipe:'+en+':'+variant,kind:'recipe',station,yield:yieldCount,ingredients:materials.map(([n,amount])=>({name:index.get(n).name,itemId:index.get(n).id,amount})),notes:'Recette du jeu, coût de base indiqué par le wiki (qualité 1 si applicable). '+notes};};
const recipes=[
 r('Building Block',[['Wood',2]]),r('Wood Storage Crate',[['Wood',10]]),r('Wood Door',[['Wood',10]]),r('Wooden Ladder',[['Wood',3]]),
 r('Stone Axe',[['Small Stone',2],['Plant Fibers',2],['Wood',2]]),r('Stone Shovel',[['Small Stone',5],['Plant Fibers',3],['Wood',3]]),
 r('Workbench',[['Forged Iron',25],['Mechanical Parts',20],['Duct Tape',5],['Nails',100],['Wood',100]]),
 r('Splint',[['Cloth Fragment',10],['Wood',2],['Duct Tape',1]]),r('Paint Brush',[['Wood',2],['Leather',1]]),
 r('Farm Plot',[['Wood',4],['Rotting Flesh',10],['Nitrate Powder',25],['Clay Soil',100]]),
 r('Cabinets and Cupboards',[['Nails',10],['Wood',12]]),
 ...['Primitive Gloves','Primitive Hood','Primitive Outfit','Primitive Shoes'].map(n=>r(n,[['Plant Fibers',5],['Wood',5]])),
 r('Paper',[['Wood',10],['Glue',1],['Water',1]],'Station de chimie',10,'chimie'),
 r('Paper',[['Wood',20],['Glue',1],['Water',1]],'Feu de camp',10,'feu','Bécher requis.'),
 r('Honey Extractor',[['Forged Iron',20],['Wood',100],['Mechanical Parts',5],['Nails',5],['Short Iron Pipe',2]],'Établi'),
 r('Advanced Bellows',[['Wood',6],['Leather',20],['Short Iron Pipe',2],['Duct Tape',5],['Nails',5]]),
 r('King Sized Bed',[['Cloth Fragment',100],['Cotton',40],['Spring',20],['Wood',20],['Short Iron Pipe',10]]),
 r('Old Chair',[['Wood',10],['Iron',5],['Cloth Fragment',15]]),r('Wooden Sign',[['Nails',10],['Wood',10]])
];
module.exports={items,resources,recipes,version:'Catalogue de référence 7 Days to Die : recettes et ressources documentées. Les quantités peuvent changer selon la qualité, les versions et les mods.',sourceUrl:base+'wiki/Crafting',licenseUrl:'/seven-data-license.txt'};
