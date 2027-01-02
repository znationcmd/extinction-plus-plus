const test=require('node:test');
const assert=require('node:assert/strict');
const artwork=require('../dashboard/lib/item-artwork.cjs');
const ark=require('../dashboard/lib/ark-recipes.cjs');
const dayz=require('../dashboard/lib/dayz-recipes.cjs');
const images=require('../dashboard/lib/dayz-item-images.json');
const crafting=require('../dashboard/lib/crafting-plan.cjs');
test('ARK results and each ingredient or alternative have an exact reference',()=>{
 const resolve=artwork.index(ark);
 for(const recipe of ark.recipes){
  const row=artwork.decorate(recipe,resolve);
  assert.ok(row.imageUrl&&row.imageSourceUrl);
  for(const i of row.ingredients) {
   if(i.alternatives)for(const a of i.alternatives)assert.ok(a.imageUrl,a.name);
   else assert.ok(i.imageUrl,i.name);
  }
  assert.ok(crafting.totals([{...recipe,quantity:8}]).length);
 }
});
test('Uses only exact, unambiguous item reference, no data leakage between games',()=>{
 const a={id:'a',name:'Stone',imageUrl:'https://example.com/a.png'},b={id:'b',name:'Stone',imageUrl:'https://example.com/b.png'};
 const resolve=artwork.index({items:[a,b]});
 assert.equal(resolve({name:'Stone'}),null);
 assert.equal(resolve({name:'Stone',itemId:'a'}).imageUrl,a.imageUrl);
 assert.equal(resolve({name:'Stone',itemId:'missing'}),null);
 assert.equal(resolve({name:'Stone Axe'}),null);
 assert.equal(artwork.index({})({name:'Stone'}),null);
 assert.equal(artwork.safeUrl('http://example.com/a.png'),'');
 assert.equal(artwork.safeUrl('https://user:pass@example.com/a.png'),'');
});
test('DayZ documented crafting rows are valid, retain the exact ingredients and output image links',()=>{
 const resolve=artwork.index({items:Object.entries(images).map(([id,a])=>({id,name:id,...a}))});
 for(const r of dayz){
  assert.ok(crafting.totals([{...r,quantity:1}]).length);
  assert.ok(artwork.decorate(r,resolve).imageUrl);
 }
 const rod=artwork.decorate(dayz.find(r=>r.id.endsWith('ImprovisedFishingRod')),resolve);
 assert.equal(rod.ingredients[0].imageUrl,images.LongWoodenStick.imageUrl);
 assert.equal(rod.ingredients[1].imageUrl,images.Rope.imageUrl);
});
