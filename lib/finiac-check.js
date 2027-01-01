'use strict';
// Optional FiniAC lookup. Only check Discord ID; no IP collection or automated sanctions.
// https://docs.fini.ac/api/v3/
async function check(member){
 const access=process.env.FINI_ACCESS_KEY, secret=process.env.FINI_SECRET_KEY;
 if(!access||!secret)return {status:'unavailable'};
 if(!/^\d{17,20}$/.test(String(member.id)))return {status:'unavailable'};
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),7000);
 try{
  const url='https://fini.dev/api/v3/bans/check/discord?discord='+encodeURIComponent(member.id);
  const response=await fetch(url,{headers:{'X-Fini-AccessKey':access,'X-Fini-SecretKey':secret,'Accept':'application/json'},signal:controller.signal});
  if(!response.ok)throw Error('FiniAC HTTP '+response.status);
  const data=await response.json();
  if(data.success!==true||!Array.isArray(data.bans))throw Error('Invalid FiniAC response');
  return data.bans.length?{status:'flagged',source:'FiniAC · '+data.bans.length+' bannissement(s) signalé(s)'}:{status:'clear',source:'FiniAC'};
 }catch(err){console.warn('[FiniAC] vérification indisponible:',err.message);return {status:'unavailable'};}
 finally{clearTimeout(timeout);}
}
module.exports={check};
