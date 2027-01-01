const {test}=require('node:test');
const assert=require('node:assert/strict');
const {applyMissingDefaults}=require('../lib/cmd-config-defaults');
test('preserves existing channels, roles, prices and disabled features',()=>{
 const old={channels:{whitelist:'123'},roles:{admin:'456'},price:0,enabled:false,maps:[],optional:null};
 const next=applyMissingDefaults(old,{channels:{whitelist:'999',shop:null},roles:{admin:'999'},price:100,enabled:true,maps:['new'],optional:'default'});
 assert.deepEqual(next,{...old,channels:{whitelist:'123',shop:null}});
 assert.deepEqual(old.channels,{whitelist:'123'});
});
test('defaults are independent for each guild',()=>{
 const defaults={channels:{shop:null}};
 const a=applyMissingDefaults({},defaults),b=applyMissingDefaults({},defaults);
 a.channels.shop='123';assert.equal(b.channels.shop,null);assert.equal(defaults.channels.shop,null);
});
