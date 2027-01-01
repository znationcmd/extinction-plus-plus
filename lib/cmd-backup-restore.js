'use strict';
const {createHash}=require('node:crypto');
function verifyBackup(bytes,manifest,scope){
 if(!Buffer.isBuffer(bytes)||!bytes.length||!scope?.guildId||!scope.serverId||!manifest||manifest.guildId!==scope.guildId||manifest.serverId!==scope.serverId||manifest.size!==bytes.length||typeof manifest.sha256!=='string')throw Error('Backup scope or size mismatch');
 if(createHash('sha256').update(bytes).digest('hex')!==manifest.sha256)throw Error('Backup checksum mismatch');
 return {verified:true,guildId:scope.guildId,serverId:scope.serverId,sha256:manifest.sha256};
}
async function restoreBackup({bytes,manifest,scope,adapter,approval}){
 const verified=verifyBackup(bytes,manifest,scope);
 if(!approval?.adminId||approval.sha256!==verified.sha256||approval.guildId!==scope.guildId||approval.serverId!==scope.serverId)throw Error('Explicit scoped approval required');
 const checkpoint=await adapter.checkpoint(scope);if(!checkpoint?.verified||!checkpoint.id)throw Error('Verified checkpoint required');
 const staged=await adapter.stage(scope,bytes,verified);if(!staged?.verified||staged.sha256!==verified.sha256)throw Error('Staging verification failed');
 return {status:'staged_for_activation',checkpointId:checkpoint.id,stagedId:staged.id};
}
module.exports={verifyBackup,restoreBackup};
