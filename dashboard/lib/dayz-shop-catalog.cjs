const { gunzipSync } = require('node:zlib');
const source = JSON.parse(gunzipSync(Buffer.from(require('./dayz-shop-catalog-data.cjs'), 'base64')));
const categories = {
  weapons: 'Armes et munitions', food: 'Nourriture et boissons', clothes: 'Vêtements et protection',
  tools: 'Outils et équipement', containers: 'Conteneurs et rangement',
  lootdispatch: 'Lots et distributions', explosives: 'Explosifs'
};

function classify(name, category) {
  if (/^(?:Mag_|AmmoBox_|Ammo_)/i.test(name)) {
    return ['Armes et munitions', /^Mag_/i.test(name) ? 'Chargeurs' : 'Munitions'];
  }
  if (/Wheel|CarBattery|TruckBattery|SparkPlug|GlowPlug|Radiator/i.test(name)) return ['Véhicules', 'Pièces'];
  if (/^(?:OffroadHatchback|CivilianSedan|Hatchback_02|Sedan_02|Truck_01_Covered|Offroad_02)(?:_|$)/.test(name)
      && !/Door|Hood|Trunk/i.test(name)) return ['Véhicules', 'Véhicules'];
  if (/^(?:BandageDressing|BloodBag|SalineBag|Syringe|Tetracycline|CharcoalTablets|VitaminBottle|Morphine|Epinephrine|Painkiller|Disinfectant|IodineTincture|AlcoholTincture|Thermometer|FirstAidKit)/i.test(name)) {
    return ['Santé', 'Médical'];
  }
  if (/^FishingRod|Hook$|Worm$|^FishNetTrap|^SmallFishTrap/i.test(name)) return ['Survie et artisanat', 'Pêche'];
  if (/Kit$|Fence|Watchtower|Nail|WoodenPlank|MetalPlate|CombinationLock/i.test(name) && category === 'tools') {
    return ['Bases et construction', 'Construction'];
  }
  if (/^StaticObj_|^Land_|^bldr_|^Zmb|^Animal_/i.test(name)) return ['Objets techniques', 'Décors et entités'];
  const types = {
    weapons: /Optic|Scope|Suppressor|Buttstock|Handguard|Bayonet|Compensator/i.test(name) ? 'Accessoires' : 'Armes',
    food: /SodaCan|WaterBottle|Canteen|Drink/i.test(name) ? 'Boissons' : 'Aliments',
    clothes: /Bag|Pack/i.test(name) ? 'Sacs' : /Helmet|Vest|Mask/i.test(name) ? 'Protections' : 'Vêtements',
    tools: 'Outils et accessoires', containers: 'Rangement', lootdispatch: 'Lots', explosives: 'Explosifs'
  };
  return [categories[category] || 'Autres classes', types[category] || 'Divers'];
}

const items = source.items.map(([name, category, maps, nominal]) => {
  const [group, type] = classify(name, category);
  return { name, category: group, type, maps, nominal };
}).sort((a,b) => a.category.localeCompare(b.category, 'fr') || a.type.localeCompare(b.type, 'fr') || a.name.localeCompare(b.name));

module.exports = { items, sourceCommit: source.commit };
