'use strict';
function payroll({guildId,period,employees,rates}){
 if(!guildId||!/^\d{4}-\d{2}$/.test(period)||!Array.isArray(employees))throw new Error('Invalid payroll');
 const seen=new Set();return employees.filter(e=>e.guildId===guildId&&e.active===true).map(e=>{if(!e.userId||seen.has(e.userId)||!Object.hasOwn(rates,e.role)||!Number.isSafeInteger(rates[e.role])||rates[e.role]<0)throw new Error('Invalid employee');seen.add(e.userId);return {guildId,userId:e.userId,amount:rates[e.role],idempotencyKey:JSON.stringify([guildId,period,e.userId]),status:'pending_approval'};});
}
function reviewDocument(document,{guildId,reviewerId,authorized,decision}){
 if(!guildId||document.guildId!==guildId||!reviewerId||authorized!==true||document.status!=='pending'||!['approved','rejected'].includes(decision))throw new Error('Invalid review');
 return {...document,status:decision,reviewerId};
}
module.exports={payroll,reviewDocument};
