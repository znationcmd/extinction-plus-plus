const {test}=require('node:test');
const assert=require('node:assert/strict');
const {TemporaryLogs}=require('../lib/cmd-temporary-logs');
test('purge targets only dedicated temporary logs older than 48 hours',async()=>{let sql;const logs=new TemporaryLogs({query:async q=>{sql=q;return {rowCount:3}}});assert.equal(await logs.purge(),3);assert.match(sql,/DELETE FROM cmd_ephemeral_logs/);assert.match(sql,/interval '48 hours'/);assert.match(sql,/LIMIT 10000/);});
