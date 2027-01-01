'use strict';
// Preserve existing values, including false, zero, empty arrays and explicit null.
function applyMissingDefaults(current, defaults) {
 if (!current || typeof current !== 'object' || Array.isArray(current)) throw new TypeError('Expected existing configuration object');
 const result={...current};
 for(const [key,value] of Object.entries(defaults)){
  if(['__proto__','constructor','prototype'].includes(key)) continue;
  if(!Object.hasOwn(result,key)) result[key]=structuredClone(value);
  else if(result[key] && value && typeof result[key]==='object' && typeof value==='object' && !Array.isArray(result[key]) && !Array.isArray(value)) result[key]=applyMissingDefaults(result[key],value);
 }
 return result;
}
module.exports={applyMissingDefaults};
