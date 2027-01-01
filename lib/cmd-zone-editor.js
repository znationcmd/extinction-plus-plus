'use strict';
function validateZone(zone,{width,height}){
 if(!zone?.guildId||!zone.serverId||!zone.id||!Number.isFinite(width)||width<=0||!Number.isFinite(height)||height<=0)throw Error('Invalid zone scope');
 if(!Array.isArray(zone.points)||zone.points.length<3||zone.points.length>100)throw Error('Invalid polygon');
 const p=zone.points.map(({x,z})=>{if(!Number.isFinite(x)||!Number.isFinite(z)||x<0||z<0||x>width||z>height)throw Error('Point outside map');return {x,z};});
 const area=p.reduce((a,v,i)=>{const n=p[(i+1)%p.length];return a+v.x*n.z-n.x*v.z;},0);if(Math.abs(area)<1e-8)throw Error('Empty zone');
 return {...zone,points:p};
}
function contains(points,x,z){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside;}return inside;}
module.exports={validateZone,contains};
