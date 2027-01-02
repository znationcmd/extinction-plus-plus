const test=require('node:test');
const assert=require('node:assert/strict');
const artwork=require('../dashboard/lib/item-artwork.cjs');
const ark=require('../dashboard/lib/ark-recipes.cjs');
const dayz=require('../dashboard/lib/dayz-recipes.cjs');
const images=require('../dashboard/lib/dayz-item-images.json');
const crafting=require('../dashboard/lib/crafting-plan.cjs');
test('ARK results and each ingredient or alternative have an exact reference',()=>{
 const resolve=artwork.index(ark);
 for(const recipe of ark.recipes.filter(r=>Number.isSafeInteger(r.yield))){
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

test('Extended ARK references never invent a yield or image and use exact ingredient IDs',()=>{
 assert.ok(ark.recipes.length>700);assert.ok(ark.recipes.filter(r=>r.imageUrl).length>250);
 const ids=new Map(ark.items.map(i=>[i.id,i]));
 for(const r of ark.recipes.filter(r=>r.yield===null)){
  assert.throws(()=>crafting.totals([{...r,quantity:1}]),/rendement/);
  assert.ok(r.sourceUrl.startsWith('https://ark.wiki.gg/wiki/'));
  for(const i of r.ingredients){for(const x of i.alternatives||[i])assert.ok(ids.has(x.itemId));}
 }
});
test('7DTD catalog and Rust source recipes have positive yields and exact ingredient IDs',()=>{
 for(const data of [require('../dashboard/lib/seven-guide.cjs'),require('../dashboard/lib/rust-guide.cjs')]){
  const ids=new Set(data.items.map(x=>x.id)),resolve=artwork.index(data);
  for(const r of data.recipes){assert.ok(crafting.totals([{...r,quantity:8}]).length);assert.ok(r.imageUrl);for(const i of r.ingredients){assert.ok(ids.has(i.itemId));assert.ok(resolve(i)?.imageUrl);}}
 }
});
test('Catalog import rejects cross-game references, missing image sources, and duplicate IDs',()=>{
 const rules=require('../dashboard/lib/catalog-import.cjs');
 const value={format:'cmd-catalog-v1',game:'7dtd',version:'my server',items:[{id:'a',name:'A',kind:'resource'},{id:'b',name:'B'}],recipes:[{id:'r',outputId:'b',yield:2,ingredients:[{itemId:'a',amount:3}]}]};
 const normalized=rules.validate(value,'7dtd');assert.equal(normalized.recipes[0].ingredients[0].itemId,'custom:a');
 assert.equal(crafting.totals([{...normalized.recipes[0],quantity:3}])[0].amount,6);
 assert.throws(()=>rules.validate(value,'ark'));
 assert.throws(()=>rules.validate({...value,items:[...value.items,value.items[0]]},'7dtd'),/double/);
 assert.throws(()=>rules.validate({...value,items:[{...value.items[0],imageUrl:'https://example.com/a.png'},value.items[1]]},'7dtd'),/Source/);
 const combined=rules.merge({items:[{id:'a'}],resources:[],recipes:[]},normalized);assert.equal(combined.items.length,3);assert.equal(combined.customVersion,'my server');
});
