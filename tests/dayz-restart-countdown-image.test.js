const test=require('node:test');
const assert=require('node:assert/strict');
const {clock,renderCountdownGif}=require('../shared/dayz-restart-countdown-image.cjs');
test('countdown reaches zero and never becomes negative',()=>{assert.equal(clock(61000,0),'00:01:01');assert.equal(clock(0,61000),'00:00:00')});
test('requires two valid maps and timestamps',async()=>{await assert.rejects(renderCountdownGif([{name:'NASDARA',next:123}],{frames:1}),/Deux cartes/);await assert.rejects(renderCountdownGif([{name:'NASDARA',next:123},{name:'SAKHAL',next:0}],{frames:1}),/Deux cartes/)});
test('produces animated GIF image for both maps',async()=>{const sharp=require('sharp');const background=await sharp({create:{width:600,height:900,channels:3,background:'#223344'}}).png().toBuffer();const image=await renderCountdownGif([{name:'NASDARA',next:600000},{name:'SAKHAL',next:700000}],{now:0,frames:2,background});assert.equal(image.subarray(0,3).toString(),'GIF');assert.equal((await sharp(image,{animated:true}).metadata()).pages,2)});
