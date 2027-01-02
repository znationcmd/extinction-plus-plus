const sourceUrl='https://community.bistudio.com/wiki/Arma_Reforger:Assets';
const manual='https://community.bistudio.com/wiki/Arma_Reforger:Field_Manual';
const items=[
 ['Bandage','Bandage','Soins'],['Compass','Boussole','Navigation'],['Flashlight','Lampe torche','Équipement'],
 ['Map (NATO)','Carte OTAN','Navigation'],['Morphine Injector','Injecteur de morphine (jeu)','Soins'],['Tourniquet','Garrot (jeu)','Soins'],
 ['AN/PRC-68 Radio','Radio AN/PRC-68','Communications'],['M1967 Entrenching Tool','Outil de tranchée','Outils'],
 ['BDU Blouse','Veste BDU','Vêtements'],['BDU Trousers','Pantalon BDU','Vêtements'],['PASGT Helmet','Casque PASGT','Protection'],
 ['PASGT Vest','Gilet PASGT','Protection'],['US Combat Boots','Bottes de combat US','Vêtements'],['ALICE - Standard','Sac ALICE','Équipement'],
 ['Patrol Cap','Casquette de patrouille','Vêtements']
].map(([sourceName,name,category])=>({id:'arma:'+sourceName,name,sourceName,category,kind:'item',sourceUrl}));
module.exports={items,resources:[],recipes:[],sourceUrl,manual,version:'Arma Reforger : inventaire de référence documenté par Bohemia Interactive. En vanilla, pas de système général de fabrication par ingrédients ; les recettes RP/mods doivent être importées du serveur.'};
