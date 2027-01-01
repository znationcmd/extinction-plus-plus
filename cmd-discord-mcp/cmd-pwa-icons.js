/* CMD Sphere's official logo, pre-rendered for reliable Windows/PWA install.
   Icons are public and have no dependency on authentication or image conversion. */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const dir=new URL("./pwa-icons/",import.meta.url);
const assets=new Map();
for(const name of ["favicon.ico","pwa-icon-180.png","pwa-icon-192.png","pwa-icon-512.png","pwa-icon-512-maskable.png"]){
  const bytes=readFileSync(new URL(name,dir));
  const etag='"sha256-'+createHash("sha256").update(bytes).digest("hex")+'"';
  assets.set("/"+name,{bytes,etag,type:name.endsWith(".ico")?"image/x-icon":"image/png"});
}
// Stable across code-only redeploys, changes whenever a logo rendition changes.
export const cmdPwaIconVersion=createHash("sha256")
  .update([...assets.values()].map(a=>a.etag).join("|")).digest("hex").slice(0,16);

export function cmdSpherePwaManifest(){
  const url=name=>"/"+name+"?v="+cmdPwaIconVersion;
  return {id:"/dashboard",name:"CMD Sphere",short_name:"CMD Sphere",description:"Communautés CMD",
    start_url:"/dashboard",scope:"/",display:"standalone",orientation:"any",
    background_color:"#070910",theme_color:"#12051f",
    icons:[
      {src:url("pwa-icon-192.png"),sizes:"192x192",type:"image/png",purpose:"any"},
      {src:url("pwa-icon-512.png"),sizes:"512x512",type:"image/png",purpose:"any"},
      {src:url("pwa-icon-512-maskable.png"),sizes:"512x512",type:"image/png",purpose:"maskable"}
    ]};
}
export function serveCmdPwaIcon(req,res,pathname){
  if(req.method!=="GET"&&req.method!=="HEAD")return false;
  const download=pathname==="/cmd-sphere-windows.ico";
  const asset=assets.get(download?"/favicon.ico":pathname==="/app-icon.png"?"/pwa-icon-192.png":pathname);
  if(!asset)return false;
  const headers={"content-type":asset.type,"content-length":asset.bytes.length,
    "cache-control":"public, no-cache, must-revalidate","etag":asset.etag,
    "x-content-type-options":"nosniff"};
  if(download)headers["content-disposition"]='attachment; filename="CMD Sphere.ico"';
  const requested=String(req.headers?.["if-none-match"]||"").split(",").map(x=>x.trim());
  const unchanged=requested.includes("*")||requested.includes(asset.etag)||requested.includes("W/"+asset.etag);
  if(unchanged)delete headers["content-length"];
  res.writeHead(unchanged?304:200,headers);
  res.end(unchanged||req.method==="HEAD"?undefined:asset.bytes);
  return true;
}
