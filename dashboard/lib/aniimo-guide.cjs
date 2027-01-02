const production=require('./aniimo-production.json');
// Exact published references to official item artwork displayed in the independent
// AniimoGame wiki. No image bytes are mirrored or reproduced in this repository.
const refs={
 'Aniipod':'https://aniimogame.wiki/images/items/aniimo-aniipod-item.webp',
 'Aniipod Pro':'https://aniimogame.wiki/images/items/aniimo-aniipod-pro-item.webp',
 'Aniipod Mega':'https://aniimogame.wiki/images/items/aniimo-aniipod-mega-item.webp'
};
const withArt=row=>refs[row.name]?{...row,imageUrl:refs[row.name],imageSourceUrl:'https://aniimogame.wiki/items/'}:row;
module.exports={...require('./aniimo-guide.json'),...production,items:production.items.map(withArt),resources:production.resources.map(withArt),recipes:production.recipes.map(withArt)};
