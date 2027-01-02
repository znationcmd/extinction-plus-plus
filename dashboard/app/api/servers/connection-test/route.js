import {readDb} from '../../../../lib/db';
import {guarded,activeGuild} from '../../../../lib/dashboard-auth';
import onboarding from '../../../../lib/hosting-onboarding.cjs';
export const runtime='nodejs';
export const POST=guarded(async req=>{
 const g=await activeGuild(),db=await readDb(),b=await req.json();
 const {result}=await onboarding.check(db,g,b);
 return Response.json(result);
});
