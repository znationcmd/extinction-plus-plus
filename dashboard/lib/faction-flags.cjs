'use strict';
// Reference images: external DayZ Wiki 101 / ZIPANG links; no game art is stored in this repository.
// Default loot distribution: DayZ 1.30, not the current custom Nitrado configuration.
const GALLERY='https://dayzwiki101.com/items/flag';
const FLAGS=Object.freeze([["Altis","Altis","s"],["Asian Pacific Alliance","APA","s"],["Baby Deer","BabyDeer","sn"],["Bear","Bear","s"],["Bohemia Interactive","Bohemia","sn"],["BrainZ","BrainZ","s"],["Cannibals","Cannibals","sn"],["CDF","CDF","n"],["ChDKZ","Chedaki","n"],["CHEL","CHEL","n"],["Chernarus","Chernarus",""],["CMC","CMC","n"],["Crook","Crook","s"],["DayZ","DayZ","sn"],["LDF","LivoniaArmy",""],["Livonia","Livonia",""],["Livonia Police","LivoniaPolice",""],["NAPA","NAPA","n"],["North Sahrani","NSahrani","s"],["Pirates","Pirates","sn"],["Refuge","Refuge","sn"],["Rex","Rex","s"],["Rooster","Rooster","n"],["RSTA","RSTA","sn"],["Sakhal","Sakhal","s"],["Snake","Snake","sn"],["South Sahrani","SSahrani","s"],["TEC","TEC","n"],["UEC","UEC","n"],["White","White","sn"],["Wolf","Wolf","n"],["Zagorky","Zagorky","s"],["Zenit Radio Station","Zenit","n"],["Zombie Hunters","HunterZ","n"]].map(([name,cls,maps])=>Object.freeze({id:'Flag_'+cls,name,source:'https://dayz.zipang.games/en/items/Flag_'+cls+'/',image:cls==='HunterZ'?'https://dayz.zipang.games/thumbs/items/Flag_HunterZ.webp':'https://dayzwiki101.com/images/hd/flag_'+cls.toLowerCase()+'.webp',maps:maps==='sn'?['Sakhal','Nasdara']:maps==='s'?['Sakhal']:maps==='n'?['Nasdara']:[]})));
const byId=id=>FLAGS.find(f=>f.id===id);
const label=f=>f.maps.length?'Loot standard : '+f.maps.join(' et '):'Hors loot standard Sakhal/Nasdara';
const conflict=(rows,g,id,own)=>Boolean(id&&(rows||[]).some(f=>f.guildId===g&&f.id!==own&&f.profile?.flagId===id));
function available(rows,g,own){return FLAGS.filter(f=>!conflict(rows,g,f.id,own));}
function validate(id){if(id!==''&&!byId(id))throw Object.assign(Error('Drapeau DayZ inconnu.'),{status:400});return id;}
function select(rows,g,own,id){validate(id);if(conflict(rows,g,id,own))throw Object.assign(Error('Ce drapeau est déjà réservé par une autre faction.'),{status:409});return id;}
function assertUnique(rows){const seen=new Set();for(const f of rows||[]){const id=f.profile?.flagId;if(!id)continue;validate(id);const key=JSON.stringify([f.guildId,id]);if(seen.has(key))throw Object.assign(Error('Ce drapeau est déjà réservé par une autre faction. Recharge la liste.'),{status:409});seen.add(key);}}
module.exports={GALLERY,FLAGS,byId,label,conflict,available,validate,select,assertUnique};
