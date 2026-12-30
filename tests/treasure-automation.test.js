const test=require('node:test');
const assert=require('node:assert/strict');
const a=require('../dashboard/lib/treasure-automation.cjs');
test('five-minute countdown ends exactly at restart due',()=>{const p=a.countdown('2026-12-30T12:00:00.000Z');assert.equal(p[0].secondsRemaining,300);assert.equal(p.at(-1).secondsRemaining,0);assert.equal(p.at(-1).at,'2026-12-30T12:05:00.000Z');assert.equal(p.length,13)});
test('rejects invalid countdown dates',()=>assert.throws(()=>a.countdown('invalid'),/invalide/));
test('only draws inside calibrated map bounds',()=>{const m={worldCoordinates:true,xMin:0,xMax:1000,yMin:0,yMax:1000};for(let i=0;i<100;i++){const p=a.choosePosition(m);assert.ok(p.x>=100&&p.x<=900&&p.z>=100&&p.z<=900);assert.equal(p.groundVerified,false)}});
test('rejects uncalibrated map',()=>assert.throws(()=>a.choosePosition({xMin:0,xMax:1000,yMin:0,yMax:1000}),/calibrée/));
test('rejects wrong server map',()=>assert.throws(()=>a.preview({maps:[]},{serverId:'s',map:'Sakhal',game:'dayz_ps'},{id:'s',map:'Chernarus',game:'dayz_ps'}),/incorrect/));
