'use strict';
// Dedicated ephemeral log table only. Never deletes Discord messages, orders or audit records.
class TemporaryLogs {
 constructor(pool){this.pool=pool;}
 async init(){await this.pool.query(`CREATE TABLE IF NOT EXISTS cmd_ephemeral_logs (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 guild_id text NOT NULL, server_id text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('connect','disconnect','killfeed','movement','build','destroy','technical','restart')),
 payload jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
 CREATE INDEX IF NOT EXISTS cmd_ephemeral_logs_expiry ON cmd_ephemeral_logs(created_at);
 CREATE INDEX IF NOT EXISTS cmd_ephemeral_logs_guild ON cmd_ephemeral_logs(guild_id,created_at)`);}
 async purge(){const r=await this.pool.query(`DELETE FROM cmd_ephemeral_logs WHERE id IN
 (SELECT id FROM cmd_ephemeral_logs WHERE created_at < now() - interval '48 hours' ORDER BY created_at LIMIT 10000)`);return r.rowCount;}
 start(onError=console.error){let busy=false;const tick=async()=>{if(busy)return;busy=true;try{await this.purge();}catch(e){onError(e);}finally{busy=false;}};const timer=setInterval(tick,3600000);timer.unref();return ()=>clearInterval(timer);}
}
module.exports={TemporaryLogs};
